'use client';

import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import {
    BoxGeometry, Color, DynamicDrawUsage, Group, InstancedBufferAttribute, InstancedMesh, Matrix4, Mesh,
    MeshStandardMaterial, Quaternion, Raycaster, Vector2, Vector3,
} from 'three';
import { PLATFORM_TOP, rig } from '@/components/scene/rig';
import { damp, lerp, smoothstep, stageAnchor } from '@/lib/scene/path';
import { hoveredSkillSignal, scene, stageLayoutSignal, useSignal } from '@/lib/scene/store';

export interface SkylineSkill {
    name: string;
    category: string;
    proficiency: number;
}

const MIN_HEIGHT = 0.3;
const MAX_HEIGHT = 2.2;
const TOWER_WIDTH = 0.34;
/**
 * The city is a compact block behind the buddy: three rows deep, so it stays
 * on the buddy's side of the viewport and never runs behind the page text.
 */
const ROWS = 3;
const COLUMN_SPACING = 0.5;
const ROW_SPACING = 0.58;
const FRONT_ROW_Z = -1.75;

const GROUND = { light: new Color('#e6dccb'), dark: new Color('#1c1511') };
const LOW = { light: new Color('#c9b89e'), dark: new Color('#3a2a1e') };
const HIGH = { light: new Color('#d9682b'), dark: new Color('#ff7a33') };
const HOVER = { light: new Color('#1b1612'), dark: new Color('#fff0d8') };

/**
 * The skills as a city: one tower per skill, height from its proficiency,
 * grouped into districts by category. Hovering a tower highlights the skill
 * in the page, and hovering a skill in the page highlights its tower.
 */
