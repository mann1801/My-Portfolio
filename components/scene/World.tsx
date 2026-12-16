'use client';

import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import {
    AdditiveBlending, BoxGeometry, BufferAttribute, BufferGeometry, Color, DoubleSide, Group, InstancedMesh,
    Matrix4, MeshStandardMaterial, PlaneGeometry, Points, PointsMaterial, Quaternion, Vector3,
} from 'three';
import {
    createStageTransform, PLATFORM_TOP, rig, stageShapeKey, writeStageTransform,
} from '@/components/scene/rig';
import { hash, lerp, smoothstep, stageAnchor, STAGE_DROP } from '@/lib/scene/path';
import { parseShapeKey, pipelineNodes } from '@/lib/scene/shapes';
import { scene, stageLayoutSignal, useSignal } from '@/lib/scene/store';

/* ------------------------------------------------------------ materials -- */

const PAPER = { light: new Color('#e6dccb'), dark: new Color('#2b2019') };
const SHEET = { light: new Color('#fbf8f2'), dark: new Color('#2a2019') };
const INK = { light: new Color('#2b231d'), dark: new Color('#3b2c22') };
const ACCENT = { light: new Color('#d9682b'), dark: new Color('#ff7a33') };
const GLASS = { light: new Color('#ece3d3'), dark: new Color('#120c09') };

/**
 * A handful of materials shared by every prop. Their colours are blended
 * between the light and dark halves once per frame, so the whole set changes
 * with the lights-off moment without touching individual meshes.
 */
function useSetMaterials() {
    const materials = useMemo(() => ({
        paper: new MeshStandardMaterial({ roughness: 0.92 }),
        sheet: new MeshStandardMaterial({ roughness: 0.85, side: DoubleSide }),
        ink: new MeshStandardMaterial({ roughness: 0.7 }),
        accent: new MeshStandardMaterial({ roughness: 0.55, emissive: new Color('#ff7a33'), emissiveIntensity: 0 }),
        // Solid paper by day; by night it turns to dark glass so the squashed
        // reflection of the cubes shows through it.
        platform: new MeshStandardMaterial({ roughness: 0.9, transparent: true }),
    }), []);

    useEffect(() => () => Object.values(materials).forEach((material) => material.dispose()), [materials]);

    useFrame(() => {
        const theme = rig.theme;
        materials.paper.color.copy(PAPER.light).lerp(PAPER.dark, theme);
        materials.sheet.color.copy(SHEET.light).lerp(SHEET.dark, theme);
        materials.ink.color.copy(INK.light).lerp(INK.dark, theme);
        materials.accent.color.copy(ACCENT.light).lerp(ACCENT.dark, theme);
        materials.accent.emissiveIntensity = theme * 0.7;
        materials.platform.color.copy(GLASS.light).lerp(GLASS.dark, theme);
        materials.platform.opacity = lerp(1, 0.5, theme);
        materials.platform.roughness = lerp(0.9, 0.18, theme);
        materials.platform.metalness = lerp(0, 0.35, theme);
        materials.platform.depthWrite = theme < 0.5;
    });

    return materials;
}

type SetMaterials = ReturnType<typeof useSetMaterials>;

/* ------------------------------------------------------------ set pieces -- */

const FLOOR = PLATFORM_TOP;

function Platform({ materials, radius = 2.15 }: { materials: SetMaterials; radius?: number }) {
    return (
        <group>
            <mesh position={[0, FLOOR - 0.09, 0]} receiveShadow material={materials.platform}>
                <cylinderGeometry args={[radius, radius, 0.18, 64]} />
            </mesh>
            <mesh position={[0, FLOOR - 0.02, 0]} rotation={[Math.PI / 2, 0, 0]} material={materials.accent}>
                <torusGeometry args={[radius, 0.022, 8, 96]} />
            </mesh>
        </group>
    );
}

