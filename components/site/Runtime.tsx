'use client';

import { useEffect } from 'react';
import Lenis from 'lenis';
import {
    activeSectionSignal, darkSignal, introSignal, scene, sceneStatusSignal, stageLayoutSignal, stagePosition,
    type Side, type StageInfo,
} from '@/lib/scene/store';

const INTRO_SEEN_KEY = 'intro-seen';
const INTRO_TIMEOUT_MS = 6500;
const INTERACTIVE = 'a, button, input, textarea, select, label, [data-content]';

function sideOf(value: string | undefined): Side {
    if (value === 'left') return -1;
    if (value === 'right') return 1;
    return 0;
}

/**
 * Connects the page to the scene: measures the stage elements, turns scroll
 * into a journey position, flips the theme at the light switch, tracks the
 * pointer and runs smooth scrolling. Renders nothing.
 */
export default function Runtime() {
    useEffect(() => {
        const root = document.documentElement;
        const reducedQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
        scene.reducedMotion = reducedQuery.matches;
        scene.finePointer = window.matchMedia('(pointer: fine)').matches;

        /* ---- stages and scroll ---------------------------------------- */

        let flipAt: number | null = null;
        let lastY = window.scrollY;
        let lastTime = performance.now();

        const update = () => {
            const y = window.scrollY;
            const now = performance.now();
            const viewport = window.innerHeight;
            const elapsed = Math.max(1, now - lastTime) / 1000;
            const speed = (y - lastY) / viewport / elapsed;
            scene.velocity += (speed - scene.velocity) * 0.35;
            lastY = y;
            lastTime = now;

            const { position, local } = stagePosition(scene.stages, y, viewport);
            scene.position = position;
            scene.local = local;
            scene.scrollY = y;
            activeSectionSignal.set(scene.stages[Math.round(position)]?.sectionId ?? '');

            const dark = flipAt !== null && y + viewport * 0.5 >= flipAt;
            darkSignal.set(dark);
            root.dataset.theme = dark ? 'dark' : 'light';
        };

        const measure = () => {
            const scrollY = window.scrollY;
            scene.viewportWidth = window.innerWidth;
            scene.viewportHeight = window.innerHeight;
            const stages: StageInfo[] = [];
            document.querySelectorAll<HTMLElement>('[data-scene]').forEach((element) => {
                const rect = element.getBoundingClientRect();
                stages.push({
                    shape: element.dataset.scene ?? 'buddy',
                    side: sideOf(element.dataset.sceneSide),
                    lift: Number(element.dataset.sceneLift ?? 0) || 0,
                    top: rect.top + scrollY,
                    bottom: rect.bottom + scrollY,
                    sectionId: element.closest<HTMLElement>('[data-section]')?.dataset.section ?? '',
                });
            });
            scene.stages = stages;
            stageLayoutSignal.set(stages.map((stage) => stage.shape).join('|'));

            const flip = document.querySelector<HTMLElement>('[data-theme-flip]');
            if (flip) {
                const rect = flip.getBoundingClientRect();
                flipAt = rect.top + scrollY + rect.height / 2;
            } else {
                flipAt = null;
            }
            update();
        };

        // Content height changes when fonts load or the viewport resizes.
        const resizeObserver = new ResizeObserver(measure);
        resizeObserver.observe(document.body);
        window.addEventListener('resize', measure);
        window.addEventListener('scroll', update, { passive: true });
        measure();

        /* ---- smooth scrolling ------------------------------------------ */

        let lenis: Lenis | null = null;
        const startLenis = () => {
            if (lenis || scene.reducedMotion) return;
            lenis = new Lenis({ autoRaf: true, anchors: true, lerp: 0.11 });
        };
        const stopLenis = () => {
            lenis?.destroy();
            lenis = null;
        };
        const onMotionPreference = () => {
            scene.reducedMotion = reducedQuery.matches;
            if (scene.reducedMotion) stopLenis();
            else startLenis();
        };
        reducedQuery.addEventListener('change', onMotionPreference);
        startLenis();

        /* ---- loader ----------------------------------------------------- */

        const applyIntro = () => {
            const phase = introSignal.get();
            if (phase === 'done') {
                delete root.dataset.intro;
                lenis?.start();
                try {
                    sessionStorage.setItem(INTRO_SEEN_KEY, '1');
                } catch {
                    // Storage can be blocked (private mode); the loader simply plays again next time.
                }
            } else {
                root.dataset.intro = phase;
                lenis?.stop();
            }
        };
        // The inline script in <head> decides whether the loader plays; honour its decision.
        if (root.dataset.intro === undefined || scene.reducedMotion) introSignal.set('done');
        const unsubscribeIntro = introSignal.subscribe(applyIntro);
        applyIntro();
        const introTimeout = window.setTimeout(() => introSignal.set('done'), INTRO_TIMEOUT_MS);

        /* ---- scene status, for styles that depend on it ----------------- */

        const applySceneStatus = () => {
            root.dataset.sceneStatus = sceneStatusSignal.get();
        };
        const unsubscribeStatus = sceneStatusSignal.subscribe(applySceneStatus);
        applySceneStatus();

        /* ---- reveal on scroll ------------------------------------------- */

        const revealObserver = new IntersectionObserver((entries) => {
            for (const entry of entries) {
                if (!entry.isIntersecting) continue;
                entry.target.classList.add('is-in');
                revealObserver.unobserve(entry.target);
            }
        }, { rootMargin: '0px 0px -12% 0px', threshold: 0.05 });
        document.querySelectorAll('[data-reveal]').forEach((element) => revealObserver.observe(element));

        /* ---- pointer ---------------------------------------------------- */

        const drag = { active: false, lastX: 0, travelled: 0 };

        const onPointerMove = (event: PointerEvent) => {
            if (event.pointerType !== 'touch') {
                scene.pointerX = (event.clientX / window.innerWidth) * 2 - 1;
                scene.pointerY = -((event.clientY / window.innerHeight) * 2 - 1);
                scene.pointerMovedAt = performance.now();
                const target = event.target instanceof Element ? event.target : null;
                scene.pointerOverContent = Boolean(target?.closest('[data-content], header, footer'));
            }
            if (drag.active) {
                const dx = event.clientX - drag.lastX;
                drag.lastX = event.clientX;
                drag.travelled += Math.abs(dx);
                if (event.pointerType !== 'touch') scene.dragDelta += dx;
            }
        };

        const onPointerDown = (event: PointerEvent) => {
            if (introSignal.get() !== 'done') return;
            const target = event.target instanceof Element ? event.target : null;
            if (target?.closest(INTERACTIVE)) return;
            const distance = Math.hypot(event.clientX - scene.buddyScreenX, event.clientY - scene.buddyScreenY);
            if (distance > scene.buddyScreenRadius) return;
            drag.active = true;
            drag.lastX = event.clientX;
            drag.travelled = 0;
            root.classList.add('is-dragging');
        };

        const onPointerUp = () => {
            if (!drag.active) return;
            drag.active = false;
            root.classList.remove('is-dragging');
            // A press without movement is a poke: the buddy bursts apart.
            if (drag.travelled < 6) scene.burstRequested = true;
        };

        window.addEventListener('pointermove', onPointerMove, { passive: true });
        window.addEventListener('pointerdown', onPointerDown);
        window.addEventListener('pointerup', onPointerUp);
        window.addEventListener('pointercancel', onPointerUp);

        return () => {
            resizeObserver.disconnect();
            revealObserver.disconnect();
            window.removeEventListener('resize', measure);
            window.removeEventListener('scroll', update);
            window.removeEventListener('pointermove', onPointerMove);
            window.removeEventListener('pointerdown', onPointerDown);
            window.removeEventListener('pointerup', onPointerUp);
            window.removeEventListener('pointercancel', onPointerUp);
            reducedQuery.removeEventListener('change', onMotionPreference);
            window.clearTimeout(introTimeout);
            unsubscribeIntro();
            unsubscribeStatus();
            stopLenis();
        };
    }, []);

    return null;
}
