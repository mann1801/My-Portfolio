'use client';

import { useEffect, useState } from 'react';
import { scene, sceneStatusSignal, useSignal, xraySignal } from '@/lib/scene/store';

/** Footer switch for x-ray mode. Hidden when there is no 3D scene to inspect. */
export function XRayToggle() {
    const on = useSignal(xraySignal);
    const status = useSignal(sceneStatusSignal);
    if (status !== 'ready') return null;
    return (
        <button type="button" role="switch" aria-checked={on} onClick={() => xraySignal.set(!on)} className="chip transition-colors hover:border-accent">
            <span aria-hidden className={`h-2 w-2 ${on ? 'bg-accent' : 'border border-muted'}`} />
            How I&rsquo;m built: x-ray {on ? 'on' : 'off'}
        </button>
    );
}

/** Live readout of what the scene is drawing, shown while x-ray mode is on. */
export function XRayHud() {
    const on = useSignal(xraySignal);
    const [stats, setStats] = useState({ ...scene.stats });

    useEffect(() => {
        if (!on) return;
        const timer = window.setInterval(() => setStats({ ...scene.stats }), 250);
        return () => window.clearInterval(timer);
    }, [on]);

    if (!on) return null;
    const rows: [string, string][] = [
        ['shape', stats.shape || 'buddy'],
        ['cubes', String(stats.cubes)],
        ['draw calls', String(stats.drawCalls)],
        ['triangles', stats.triangles.toLocaleString('en-US')],
        ['frames / s', String(stats.fps)],
    ];
    return (
        <aside aria-label="Scene statistics" className="card fixed left-5 top-24 z-40 p-4 font-mono text-xs">
            <p className="mb-2 text-accent-text">x-ray</p>
            <dl className="grid grid-cols-[auto_auto] gap-x-5 gap-y-1">
                {rows.map(([label, value]) => (
                    <div key={label} className="contents">
                        <dt className="text-muted">{label}</dt>
                        <dd className="text-right tabular-nums">{value}</dd>
                    </div>
                ))}
            </dl>
            <p className="mt-3 max-w-[13rem] text-muted">Every shape on this page is the same cubes, rearranged.</p>
        </aside>
    );
}