/** Loose sheets and a pencil: the desk the journey starts from. */
function PaperStack({ materials, mirror = false }: { materials: SetMaterials; mirror?: boolean }) {
    const side = mirror ? -1 : 1;
    return (
        <group position={[-1.2 * side, FLOOR, 0.85]}>
            {[0, 1, 2].map((i) => (
                <mesh key={i} position={[i * 0.05, 0.012 + i * 0.024, -i * 0.04]} rotation={[0, 0.25 * side + i * 0.22, 0]} castShadow receiveShadow material={materials.sheet}>
                    <boxGeometry args={[1.05, 0.02, 1.45]} />
                </mesh>
            ))}
            <mesh position={[0.25, 0.11, 0.15]} rotation={[Math.PI / 2, 0, 0.9 * side]} castShadow material={materials.accent}>
                <cylinderGeometry args={[0.035, 0.035, 1.0, 6]} />
            </mesh>
        </group>
    );
}

function Mug({ materials }: { materials: SetMaterials }) {
    return (
        <group position={[1.45, FLOOR, 0.9]}>
            <mesh position={[0, 0.27, 0]} castShadow receiveShadow material={materials.sheet}>
                <cylinderGeometry args={[0.24, 0.2, 0.54, 24]} />
            </mesh>
            <mesh position={[0, 0.535, 0]} rotation={[-Math.PI / 2, 0, 0]} material={materials.ink}>
                <circleGeometry args={[0.2, 24]} />
            </mesh>
            <mesh position={[0.27, 0.28, 0]} castShadow material={materials.sheet}>
                <torusGeometry args={[0.13, 0.035, 8, 20]} />
            </mesh>
        </group>
    );
}

function SwitchWall({ materials }: { materials: SetMaterials }) {
    return (
        <group>
            <mesh position={[0, 0.5, -0.75]} receiveShadow material={materials.paper}>
                <boxGeometry args={[5.4, 5.2, 0.24]} />
            </mesh>
            <mesh position={[0, FLOOR + 0.2, -0.56]} material={materials.ink}>
                <boxGeometry args={[5.4, 0.3, 0.16]} />
            </mesh>
        </group>
    );
}

function LaunchPad({ materials }: { materials: SetMaterials }) {
    return (
        <group>
            <mesh position={[0, FLOOR + 0.03, 0]} rotation={[Math.PI / 2, 0, 0]} material={materials.ink}>
                <torusGeometry args={[1.35, 0.06, 8, 48]} />
            </mesh>
            <group position={[-1.75, FLOOR, -0.7]}>
                <mesh position={[0, 1.7, 0]} castShadow material={materials.ink}>
                    <boxGeometry args={[0.16, 3.4, 0.16]} />
                </mesh>
                <mesh position={[0.42, 1.7, 0]} castShadow material={materials.ink}>
                    <boxGeometry args={[0.16, 3.4, 0.16]} />
                </mesh>
                {[0.5, 1.3, 2.1, 2.9].map((y) => (
                    <mesh key={y} position={[0.21, y, 0]} material={materials.accent}>
                        <boxGeometry args={[0.5, 0.07, 0.1]} />
                    </mesh>
                ))}
                <mesh position={[0.95, 2.6, 0]} material={materials.ink}>
                    <boxGeometry args={[1.0, 0.09, 0.12]} />
                </mesh>
            </group>
        </group>
    );
}

function Plinth({ materials }: { materials: SetMaterials }) {
    return (
        <group>
            {[1.5, 1.2, 0.92].map((radius, i) => (
                <mesh key={radius} position={[0, FLOOR + 0.1 + i * 0.2, 0]} castShadow receiveShadow material={i === 2 ? materials.ink : materials.paper}>
                    <cylinderGeometry args={[radius, radius, 0.2, 48]} />
                </mesh>
            ))}
        </group>
    );
}

