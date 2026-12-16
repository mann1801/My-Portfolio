'use client';

import { useEffect, useRef } from 'react';
import { scene } from '@/lib/scene/store';

const INTERACTIVE = 'a, button, [role="button"], input, textarea, select, label';

/**
 * A small cube that trails the pointer and opens into a frame over anything
 * clickable. Mouse users only: it is skipped for touch input and when reduced
 * motion is requested, and the native cursor stays for text fields.
 */
export default function CubeCursor() {
    const ref = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const element = ref.current;
        if (!element) return;
        if (!window.matchMedia('(pointer: fine)').matches || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

        const root = document.documentElement;
        root.classList.add('cube-cursor');
        let x = -100, y = -100, targetX = -100, targetY = -100;
        let scale = 1, targetScale = 1, turn = 0;
        let frame = 0;
        let visible = false;

        const onMove = (event: PointerEvent) => {
            if (event.pointerType === 'touch') return;
            targetX = event.clientX;
            targetY = event.clientY;
            if (!visible) {
                x = targetX;
                y = targetY;
                visible = true;
                element.style.opacity = '1';
            }
            const target = event.target instanceof Element ? event.target : null;
            const interactive = Boolean(target?.closest(INTERACTIVE));
            const overBuddy = !interactive && !scene.pointerOverContent &&
                Math.hypot(event.clientX - scene.buddyScreenX, event.clientY - scene.buddyScreenY) < scene.buddyScreenRadius;
            targetScale = interactive ? 2.6 : overBuddy ? 1.9 : 1;
            element.dataset.state = interactive ? 'link' : overBuddy ? 'buddy' : 'idle';
        };
        const onLeave = () => {
            visible = false;
            element.style.opacity = '0';
        };

        const tick = () => {
            x += (targetX - x) * 0.22;
            y += (targetY - y) * 0.22;
            scale += (targetScale - scale) * 0.18;
            turn += (targetX - x) * 0.4;
            turn *= 0.9;
            element.style.transform = `translate3d(${x}px, ${y}px, 0) translate(-50%, -50%) rotate(${45 + turn}deg) scale(${scale})`;
            frame = requestAnimationFrame(tick);
        };
        frame = requestAnimationFrame(tick);

        window.addEventListener('pointermove', onMove, { passive: true });
        document.addEventListener('pointerleave', onLeave);
        return () => {
            cancelAnimationFrame(frame);
            window.removeEventListener('pointermove', onMove);
            document.removeEventListener('pointerleave', onLeave);
            root.classList.remove('cube-cursor');
        };
    }, []);

    return (
        <div
            ref={ref}
            aria-hidden
            className="pointer-events-none fixed left-0 top-0 z-50 h-3 w-3 border border-accent bg-accent opacity-0 transition-[background-color,opacity] duration-300 data-[state=buddy]:bg-transparent data-[state=link]:bg-transparent"
        />
    );
}
