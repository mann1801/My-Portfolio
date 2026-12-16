'use client';

import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import {
    Color, DynamicDrawUsage, InstancedBufferAttribute, InstancedMesh, Matrix4, MeshBasicMaterial,
    MeshStandardMaterial, Quaternion, Raycaster, Vector2, Vector3,
} from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {
    createStageTransform, isSwitchStage, PLATFORM_TOP, rig, stageShapeKey, writeStageTransform,
} from '@/components/scene/rig';
import { clamp01, easeInOutCubic, hash, lerp, stageAnchor } from '@/lib/scene/path';
import { buildShape, shapePose, SLOT } from '@/lib/scene/shapes';
import { scene, stageLayoutSignal, useSignal, xraySignal } from '@/lib/scene/store';
import type { CompiledShape } from '@/lib/scene/voxelize';

/** Fraction of a flight during which cubes are still leaving, one after another. */
const STAGGER = 0.56;
/**
 * Cube edge relative to its voxel. Cubes touch: the grid is drawn by the edge
 * line in the shader, and gaps would only let light speckle through the shadow.
 */
const CUBE_FILL = 1;
const SPRING = 46;
const DAMPING = 7.5;
const PUSH_RADIUS = 1.05;
const PUSH_STRENGTH = 150;
const BLINK_SECONDS = 0.16;
/**
 * The camera looks at the platform from only ~12 degrees above, where a true
 * mirror image would fall far outside the glass. Squashing the reflection
 * keeps it on the platform; it reads as a glossy floor, not a physical mirror.
 */
const MIRROR_SQUASH = 0.16;

/** A loose cloud above the scene that the cubes rain in from during the loader. */
function buildScatter(count: number): CompiledShape {
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
        const angle = hash(i * 3 + 1) * Math.PI * 2;
        const radius = 0.6 + hash(i * 3 + 2) * 2.4;
        positions[i * 3] = Math.cos(angle) * radius;
        positions[i * 3 + 1] = 2.6 + hash(i * 3 + 3) * 4.5;
        positions[i * 3 + 2] = Math.sin(angle) * radius * 0.6;
    }
    return {
        positions,
        colors: new Uint8Array(count),
        visible: new Uint8Array(count), // all zero: cubes grow as they fall in
        cube: 0.05,
        resolution: 0,
        filled: 0,
    };
}

interface BuddyProps {
    count: number;
    /** Dark half draws a squashed mirror image of the cubes under the glass platform. */
    reflection: boolean;
}