/** A window onto the night sky behind the paper plane. */
function WindowFrame({ materials }: { materials: SetMaterials }) {
    const bar = (key: string, position: [number, number, number], size: [number, number, number]) => (
        <mesh key={key} position={position} castShadow material={materials.paper}>
            <boxGeometry args={size} />
        </mesh>
    );
    return (
        <group position={[0, 0.55, -2.1]}>
            {bar('top', [0, 2.35, 0], [4.6, 0.22, 0.26])}
            {bar('bottom', [0, -2.35, 0], [4.9, 0.3, 0.42])}
            {bar('left', [-2.2, 0, 0], [0.22, 4.7, 0.26])}
            {bar('right', [2.2, 0, 0], [0.22, 4.7, 0.26])}
            {bar('mullion', [0, 0, 0], [0.12, 4.6, 0.14])}
            {bar('transom', [0, 0.4, 0], [4.3, 0.12, 0.14])}
            <mesh position={[1.25, 1.35, -1.6]} material={materials.accent}>
                <sphereGeometry args={[0.42, 24, 16]} />
            </mesh>
        </group>
    );
}

function propsFor(shape: string, materials: SetMaterials) {
    switch (parseShapeKey(shape).name) {
        case 'buddy':
            return <><Platform materials={materials} /><PaperStack materials={materials} /></>;
        case 'bubble':
            return <><Platform materials={materials} /><PaperStack materials={materials} mirror /></>;
        case 'laptop':
            return <><Platform materials={materials} /><Mug materials={materials} /></>;
        case 'cap':
            return <Platform materials={materials} radius={1.9} />;
        case 'switch':
            return <><Platform materials={materials} radius={2.3} /><SwitchWall materials={materials} /></>;
        case 'rocket':
            return <><Platform materials={materials} /><LaunchPad materials={materials} /></>;
        case 'pipeline':
            return <Platform materials={materials} radius={2.45} />;
        case 'trophy':
            return <><Platform materials={materials} /><Plinth materials={materials} /></>;
        case 'plane':
            return <><Platform materials={materials} /><WindowFrame materials={materials} /></>;
        default:
            return <Platform materials={materials} />;
    }
}

/**
 * One group of props per stage, placed at the stage anchor and turned to face
 * its camera. Each group grows in as the journey approaches and shrinks away
 * after, so only the nearest one or two are ever drawn.
 */
export function StageSets() {
    const layout = useSignal(stageLayoutSignal);
    const materials = useSetMaterials();
    const groups = useRef<(Group | null)[]>([]);
    const shapes = useMemo(() => (layout ? layout.split('|') : []), [layout]);

    useFrame(() => {
        groups.current.forEach((group, index) => {
            if (!group) return;
            const presence = smoothstep(1.15, 0.35, Math.abs(rig.position - index)) * (rig.intro.active ? rig.introMix : 1);
            group.visible = presence > 0.001;
            group.scale.setScalar(Math.max(0.0001, presence));
        });
    });

    return (
        <>
            {shapes.map((shape, index) => {
                const anchor = stageAnchor(index);
                return (
                    <group
                        key={`${index}-${shape}`}
                        ref={(node) => { groups.current[index] = node; }}
                        position={[anchor.x, anchor.y, anchor.z]}
                        rotation={[0, anchor.yaw, 0]}
                        visible={false}
                    >
                        {propsFor(shape, materials)}
                    </group>
                );
            })}
        </>
    );
}

/* -------------------------------------------------------- flow packets -- */

const PACKETS = 5;

/**
 * Small cubes that hop from node to node of the pipeline the buddy is
 * currently showing: a request travelling through the project's architecture.
 */
