'use client';

import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import {
    Color, DirectionalLight, Fog, HemisphereLight, PerspectiveCamera, PointLight, Vector3,
} from 'three';
import { isSwitchStage, rig, updateJourney, updatePalette } from '@/components/scene/rig';
import { canSpell } from '@/lib/scene/font';
import { clamp01, damp, easeInOutCubic, lerp, stageAnchor } from '@/lib/scene/path';
import { contactSignal, darkSignal, introSignal, scene, sceneStatusSignal } from '@/lib/scene/store';

const RAIN_SECONDS = 1.1;
const HOLD_SECONDS = 0.55;
const FORM_SECONDS = 1.05;
const DIRECT_SECONDS = 1.5;

/**
 * Runs before every other frame callback and derives the shared rig values:
 * smoothed journey position, theme blend, pointer gaze, loader timeline and
 * one-off reactions. Also owns the frame statistics shown in x-ray mode.
 */
export function RigDriver({ word }: { word: string }) {
    const gl = useThree((three) => three.gl);
    const intro = useRef({ startedAt: -1, finished: false });
    const frames = useRef({ count: 0, since: 0 });
    const lastStage = useRef(0);
    const popAt = useRef(-10);
    const seenContact = useRef(0);

    useEffect(() => {
        gl.info.autoReset = false;
        sceneStatusSignal.set('ready');
        return () => {
            gl.info.autoReset = true;
        };
    }, [gl]);

    useFrame((_, rawDelta) => {
        const dt = Math.min(rawDelta, 0.05);
        rig.time += dt;
        scene.velocity *= Math.exp(-dt * 6);

        // Frame statistics: read last frame's totals, then start a new count.
        scene.stats.drawCalls = gl.info.render.calls;
        scene.stats.triangles = gl.info.render.triangles;
        gl.info.reset();
        frames.current.count += 1;
        if (rig.time - frames.current.since >= 0.5) {
            scene.stats.fps = Math.round(frames.current.count / (rig.time - frames.current.since));
            frames.current = { count: 0, since: rig.time };
        }

        // Journey position. With reduced motion the buddy never flies: it
        // swaps shape at the boundary with a quick scale dip instead.
        if (scene.reducedMotion) {
            const target = Math.round(scene.position);
            if (target !== lastStage.current) {
                lastStage.current = target;
                popAt.current = rig.time;
            }
            rig.position = target;
            rig.pop = clamp01((rig.time - popAt.current) / 0.3);
        } else {
            rig.position += (scene.position - rig.position) * damp(7, dt);
            rig.pop = 1;
        }
        updateJourney();

        rig.theme += ((darkSignal.get() ? 1 : 0) - rig.theme) * damp(4.2, dt);
        if (Math.abs(rig.theme - (darkSignal.get() ? 1 : 0)) < 0.002) rig.theme = darkSignal.get() ? 1 : 0;
        updatePalette(rig.theme);
        rig.switchBlend += ((darkSignal.get() ? 1 : 0) - rig.switchBlend) * damp(9, dt);

        // Gaze follows the pointer, and drifts back to centre when it rests.
        const active = scene.finePointer && performance.now() - scene.pointerMovedAt < 4000;
        rig.lookX += ((active ? scene.pointerX : 0) - rig.lookX) * damp(5, dt);
        rig.lookY += ((active ? scene.pointerY : 0) - rig.lookY) * damp(5, dt);

        // Dragging adds spin that decays and springs back to the resting pose.
        rig.dragVelocity += scene.dragDelta * 0.012;
        scene.dragDelta = 0;
        rig.dragVelocity += (-10 * rig.dragYaw - 3.2 * rig.dragVelocity) * dt;
        rig.dragYaw += rig.dragVelocity * dt;

        // Contact form reactions.
        const event = contactSignal.get();
        if (event && event.stamp !== seenContact.current) {
            seenContact.current = event.stamp;
            if (event.kind === 'success') rig.launchAge = 0;
            else rig.shakeAge = 0;
        }
        if (rig.launchAge >= 0) rig.launchAge += dt;
        if (rig.launchAge > 3.2) rig.launchAge = -1;
        if (rig.shakeAge >= 0) rig.shakeAge += dt;
        if (rig.shakeAge > 0.7) rig.shakeAge = -1;

        // Loader: cubes rain in, spell the name, then collapse into the buddy.
        const state = intro.current;
        if (state.finished) {
            rig.intro.active = false;
            rig.introMix += (1 - rig.introMix) * damp(3.5, dt);
            return;
        }
        if (introSignal.get() === 'done') {
            // Skipped (reduced motion, repeat visit, or the page was scrolled).
            state.finished = true;
            rig.introMix = 1;
            return;
        }
        if (scene.stages.length === 0) return;
        if (state.startedAt < 0) {
            state.startedAt = rig.time;
            introSignal.set('playing');
        }
        const elapsed = rig.time - state.startedAt;
        const spell = canSpell(word);
        rig.intro.active = true;
        if (!spell) {
            rig.intro.fromKey = 'scatter';
            rig.intro.toKey = 'buddy';
            rig.intro.t = clamp01(elapsed / DIRECT_SECONDS);
            rig.introMix = easeInOutCubic(rig.intro.t);
            if (elapsed >= DIRECT_SECONDS) state.finished = true;
        } else if (elapsed < RAIN_SECONDS + HOLD_SECONDS) {
            rig.intro.fromKey = 'scatter';
            rig.intro.toKey = `text:${word}`;
            rig.intro.t = clamp01(elapsed / RAIN_SECONDS);
            rig.introMix = 0;
        } else {
            const forming = clamp01((elapsed - RAIN_SECONDS - HOLD_SECONDS) / FORM_SECONDS);
            rig.intro.fromKey = `text:${word}`;
            rig.intro.toKey = 'buddy';
            rig.intro.t = forming;
            rig.introMix = easeInOutCubic(forming);
            if (forming >= 1) state.finished = true;
        }
        if (state.finished) {
            rig.intro.active = false;
            introSignal.set('done');
        }
    }, -1);

    return null;
}