export default function Skyline({ skills }: { skills: SkylineSkill[] }) {
    const groupRef = useRef<Group>(null);
    const meshRef = useRef<InstancedMesh>(null);
    const layout = useSignal(stageLayoutSignal);

    const stageIndex = useMemo(() => (layout ? layout.split('|').indexOf('cap') : -1), [layout]);

    // District order: categories in first-seen order, skills tallest first within each.
    const towers = useMemo(() => {
        const categories = Array.from(new Set(skills.map((skill) => skill.category)));
        const ordered = [...skills].sort((a, b) =>
            categories.indexOf(a.category) - categories.indexOf(b.category) || b.proficiency - a.proficiency);
        const columns = Math.ceil(ordered.length / ROWS) || 1;
        return ordered.map((skill, index) => {
            const column = Math.floor(index / ROWS);
            const row = index % ROWS;
            return {
                name: skill.name,
                // Alternate rows are offset by half a step, like city blocks.
                x: (column - (columns - 1) / 2 + (row % 2) * 0.5) * COLUMN_SPACING,
                z: FRONT_ROW_Z - row * ROW_SPACING,
                height: lerp(MIN_HEIGHT, MAX_HEIGHT, Math.min(1, Math.max(0, (skill.proficiency - 50) / 50))),
                tone: categories.length <= 1 ? 1 : categories.indexOf(skill.category) / (categories.length - 1),
            };
        });
    }, [skills]);

    const count = Math.max(1, towers.length);
    const geometry = useMemo(() => new BoxGeometry(1, 1, 1).translate(0, 0.5, 0), []);
    const material = useMemo(
        () => new MeshStandardMaterial({ roughness: 0.7, emissive: new Color('#ffffff'), emissiveIntensity: 0 }),
        [],
    );
    const groundRef = useRef<Mesh>(null);
    /** True while the current hover was set by pointing at a tower (not by the list). */
    const picked = useRef(false);
    const groundMaterial = useMemo(() => new MeshStandardMaterial({ roughness: 0.9 }), []);
    const scratch = useMemo(() => ({
        matrix: new Matrix4(), position: new Vector3(), scale: new Vector3(), quaternion: new Quaternion(),
        colour: new Color(), accent: new Color(), raycaster: new Raycaster(), pointer: new Vector2(),
        lift: new Float32Array(count), frame: 0,
    }), [count]);

    useEffect(() => {
        material.onBeforeCompile = (shader) => {
            shader.fragmentShader = shader.fragmentShader.replace(
                '#include <emissivemap_fragment>',
                '#include <emissivemap_fragment>\n#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA )\n\ttotalEmissiveRadiance *= vColor.rgb;\n#endif',
            );
        };
        return () => {
            geometry.dispose();
            material.dispose();
            groundMaterial.dispose();
        };
    }, [geometry, material, groundMaterial]);

    useEffect(() => {
        const mesh = meshRef.current;
        if (!mesh) return;
        mesh.instanceMatrix.setUsage(DynamicDrawUsage);
        mesh.instanceColor = new InstancedBufferAttribute(new Float32Array(count * 3).fill(1), 3);
        mesh.instanceColor.setUsage(DynamicDrawUsage);
    }, [count]);

    useFrame((three, rawDelta) => {
        const group = groupRef.current;
        const mesh = meshRef.current;
        if (!group || !mesh || !mesh.instanceColor || stageIndex < 0 || towers.length === 0) {
            if (group) group.visible = false;
            return;
        }
        const dt = Math.min(rawDelta, 0.05);
        const presence = smoothstep(1.1, 0.25, Math.abs(rig.position - stageIndex));
        group.visible = presence > 0.001;
        if (presence < 0.95 && picked.current) {
            // Leaving the stage: release a hover that came from pointing at a tower.
            picked.current = false;
            hoveredSkillSignal.set(null);
        }
        if (!group.visible) return;

        const anchor = stageAnchor(stageIndex);
        group.position.set(anchor.x, anchor.y + PLATFORM_TOP, anchor.z);
        group.rotation.y = anchor.yaw;

        // Pointer picking, a few times a second and only over open scene.
        const s = scratch;
        s.frame += 1;
        const picking = scene.finePointer && !scene.pointerOverContent && presence > 0.95 &&
            performance.now() - scene.pointerMovedAt < 2500;
        if (s.frame % 4 === 0) {
            if (picking) {
                s.raycaster.setFromCamera(s.pointer.set(scene.pointerX, scene.pointerY), three.camera);
                const hit = s.raycaster.intersectObject(mesh, false)[0];
                hoveredSkillSignal.set(hit?.instanceId !== undefined ? towers[hit.instanceId].name : null);
                picked.current = hit?.instanceId !== undefined;
            } else if (picked.current) {
                picked.current = false;
                hoveredSkillSignal.set(null);
            }
        }
        const hovered = hoveredSkillSignal.get();

        material.emissiveIntensity = rig.theme * 0.55;
        groundMaterial.color.copy(GROUND.light).lerp(GROUND.dark, rig.theme);
        if (groundRef.current) groundRef.current.scale.setScalar(Math.max(0.0001, presence));
        const colours = mesh.instanceColor.array as Float32Array;
        for (let i = 0; i < towers.length; i++) {
            const tower = towers[i];
            const active = tower.name === hovered;
            s.lift[i] += ((active ? 1 : 0) - s.lift[i]) * damp(12, dt);
            // Towers rise one after another as the stage arrives.
            const rise = smoothstep(i / towers.length * 0.5, i / towers.length * 0.5 + 0.5, presence);
            const height = tower.height * rise * (1 + s.lift[i] * 0.12);
            s.matrix.compose(
                s.position.set(tower.x, 0, tower.z),
                s.quaternion,
                s.scale.set(TOWER_WIDTH, Math.max(0.0001, height), TOWER_WIDTH),
            );
            mesh.setMatrixAt(i, s.matrix);

            s.colour.copy(LOW.light).lerp(LOW.dark, rig.theme);
            s.accent.copy(HIGH.light).lerp(HIGH.dark, rig.theme);
            s.colour.lerp(s.accent, 0.25 + tower.tone * 0.75);
            if (s.lift[i] > 0.001) s.colour.lerp(s.accent.copy(HOVER.light).lerp(HOVER.dark, rig.theme), s.lift[i]);
            colours[i * 3] = s.colour.r;
            colours[i * 3 + 1] = s.colour.g;
            colours[i * 3 + 2] = s.colour.b;
        }
        mesh.instanceMatrix.needsUpdate = true;
        mesh.instanceColor.needsUpdate = true;
        // Instances move every frame, so the cached bounds used for picking must be refreshed.
        mesh.boundingSphere = null;
        mesh.boundingBox = null;
    });

    return (
        <group ref={groupRef} visible={false}>
            <mesh ref={groundRef} position={[0, -0.07, FRONT_ROW_Z - ROW_SPACING]} receiveShadow material={groundMaterial}>
                <boxGeometry args={[Math.ceil(count / ROWS) * COLUMN_SPACING + 0.9, 0.14, ROWS * ROW_SPACING + 0.5]} />
            </mesh>
            <instancedMesh ref={meshRef} args={[geometry, material, count]} frustumCulled={false} castShadow receiveShadow />
        </group>
    );
}