export function FlowPackets() {
    const meshRef = useRef<InstancedMesh>(null);
    const geometry = useMemo(() => new BoxGeometry(1, 1, 1), []);
    const material = useMemo(
        () => new MeshStandardMaterial({ color: '#ffc061', emissive: new Color('#ffb347'), emissiveIntensity: 0.6, roughness: 0.4 }),
        [],
    );
    const scratch = useMemo(() => ({
        transform: createStageTransform(),
        matrix: new Matrix4(),
        position: new Vector3(),
        scale: new Vector3(),
        quaternion: new Quaternion(),
    }), []);

    useEffect(() => () => {
        geometry.dispose();
        material.dispose();
    }, [geometry, material]);

    useFrame(() => {
        const mesh = meshRef.current;
        if (!mesh) return;
        const index = rig.t < 0.5 ? rig.from : rig.to;
        const key = stageShapeKey(index);
        const { name, arg } = parseShapeKey(key);
        // Only once the pipeline has fully formed.
        const presence = name === 'pipeline' && !rig.intro.active ? smoothstep(0.82, 1, rig.settle) : 0;
        mesh.visible = presence > 0.01;
        if (!mesh.visible) return;

        const nodes = pipelineNodes(Number(arg));
        const transform = writeStageTransform(index, key, scratch.transform);
        const hops = nodes.length - 1;
        const speed = scene.reducedMotion ? 0 : 0.55;

        for (let i = 0; i < PACKETS; i++) {
            const travel = (rig.time * speed + i / PACKETS) % 1;
            const along = travel * hops;
            const hop = Math.min(hops - 1, Math.floor(along));
            const f = along - hop;
            const [ax, ay, az] = nodes[hop];
            const [bx, by, bz] = nodes[hop + 1];
            scratch.position
                .set(lerp(ax, bx, f), lerp(ay, by, f) + 0.2 + Math.sin(f * Math.PI) * 0.22, lerp(az, bz, f))
                .multiplyScalar(transform.size)
                .applyQuaternion(transform.quaternion)
                .add(transform.position);
            // Fade in at the first node and out at the last.
            const size = 0.13 * presence * Math.min(1, travel * 8, (1 - travel) * 8);
            scratch.matrix.compose(scratch.position, transform.quaternion, scratch.scale.setScalar(size));
            mesh.setMatrixAt(i, scratch.matrix);
        }
        mesh.instanceMatrix.needsUpdate = true;
    });

    return <instancedMesh ref={meshRef} args={[geometry, material, PACKETS]} frustumCulled={false} castShadow visible={false} />;
}

/* ------------------------------------------------------------ particles -- */

function journeyDepth() {
    return Math.max(1, scene.stages.length) * STAGE_DROP;
}

const SHEETS = 34;

/** Sheets of paper drifting upward through the light half of the journey. */
export function PaperSheets() {
    const meshRef = useRef<InstancedMesh>(null);
    const geometry = useMemo(() => new PlaneGeometry(0.62, 0.84), []);
    const material = useMemo(() => new MeshStandardMaterial({ color: '#fbf8f2', roughness: 0.9, side: DoubleSide, emissive: new Color('#fbf8f2'), emissiveIntensity: 0.3 }), []);
    const scratch = useMemo(() => ({
        matrix: new Matrix4(), position: new Vector3(), scale: new Vector3(), quaternion: new Quaternion(), axis: new Vector3(),
    }), []);

    useEffect(() => () => {
        geometry.dispose();
        material.dispose();
    }, [geometry, material]);

    useFrame(({ camera }) => {
        const mesh = meshRef.current;
        if (!mesh) return;
        const presence = 1 - rig.theme;
        mesh.visible = presence > 0.01;
        if (!mesh.visible) return;
        const span = 26;
        const time = scene.reducedMotion ? 0 : rig.time;
        for (let i = 0; i < SHEETS; i++) {
            const angle = hash(i * 7 + 1) * Math.PI * 2;
            // Wrap vertically around the camera so there are always sheets nearby.
            const rise = hash(i * 7 + 3) * span + time * (0.16 + hash(i * 7 + 4) * 0.22);
            const y = camera.position.y + ((((rise - camera.position.y) % span) + span) % span) - span / 2;
            // Spread to the sides and behind the buddy; never between it and the camera.
            const side = hash(i * 7 + 2) < 0.5 ? -1 : 1;
            scratch.position.set(
                rig.focus.x + side * (3.2 + hash(i * 7 + 8) * 9),
                y,
                rig.focus.z - 1.5 - hash(i * 7 + 9) * 9,
            );
            scratch.axis.set(hash(i * 7 + 5) - 0.5, hash(i * 7 + 6) - 0.5, 0.4).normalize();
            scratch.quaternion.setFromAxisAngle(scratch.axis, angle + time * (0.2 + hash(i * 7 + 7) * 0.5));
            // Shrink near the wrap seam so sheets never pop in or out.
            const edge = Math.min(1, (span / 2 - Math.abs(y - camera.position.y)) / 3);
            scratch.matrix.compose(scratch.position, scratch.quaternion, scratch.scale.setScalar(Math.max(0.0001, presence * edge)));
            mesh.setMatrixAt(i, scratch.matrix);
        }
        mesh.instanceMatrix.needsUpdate = true;
    });

    return <instancedMesh ref={meshRef} args={[geometry, material, SHEETS]} frustumCulled={false} castShadow />;
}

