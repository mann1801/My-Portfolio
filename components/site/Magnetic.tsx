'use client';

import { useRef } from 'react';
import { scene } from '@/lib/scene/store';

/** Pulls its child a little towards the pointer while hovered. */
export default function Magnetic({ children, strength = 0.28 }: { children: React.ReactNode; strength?: number }) {
    const ref = useRef<HTMLSpanElement>(null);

    const onMove = (event: React.PointerEvent<HTMLSpanElement>) => {
        const element = ref.current;
        if (!element || event.pointerType === 'touch' || scene.reducedMotion) return;
        const rect = element.getBoundingClientRect();
        const dx = event.clientX - (rect.left + rect.width / 2);
        const dy = event.clientY - (rect.top + rect.height / 2);
        element.style.transform = `translate(${dx * strength}px, ${dy * strength}px)`;
    };
    const reset = () => {
        if (ref.current) ref.current.style.transform = '';
    };

    return (
        <span
            ref={ref}
            onPointerMove={onMove}
            onPointerLeave={reset}
            className="inline-block transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] will-change-transform"
        >
            {children}
        </span>
    );
}