export default function Buddy({ count, reflection }: BuddyProps) {
    const meshRef = useRef<InstancedMesh>(null);
    const mirrorRef = useRef<InstancedMesh>(null);
    const xray = useSignal(xraySignal);
    const layout = useSignal(stageLayoutSignal);

    const geometry = useMemo(() => new RoundedBoxGeometry(1, 1, 1, 2, 0.085), []);

    const material = useMemo(() => {
        const standard = new MeshStandardMaterial({ roughness: 0.58, metalness: 0.02, emissive: new Color('#ffffff'), emissiveIntensity: 0 });
        // Make the glow follow each cube's own colour, so dark voxels (the
        // eyes) stay dark while the body smoulders. Instance colours reach the
        // fragment shader as vColor under USE_COLOR; USE_INSTANCING_COLOR is
        // only defined in the vertex shader.
        standard.onBeforeCompile = (shader) => {
            // Pass each cube's own coordinates to the fragment shader.
            shader.vertexShader = shader.vertexShader
                .replace('#include <common>', '#include <common>\nvarying vec3 vCubePosition;')
                .replace('#include <begin_vertex>', '#include <begin_vertex>\n\tvCubePosition = position;');
            shader.fragmentShader = shader.fragmentShader
                .replace(
                    '#include <common>',
                    [
                        '#include <common>',
                        'varying vec3 vCubePosition;',
                        '// 0 on the flat of a face, rising to 1 along the cube edges: there two',
                        '// of the three coordinates are at the surface, so the middle one is large.',
                        'float cubeEdge() {',
                        '\tvec3 a = abs( vCubePosition );',
                        '\tfloat middle = max( min( a.x, a.y ), min( max( a.x, a.y ), a.z ) );',
                        '\treturn smoothstep( 0.405, 0.5, middle );',
                        '}',
                    ].join('\n'),
                )
                // A darker line along every edge keeps each cube distinct, which
                // matters most when the whole shape is glowing one colour.
                .replace('#include <color_fragment>', '#include <color_fragment>\n\tdiffuseColor.rgb *= mix( 1.0, 0.8, cubeEdge() );')
                .replace(
                    '#include <emissivemap_fragment>',
                    '#include <emissivemap_fragment>\n#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA )\n\ttotalEmissiveRadiance *= vColor.rgb;\n#endif\n\ttotalEmissiveRadiance *= mix( 1.0, 0.3, cubeEdge() );',
                );
        };
        return standard;
    }, []);

    const mirrorMaterial = useMemo(
        () => new MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, toneMapped: false }),
        [],
    );

    useEffect(() => () => {
        geometry.dispose();
        material.dispose();
        mirrorMaterial.dispose();
    }, [geometry, material, mirrorMaterial]);

    useEffect(() => {
        material.wireframe = xray;
    }, [material, xray]);

    // Everything the frame loop needs, allocated once.
    const state = useMemo(() => {
        const seeds = new Float32Array(count * 5); // direction xyz, delay jitter, phase
        for (let i = 0; i < count; i++) {
            const u = hash(i * 5 + 11) * 2 - 1;
            const angle = hash(i * 5 + 12) * Math.PI * 2;
            const ring = Math.sqrt(1 - u * u);
            seeds[i * 5] = ring * Math.cos(angle);
            seeds[i * 5 + 1] = u;
            seeds[i * 5 + 2] = ring * Math.sin(angle);
            seeds[i * 5 + 3] = hash(i * 5 + 13);
            seeds[i * 5 + 4] = hash(i * 5 + 14);
        }
        return {
            seeds,
            offsets: new Float32Array(count * 3),
            velocities: new Float32Array(count * 3),
            shapes: new Map<string, CompiledShape>(),
            from: createStageTransform(),
            to: createStageTransform(),
            alt: createStageTransform(),
            matrix: new Matrix4(),
            position: new Vector3(),
            scale: new Vector3(),
            quaternion: new Quaternion(),
            tumble: new Quaternion(),
            axis: new Vector3(),
            a: new Vector3(),
            b: new Vector3(),
            colour: new Color(),
            raycaster: new Raycaster(),
            pointer: new Vector2(),
            projected: new Vector3(),
            nextBlink: 2.5,
            blinkStart: -10,
        };
    }, [count]);

    // Compile the shapes for every stage ahead of time, one per idle slice, so
    // arriving at a new section never stalls a frame on voxelisation.
    useEffect(() => {
        const keys = Array.from(new Set(
            (layout ? layout.split('|') : []).flatMap((shape) => (shape === 'switch' ? ['switchOn', 'switchOff'] : [shape])),
        ));
        let cancelled = false;
        let handle = 0;
        // Safari has no requestIdleCallback; a short timeout is close enough there.
        const hasIdle = typeof window.requestIdleCallback === 'function';
        const idle = (callback: () => void): number =>
            (hasIdle ? window.requestIdleCallback(callback, { timeout: 1500 }) : window.setTimeout(callback, 60));
        const cancel = (id: number) => (hasIdle ? window.cancelIdleCallback(id) : window.clearTimeout(id));
        const next = () => {
            if (cancelled) return;
            const key = keys.find((candidate) => !state.shapes.has(candidate));
            if (!key) return;
            state.shapes.set(key, buildShape(key, count));
            handle = idle(next);
        };
        handle = idle(next);
        return () => {
            cancelled = true;
            cancel(handle);
        };
    }, [layout, count, state]);

    useEffect(() => {
        const mesh = meshRef.current;
        if (!mesh) return;
        mesh.instanceMatrix.setUsage(DynamicDrawUsage);
        mesh.instanceColor = new InstancedBufferAttribute(new Float32Array(count * 3).fill(1), 3);
        mesh.instanceColor.setUsage(DynamicDrawUsage);
        const mirror = mirrorRef.current;
        if (mirror) {
            // The reflection draws the very same instances, flipped about the
            // platform top, so it costs no extra per-cube work on the CPU.
            mirror.instanceMatrix = mesh.instanceMatrix;
            mirror.instanceColor = mesh.instanceColor;
        }
    }, [count, reflection]);

    useFrame((three, rawDelta) => {
        const mesh = meshRef.current;
        if (!mesh || !mesh.instanceColor) return;
        const dt = Math.min(rawDelta, 0.05);
        const s = state;

        const shapeFor = (key: string): CompiledShape => {
            let shape = s.shapes.get(key);
            if (!shape) {
                shape = key === 'scatter' ? buildScatter(count) : buildShape(key, count);
                s.shapes.set(key, shape);
            }
            return shape;
        };

        // Which two shapes are we between, and how far along?
        let keyA: string;
        let keyB: string;
        let indexA: number;
        let indexB: number;
        let t: number;
        if (rig.intro.active) {
            keyA = rig.intro.fromKey;
            keyB = rig.intro.toKey;
            indexA = indexB = 0;
            t = rig.intro.t;
        } else {
            indexA = rig.from;
            indexB = rig.to;
            keyA = stageShapeKey(indexA);
            keyB = stageShapeKey(indexB);
            t = rig.t;
        }
        const shapeA = shapeFor(keyA);
        const shapeB = shapeFor(keyB);
        const poseA = shapePose(keyA === 'scatter' ? 'text' : keyA);
        const poseB = shapePose(keyB);

        const from = writeStageTransform(indexA, keyA === 'scatter' ? 'text' : keyA, s.from);
        const to = writeStageTransform(indexB, keyB, s.to);
        if (rig.intro.active) {
            // The loader word faces the camera squarely.
            const anchor = stageAnchor(0);
            if (keyA !== 'buddy') from.quaternion.setFromAxisAngle(s.axis.set(0, 1, 0), anchor.yaw);
            if (keyB !== 'buddy') to.quaternion.setFromAxisAngle(s.axis.set(0, 1, 0), anchor.yaw);
        }

        // The light switch flips in place: blend between its two voxel sets.
        const switchA = !rig.intro.active && isSwitchStage(indexA);
        const switchB = !rig.intro.active && isSwitchStage(indexB);
        const switchOn = switchA || switchB ? shapeFor('switchOn') : null;
        const switchOff = switchA || switchB ? shapeFor('switchOff') : null;
        const switchMix = easeInOutCubic(rig.switchBlend);

        // Blink on a loose schedule while a shape with a face is at rest.
        if (rig.time > s.nextBlink) {
            s.blinkStart = rig.time;
            s.nextBlink = rig.time + 2.2 + hash(Math.floor(rig.time * 10)) * 3.5;
        }
        const blinkPhase = (rig.time - s.blinkStart) / BLINK_SECONDS;
        const blink = blinkPhase >= 0 && blinkPhase <= 1 ? Math.sin(blinkPhase * Math.PI) : 0;

        // Pointer push: cubes near the pointer ray are nudged aside.
        const pushing = scene.finePointer && !scene.reducedMotion && !rig.intro.active &&
            scene.pointerMovedAt > 0 && performance.now() - scene.pointerMovedAt < 1400;
        let rox = 0, roy = 0, roz = 0, rdx = 0, rdy = 0, rdz = 1;
        if (pushing) {
            s.raycaster.setFromCamera(s.pointer.set(scene.pointerX, scene.pointerY), three.camera);
            ({ x: rox, y: roy, z: roz } = s.raycaster.ray.origin);
            ({ x: rdx, y: rdy, z: rdz } = s.raycaster.ray.direction);
        }

        const burst = scene.burstRequested;
        scene.burstRequested = false;

        const distance = from.position.distanceTo(to.position);
        const flight = 1.1 + distance * 0.1;
        const cubeA = shapeA.cube * from.size * CUBE_FILL;
        const cubeB = shapeB.cube * to.size * CUBE_FILL;
        const centreX = lerp(from.position.x, to.position.x, rig.intro.active ? 0 : rig.ease);
        const centreY = lerp(from.position.y, to.position.y, rig.intro.active ? 0 : rig.ease);
        const centreZ = lerp(from.position.z, to.position.z, rig.intro.active ? 0 : rig.ease);
        rig.focus.set(centreX, centreY, centreZ);

        const palette = rig.palette;
        const colours = mesh.instanceColor.array as Float32Array;
        const { seeds, offsets, velocities } = s;
        const flicker = rig.theme * 0.22;

        for (let i = 0; i < count; i++) {
            const i3 = i * 3;
            const i5 = i * 5;
            const jitter = seeds[i5 + 3];
            const delay = ((i / count) * 0.86 + jitter * 0.14) * STAGGER;
            const e = easeInOutCubic(clamp01((t - delay) / (1 - STAGGER)));

            // Resting position on each of the two stages.
            let ax = shapeA.positions[i3], ay = shapeA.positions[i3 + 1], az = shapeA.positions[i3 + 2];
            let bx = shapeB.positions[i3], by = shapeB.positions[i3 + 1], bz = shapeB.positions[i3 + 2];
            let visibleA = shapeA.visible[i];
            let visibleB = shapeB.visible[i];
            let slotA = shapeA.colors[i];
            let slotB = shapeB.colors[i];
            if (switchOn && switchOff) {
                if (switchA) {
                    ax = lerp(switchOn.positions[i3], switchOff.positions[i3], switchMix);
                    ay = lerp(switchOn.positions[i3 + 1], switchOff.positions[i3 + 1], switchMix);
                    az = lerp(switchOn.positions[i3 + 2], switchOff.positions[i3 + 2], switchMix);
                    visibleA = Math.max(switchOn.visible[i], switchOff.visible[i]);
                    slotA = switchMix > 0.5 ? switchOff.colors[i] : switchOn.colors[i];
                }
                if (switchB) {
                    bx = lerp(switchOn.positions[i3], switchOff.positions[i3], switchMix);
                    by = lerp(switchOn.positions[i3 + 1], switchOff.positions[i3 + 1], switchMix);
                    bz = lerp(switchOn.positions[i3 + 2], switchOff.positions[i3 + 2], switchMix);
                    visibleB = Math.max(switchOn.visible[i], switchOff.visible[i]);
                    slotB = switchMix > 0.5 ? switchOff.colors[i] : switchOn.colors[i];
                }
            }

            s.a.set(ax, ay, az).multiplyScalar(from.size).applyQuaternion(from.quaternion).add(from.position);
            s.b.set(bx, by, bz).multiplyScalar(to.size).applyQuaternion(to.quaternion).add(to.position);

            // In flight each cube leaves the straight line on its own arc.
            const arc = Math.sin(e * Math.PI) * flight;
            const swirl = seeds[i5 + 4] * Math.PI * 2 + e * 3.2;
            let px = lerp(s.a.x, s.b.x, e) + (seeds[i5] * 0.55 + Math.cos(swirl) * 0.75) * arc;
            let py = lerp(s.a.y, s.b.y, e) + seeds[i5 + 1] * 0.45 * arc;
            let pz = lerp(s.a.z, s.b.z, e) + (seeds[i5 + 2] * 0.55 + Math.sin(swirl) * 0.75) * arc;

            // Spring-damped displacement from pointer pushes and bursts.
            let vx = velocities[i3], vy = velocities[i3 + 1], vz = velocities[i3 + 2];
            let ox = offsets[i3], oy = offsets[i3 + 1], oz = offsets[i3 + 2];
            if (pushing) {
                const wx = px + ox - rox, wy = py + oy - roy, wz = pz + oz - roz;
                const along = wx * rdx + wy * rdy + wz * rdz;
                const cx = wx - rdx * along, cy = wy - rdy * along, cz = wz - rdz * along;
                const d = Math.sqrt(cx * cx + cy * cy + cz * cz);
                if (d < PUSH_RADIUS && d > 1e-4) {
                    const force = ((1 - d / PUSH_RADIUS) ** 2 * PUSH_STRENGTH * dt) / d;
                    vx += cx * force;
                    vy += cy * force;
                    vz += cz * force;
                }
            }
            if (burst) {
                const rx = px - centreX, ry = py - centreY, rz = pz - centreZ;
                const length = Math.sqrt(rx * rx + ry * ry + rz * rz) || 1;
                const power = 7 + jitter * 7;
                vx += (rx / length) * power + seeds[i5] * 2;
                vy += (ry / length) * power + 2.5;
                vz += (rz / length) * power + seeds[i5 + 2] * 2;
            }
            vx += (-SPRING * ox - DAMPING * vx) * dt;
            vy += (-SPRING * oy - DAMPING * vy) * dt;
            vz += (-SPRING * oz - DAMPING * vz) * dt;
            ox += vx * dt;
            oy += vy * dt;
            oz += vz * dt;
            velocities[i3] = vx; velocities[i3 + 1] = vy; velocities[i3 + 2] = vz;
            offsets[i3] = ox; offsets[i3 + 1] = oy; offsets[i3 + 2] = oz;
            px += ox; py += oy; pz += oz;

            // Orientation: blend the two stage poses, tumbling while airborne.
            s.quaternion.copy(from.quaternion).slerp(to.quaternion, e);
            const spin = Math.sin(e * Math.PI) * (2.5 + jitter * 4) + Math.min(2, Math.hypot(ox, oy, oz)) * 1.5;
            if (spin > 1e-3) {
                s.tumble.setFromAxisAngle(s.axis.set(seeds[i5 + 2], seeds[i5], seeds[i5 + 1]).normalize(), spin);
                s.quaternion.multiply(s.tumble);
            }

            const size = lerp(visibleA * cubeA, visibleB * cubeB, e) * rig.pop;
            let sizeY = size;
            if (blink > 0) {
                const faceA = poseA.alive && e < 0.02 && (slotA === SLOT.DARK || slotA === SLOT.PAPER);
                const faceB = poseB.alive && e > 0.98 && (slotB === SLOT.DARK || slotB === SLOT.PAPER);
                if (faceA || faceB) sizeY = size * (1 - blink * 0.86);
            }

            s.matrix.compose(s.position.set(px, py, pz), s.quaternion, s.scale.set(size, sizeY, size));
            mesh.setMatrixAt(i, s.matrix);

            s.colour.copy(palette[slotA]);
            if (slotA !== slotB) s.colour.lerp(palette[slotB], e);
            const glow = 1 + flicker * Math.sin(rig.time * (2.5 + jitter * 5) + jitter * 40);
            colours[i3] = s.colour.r * glow;
            colours[i3 + 1] = s.colour.g * glow;
            colours[i3 + 2] = s.colour.b * glow;
        }

        mesh.instanceMatrix.needsUpdate = true;
        mesh.instanceColor.needsUpdate = true;

        // Matte clay by day, embers by night.
        material.emissiveIntensity = rig.theme * 0.66;
        material.roughness = lerp(0.58, 0.4, rig.theme);

        const mirror = mirrorRef.current;
        if (mirror) {
            const nearest = rig.t < 0.5 ? rig.from : rig.to;
            const planeY = stageAnchor(nearest).y + PLATFORM_TOP;
            // y' = planeY - SQUASH * (y - planeY): a flattened image just under the glass.
            mirror.position.y = planeY * (1 + MIRROR_SQUASH);
            mirrorMaterial.opacity = rig.theme * 0.26 * Math.max(0, rig.settle * 2 - 1) * (rig.intro.active ? 0 : 1);
            mirror.visible = mirrorMaterial.opacity > 0.004;
        }

        // Publish where the buddy is on screen, for click and drag hit-testing.
        s.projected.copy(rig.focus).project(three.camera);
        scene.buddyScreenX = (s.projected.x * 0.5 + 0.5) * three.size.width;
        scene.buddyScreenY = (-s.projected.y * 0.5 + 0.5) * three.size.height;
        const reach = lerp(from.size, to.size, rig.ease);
        s.projected.set(centreX, centreY + reach, centreZ).project(three.camera);
        scene.buddyScreenRadius = Math.abs((-s.projected.y * 0.5 + 0.5) * three.size.height - scene.buddyScreenY) * 1.15;

        scene.stats.cubes = count;
        scene.stats.shape = t < 0.5 ? keyA : keyB;
    });

    return (
        <>
            <instancedMesh ref={meshRef} args={[geometry, material, count]} frustumCulled={false} castShadow receiveShadow />
            {reflection && (
                <instancedMesh ref={mirrorRef} args={[geometry, mirrorMaterial, count]} frustumCulled={false} scale={[1, -MIRROR_SQUASH, 1]} renderOrder={-1} />
            )}
        </>
    );
}
