'use client';

import { useEffect, useState } from 'react';
import { NAV_SECTIONS } from '@/components/site/sections';
import { activeSectionSignal, useSignal } from '@/lib/scene/store';

export default function Nav({ wordmark }: { wordmark: string }) {
    const active = useSignal(activeSectionSignal);
    const [open, setOpen] = useState(false);

    // Close the mobile menu with Escape, and stop the page scrolling behind it.
    useEffect(() => {
        if (!open) return;
        const onKey = (event: KeyboardEvent) => {
            if (event.key === 'Escape') setOpen(false);
        };
        document.body.style.overflow = 'hidden';
        window.addEventListener('keydown', onKey);
        return () => {
            document.body.style.overflow = '';
            window.removeEventListener('keydown', onKey);
        };
    }, [open]);

    return (
        <header className="fixed inset-x-0 top-0 z-30">
            {/* Content scrolling under the bar fades into the page colour instead of colliding with it. */}
            <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-bg from-35% to-transparent" />
            <div className="shell relative flex h-20 items-center justify-between">
                <a href="#top" className="flex items-center gap-2 font-display text-2xl tracking-tight" aria-label="Back to top">
                    <span aria-hidden className="h-3 w-3 bg-accent" />
                    <span>{wordmark}<span className="text-accent">.</span></span>
                </a>

                <nav aria-label="Sections" className="hidden lg:block">
                    <ul className="flex items-center gap-1 rounded-full border border-line bg-[color-mix(in_srgb,var(--bg)_70%,transparent)] p-1 backdrop-blur-md">
                        {NAV_SECTIONS.map(({ id, label }) => (
                            <li key={id}>
                                <a
                                    href={`#${id}`}
                                    aria-current={active === id ? 'true' : undefined}
                                    className={`block rounded-full px-4 py-2 text-sm transition-colors ${
                                        active === id ? 'bg-ink text-bg' : 'text-muted hover:text-ink'
                                    }`}
                                >
                                    {label}
                                </a>
                            </li>
                        ))}
                    </ul>
                </nav>

                <button
                    type="button"
                    className="flex h-11 w-11 flex-col items-center justify-center gap-1.5 rounded-full border border-line bg-[color-mix(in_srgb,var(--bg)_70%,transparent)] backdrop-blur-md lg:hidden"
                    aria-expanded={open}
                    aria-controls="mobile-menu"
                    aria-label={open ? 'Close menu' : 'Open menu'}
                    onClick={() => setOpen((value) => !value)}
                >
                    <span className={`h-px w-5 bg-ink transition-transform ${open ? 'translate-y-[3.5px] rotate-45' : ''}`} />
                    <span className={`h-px w-5 bg-ink transition-transform ${open ? '-translate-y-[3.5px] -rotate-45' : ''}`} />
                </button>
            </div>

            <nav
                id="mobile-menu"
                aria-label="Sections"
                hidden={!open}
                className="fixed inset-0 -z-10 flex-col justify-center bg-bg px-8 lg:hidden [&:not([hidden])]:flex"
            >
                <ul className="grid gap-2">
                    {NAV_SECTIONS.map(({ id, label }, index) => (
                        <li key={id}>
                            <a href={`#${id}`} onClick={() => setOpen(false)} className="display flex items-baseline gap-4 py-2 text-5xl">
                                <span className="font-mono text-xs tracking-widest text-accent-text">0{index + 1}</span>
                                {label}
                            </a>
                        </li>
                    ))}
                </ul>
            </nav>
        </header>
    );
}