const DEBRIS = 110;

/** Stray cubes scattered along the whole column; they give the descent parallax. */
export function Debris() {
    const meshRef = useRef<InstancedMesh>(null);
    const layout = useSignal(stageLayoutSignal);
    const geometry = useMemo(() => new BoxGeometry(1, 1, 1), []);
    const material = useMemo(() => new MeshStandardMaterial({ roughness: 0.6, emissive: new Color('#ff7a33'), emissiveIntensity: 0 }), []);
    const scratch = useMemo(() => ({
        matrix: new Matrix4(), position: new Vector3(), scale: new Vector3(), quaternion: new Quaternion(), axis: new Vector3(),
    }), []);

    useEffect(() => () => {
        geometry.dispose();
        material.dispose();
    }, [geometry, material]);

    useFrame(() => {
        const mesh = meshRef.current;
        if (!mesh) return;
        const depth = journeyDepth();
        const time = scene.reducedMotion ? 0 : rig.time;
        material.color.copy(ACCENT.light).lerp(ACCENT.dark, rig.theme);
        material.emissiveIntensity = rig.theme * 0.45;
        for (let i = 0; i < DEBRIS; i++) {
            const angle = hash(i * 9 + 1) * Math.PI * 2 + time * 0.02;
            const radius = 5.5 + hash(i * 9 + 2) * 9;
            const y = 6 - hash(i * 9 + 3) * (depth + 10) + Math.sin(time * 0.4 + i) * 0.15;
            scratch.position.set(Math.cos(angle) * radius, y, Math.sin(angle) * radius);
            scratch.axis.set(hash(i * 9 + 4) - 0.5, hash(i * 9 + 5) - 0.5, hash(i * 9 + 6) - 0.5).normalize();
            scratch.quaternion.setFromAxisAngle(scratch.axis, time * (0.15 + hash(i * 9 + 7) * 0.4) + i);
            scratch.matrix.compose(scratch.position, scratch.quaternion, scratch.scale.setScalar(0.07 + hash(i * 9 + 8) * 0.16));
            mesh.setMatrixAt(i, scratch.matrix);
        }
        mesh.instanceMatrix.needsUpdate = true;
    });

    // `layout` is read so the cubes are redistributed when the page length changes.
    return <instancedMesh key={layout} ref={meshRef} args={[geometry, material, DEBRIS]} frustumCulled={false} />;
}

function pointCloud(count: number, place: (i: number, out: Float32Array) => void): BufferGeometry {
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) place(i, positions);
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new BufferAttribute(positions, 3));
    return geometry;
}

const SPARKS = 220;
const MOTES = 140;
const STARS = 420;

/**
 * Three point clouds that follow the camera: dust motes by day, rising sparks
 * and distant stars by night.
 */