const FIELD_OF_VIEW = 32;
const BASE_DISTANCE = 11.5;
/** Horizontal space, in world units, the buddy needs to stay fully in view. */
const SUBJECT_WIDTH = 5.2;
const HALF_FOV_TAN = Math.tan((FIELD_OF_VIEW / 2) * (Math.PI / 180));

/**
 * Moves the camera along the stage path and keeps the buddy on its side of
 * the viewport. The sideways placement uses a view offset (a shifted
 * projection window) rather than turning the camera, so the buddy is never
 * seen at a skewed angle.
 */
export function CameraRig() {
    const target = useRef(new Vector3());

    useFrame((three) => {
        const camera = three.camera as PerspectiveCamera;
        const { width, height } = three.size;
        const aspect = width / Math.max(1, height);
        // Same breakpoint as the stacked layout in globals.css.
        const stacked = width < 1024;

        const a = stageAnchor(rig.from);
        const b = stageAnchor(rig.to);
        const e = rig.ease;
        const arc = Math.sin(e * Math.PI);

        // A slow orbit while a section scrolls past, plus pointer parallax.
        const orbit = scene.reducedMotion ? 0 : (scene.local - 0.5) * 0.26 * rig.settle;
        const yaw = lerp(a.yaw, b.yaw, e) + orbit + rig.lookX * 0.045;
        const distance = Math.max(BASE_DISTANCE, SUBJECT_WIDTH / (2 * HALF_FOV_TAN * aspect)) * (1 + arc * 0.22);

        target.current.set(lerp(a.x, b.x, e), lerp(a.y, b.y, e), lerp(a.z, b.z, e));
        camera.position.set(
            target.current.x + Math.sin(yaw) * distance,
            target.current.y + 0.55 + arc * 1.4 + rig.lookY * 0.25,
            target.current.z + Math.cos(yaw) * distance,
        );
        camera.lookAt(target.current);

        const sideA = scene.stages[rig.from]?.side ?? 0;
        const sideB = scene.stages[rig.to]?.side ?? 0;
        const side = lerp(sideA, sideB, e) * rig.introMix;
        const offsetX = stacked ? 0 : -side * width * 0.225;
        const lift = lerp(scene.stages[rig.from]?.lift ?? 0, scene.stages[rig.to]?.lift ?? 0, e);
        const offsetY = height * (stacked ? 0.2 : 0.17 * lift) * rig.introMix;
        if (camera.fov !== FIELD_OF_VIEW) camera.fov = FIELD_OF_VIEW;
        camera.setViewOffset(width, height, offsetX, offsetY, width, height);
    });

    return null;
}

