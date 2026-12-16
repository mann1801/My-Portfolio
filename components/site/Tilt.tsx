'use client';

import { useRef } from 'react';
import { scene } from '@/lib/scene/store';

/** Tilts its content in 3D towards the pointer, like a card held in the hand. */
export default function Tilt({ children, className = '' }: { children: React.ReactNode; className?: string }) {
    const ref = useRef<HTMLDivElement>(null);

    const onMove = (event: React.PointerEvent<HTMLDivElement>) => {
        const element = ref.current;
        if (!element || event.pointerType === 'touch' || scene.reducedMotion) return;
        const rect = element.getBoundingClientRect();
        const x = (event.clientX - rect.left) / rect.width - 0.5;
        const y = (event.clientY - rect.top) / rect.height - 0.5;
        element.style.transform = `perspective(900px) rotateX(${(-y * 7).toFixed(2)}deg) rotateY(${(x * 9).toFixed(2)}deg) translateZ(6px)`;
    };
    const reset = () => {
        if (ref.current) ref.current.style.transform = '';
    };

    return (
        <div
            ref={ref}
            onPointerMove={onMove}
            onPointerLeave={reset}
            className={`transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] will-change-transform ${className}`}
        >
            {children}
        </div>
    );
}