export function Particles() {
    const sparks = useRef<Points>(null);
    const motes = useRef<Points>(null);
    const stars = useRef<Points>(null);

    const sparkGeometry = useMemo(() => pointCloud(SPARKS, () => undefined), []);
    const moteGeometry = useMemo(() => pointCloud(MOTES, () => undefined), []);
    const starGeometry = useMemo(() => pointCloud(STARS, (i, out) => {
        const u = hash(i * 3 + 1) * 2 - 1;
        const angle = hash(i * 3 + 2) * Math.PI * 2;
        const ring = Math.sqrt(1 - u * u);
        out[i * 3] = ring * Math.cos(angle) * 70;
        out[i * 3 + 1] = u * 70;
        out[i * 3 + 2] = ring * Math.sin(angle) * 70;
    }), []);

    const sparkMaterial = useMemo(() => new PointsMaterial({
        color: '#ffb066', size: 0.085, transparent: true, opacity: 0, depthWrite: false, blending: AdditiveBlending,
    }), []);
    const moteMaterial = useMemo(() => new PointsMaterial({
        color: '#7a6a58', size: 0.045, transparent: true, opacity: 0, depthWrite: false,
    }), []);
    const starMaterial = useMemo(() => new PointsMaterial({
        color: '#fff1dc', size: 1.6, sizeAttenuation: false, transparent: true, opacity: 0, depthWrite: false, fog: false,
    }), []);

    useEffect(() => () => {
        [sparkGeometry, moteGeometry, starGeometry].forEach((geometry) => geometry.dispose());
        [sparkMaterial, moteMaterial, starMaterial].forEach((material) => material.dispose());
    }, [sparkGeometry, moteGeometry, starGeometry, sparkMaterial, moteMaterial, starMaterial]);

    useFrame(({ camera }) => {
        const time = scene.reducedMotion ? 0 : rig.time;
        const drift = (points: Points | null, count: number, span: number, speed: number, seedBase: number) => {
            if (!points || !points.visible) return;
            const attribute = points.geometry.getAttribute('position') as BufferAttribute;
            const array = attribute.array as Float32Array;
            for (let i = 0; i < count; i++) {
                const seed = seedBase + i * 5;
                const angle = hash(seed + 1) * Math.PI * 2 + time * 0.05 * (hash(seed + 2) - 0.5);
                const radius = 1.5 + hash(seed + 3) * 9;
                const rise = hash(seed + 4) * span + time * speed * (0.5 + hash(seed + 5));
                array[i * 3] = rig.focus.x + Math.cos(angle) * radius + Math.sin(time * 0.7 + i) * 0.12;
                array[i * 3 + 1] = camera.position.y + ((((rise - camera.position.y) % span) + span) % span) - span / 2;
                array[i * 3 + 2] = rig.focus.z + Math.sin(angle) * radius;
            }
            attribute.needsUpdate = true;
        };

        sparkMaterial.opacity = rig.theme * 0.9;
        moteMaterial.opacity = (1 - rig.theme) * 0.4;
        starMaterial.opacity = rig.theme * 0.75;
        if (sparks.current) sparks.current.visible = sparkMaterial.opacity > 0.01;
        if (motes.current) motes.current.visible = moteMaterial.opacity > 0.01;
        if (stars.current) {
            stars.current.visible = starMaterial.opacity > 0.01;
            stars.current.position.copy(camera.position);
        }
        drift(sparks.current, SPARKS, 16, 0.7, 1000);
        drift(motes.current, MOTES, 14, 0.12, 5000);
    });

    return (
        <>
            <points ref={sparks} geometry={sparkGeometry} material={sparkMaterial} frustumCulled={false} />
            <points ref={motes} geometry={moteGeometry} material={moteMaterial} frustumCulled={false} />
            <points ref={stars} geometry={starGeometry} material={starMaterial} frustumCulled={false} />
        </>
    );
}
