'use client';

import { useMemo } from 'react';
import { buildShape, SLOT } from '@/lib/scene/shapes';
import { sceneStatusSignal, useSignal } from '@/lib/scene/store';

const SLOT_COLOURS: Record<number, string> = {
    [SLOT.BODY]: 'var(--accent)',
    [SLOT.DARK]: 'var(--ink)',
    [SLOT.LIGHT]: '#f2d6ae',
    [SLOT.DEEP]: 'var(--accent-text)',
    [SLOT.HOT]: '#f0a03c',
    [SLOT.PAPER]: 'var(--surface)',
};

/**
 * The buddy as flat pixels, for devices without WebGL. It is drawn from the
 * same voxel shape as the 3D version (front view), so the two always match.
 */
export default function BuddyFallback() {
    const status = useSignal(sceneStatusSignal);
    const pixels = useMemo(() => {
        if (status !== 'unavailable') return null;
        const shape = buildShape('buddy', 380);
        const size = shape.resolution;
        const front = new Map<number, { z: number; slot: number }>();
        for (let i = 0; i < shape.visible.length; i++) {
            if (!shape.visible[i]) continue;
            const col = Math.min(size - 1, Math.floor((shape.positions[i * 3] + 1) / shape.cube));
            const row = Math.min(size - 1, Math.floor((1 - shape.positions[i * 3 + 1]) / shape.cube));
            const z = shape.positions[i * 3 + 2];
            const key = row * size + col;
            const current = front.get(key);
            if (!current || z > current.z) front.set(key, { z, slot: shape.colors[i] });
        }
        return { size, front };
    }, [status]);

    if (!pixels) return null;
    return (
        <div
            aria-hidden
            className="pointer-events-none absolute right-[8vw] top-[50svh] z-0 hidden aspect-square w-[min(34vw,26rem)] -translate-y-1/2 lg:grid"
            style={{ gridTemplateColumns: `repeat(${pixels.size}, 1fr)`, gap: '2px' }}
        >
            {Array.from({ length: pixels.size * pixels.size }, (_, key) => {
                const pixel = pixels.front.get(key);
                return <span key={key} style={{ background: pixel ? SLOT_COLOURS[pixel.slot] : 'transparent' }} />;
            })}
        </div>
    );
}
