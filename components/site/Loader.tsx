'use client';

import { useEffect, useState } from 'react';
import { introSignal, useSignal } from '@/lib/scene/store';

const LINE_MS = 560;

/**
 * Narrates the build while the cubes assemble. It is only displayed while
 * <html> carries data-intro (see globals.css), so it never covers content if
 * the scene is unavailable.
 */
export default function Loader({ firstName }: { firstName: string }) {
    const phase = useSignal(introSignal);
    const [line, setLine] = useState(0);
    const lines = [
        'Counting cubes',
        'Stacking them carefully',
        `Spelling ${firstName}`,
        'Waking the buddy',
    ];

    useEffect(() => {
        if (phase === 'done') return;
        const timer = window.setInterval(() => setLine((value) => Math.min(value + 1, 3)), LINE_MS);
        return () => window.clearInterval(timer);
    }, [phase]);

    if (phase === 'done') return null;
    return (
        <div className="loader" role="status" aria-live="polite">
            <div className="grid justify-items-center gap-3">
                <p className="eyebrow">{lines[line]}…</p>
                <span className="block h-px w-40 overflow-hidden bg-line">
                    <span className="block h-full origin-left bg-accent" style={{ animation: 'loader-bar 2.8s linear both' }} />
                </span>
            </div>
        </div>
    );
}