const LIGHT_BACKGROUND = new Color('#f3eee4');
const DARK_BACKGROUND = new Color('#0e0b09');
const KEY_LIGHT = new Color('#fff4e6');
const EMBER = new Color('#ff7a33');

/** Background, fog and lighting, all blended between the light and dark halves. */
export function Atmosphere({ shadows, shadowMapSize }: { shadows: boolean; shadowMapSize: number }) {
    const three = useThree();
    const hemisphere = useRef<HemisphereLight>(null);
    const key = useRef<DirectionalLight>(null);
    const rim = useRef<DirectionalLight>(null);
    const ember = useRef<PointLight>(null);
    const background = useRef(new Color());

    useEffect(() => {
        const { scene: world } = three;
        world.background = background.current.copy(LIGHT_BACKGROUND);
        world.fog = new Fog(LIGHT_BACKGROUND.getHex(), 16, 44);
        return () => {
            world.background = null;
            world.fog = null;
        };
    }, [three]);

    useFrame(({ scene: world, camera }) => {
        const theme = rig.theme;
        background.current.copy(LIGHT_BACKGROUND).lerp(DARK_BACKGROUND, theme);
        if (world.fog) world.fog.color.copy(background.current);

        if (hemisphere.current) hemisphere.current.intensity = lerp(1.55, 0.3, theme);
        if (key.current) {
            const light = key.current;
            light.intensity = lerp(2.3, 0.75, theme);
            light.castShadow = shadows && theme < 0.6;
            // The shadow frustum follows the buddy so one small map covers it.
            light.position.set(rig.focus.x + 4.5, rig.focus.y + 8, rig.focus.z + 5.5);
            light.target.position.copy(rig.focus);
            light.target.updateMatrixWorld();
        }
        if (rim.current) {
            rim.current.intensity = lerp(0.5, 0.7, theme);
            rim.current.color.copy(KEY_LIGHT).lerp(EMBER, theme);
            rim.current.position.set(rig.focus.x - 6, rig.focus.y + 3, rig.focus.z - 7);
            rim.current.target.position.copy(rig.focus);
            rim.current.target.updateMatrixWorld();
        }
        if (ember.current) {
            // In the dark half the cubes themselves appear to light the stage.
            // The light sits between the buddy and the camera (not inside the
            // shape) so it washes the faces we actually see and the platform.
            ember.current.position.copy(camera.position).sub(rig.focus).setLength(2.6).add(rig.focus);
            ember.current.position.y += 0.9;
            ember.current.intensity = theme * (5.5 + Math.sin(rig.time * 7) * 0.6) * (isSwitchStage(rig.from) && rig.t < 0.5 ? 0.6 : 1);
        }
    });

    return (
        <>
            <hemisphereLight ref={hemisphere} args={['#fffaf2', '#d9c7ad', 1.5]} />
            <directionalLight
                ref={key}
                color={KEY_LIGHT}
                castShadow={shadows}
                shadow-mapSize={[shadowMapSize, shadowMapSize]}
                shadow-bias={-0.0008}
                shadow-normalBias={0.03}
                shadow-camera-left={-5.5}
                shadow-camera-right={5.5}
                shadow-camera-top={5.5}
                shadow-camera-bottom={-5.5}
                shadow-camera-near={1}
                shadow-camera-far={26}
            />
            <directionalLight ref={rim} />
            <pointLight ref={ember} color={EMBER} distance={14} decay={2} intensity={0} />
        </>
    );
}
