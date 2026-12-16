'use client';

import { NAV_SECTIONS } from '@/components/site/sections';
import { activeSectionSignal, useSignal } from '@/lib/scene/store';

const STOPS = [{ id: 'top', label: 'Top' }, ...NAV_SECTIONS];

/** Journey progress as a column of cubes; sections already passed stay filled. */
export default function ProgressCubes() {
    const active = useSignal(activeSectionSignal);
    const activeIndex = Math.max(0, STOPS.findIndex((stop) => stop.id === active));

    return (
        <nav aria-label="Progress" className="fixed right-5 top-1/2 z-30 hidden -translate-y-1/2 lg:block">
            <ul className="grid gap-3">
                {STOPS.map(({ id, label }, index) => (
                    <li key={id}>
                        <a href={`#${id}`} className="group flex items-center justify-end gap-3 py-0.5" aria-current={index === activeIndex ? 'step' : undefined}>
                            <span className="eyebrow translate-x-2 opacity-0 transition-all duration-300 group-hover:translate-x-0 group-hover:opacity-100 group-focus-visible:translate-x-0 group-focus-visible:opacity-100">
                                {label}
                            </span>
                            <span
                                aria-hidden
                                className={`block h-2.5 w-2.5 border transition-all duration-500 ${
                                    index === activeIndex
                                        ? 'rotate-45 scale-125 border-accent bg-accent'
                                        : index < activeIndex
                                            ? 'border-accent bg-accent'
                                            : 'border-muted bg-transparent'
                                }`}
                            />
                        </a>
                    </li>
                ))}
            </ul>
        </nav>
    );
}
