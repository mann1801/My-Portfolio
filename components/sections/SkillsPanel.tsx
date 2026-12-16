'use client';

import { useEffect, useRef } from 'react';
import { groupBy } from '@/lib/content';
import type { SkillData } from '@/lib/data';
import { hoveredSkillSignal, sceneStatusSignal, useSignal } from '@/lib/scene/store';

/**
 * The skills as a readable, keyboard-reachable list. It is the same data the
 * 3D skyline draws, and the two are linked: hovering or focusing a skill here
 * lights up its tower, and pointing at a tower highlights the skill here.
 */
export default function SkillsPanel({ skills }: { skills: SkillData[] }) {
    const hovered = useSignal(hoveredSkillSignal);
    const status = useSignal(sceneStatusSignal);
    const tooltip = useRef<HTMLDivElement>(null);
    const groups = groupBy(skills, (skill) => skill.category);
    const hoveredSkill = skills.find((skill) => skill.name === hovered);

    // The tooltip follows the pointer while it is over the skyline.
    useEffect(() => {
        const onMove = (event: PointerEvent) => {
            if (!tooltip.current) return;
            tooltip.current.style.transform = `translate3d(${event.clientX + 18}px, ${event.clientY + 18}px, 0)`;
            // Only shown over open scene; over the list the highlighted chip says the same thing.
            const target = event.target instanceof Element ? event.target : null;
            tooltip.current.dataset.overContent = String(Boolean(target?.closest('[data-content], header, footer')));
        };
        window.addEventListener('pointermove', onMove, { passive: true });
        return () => window.removeEventListener('pointermove', onMove);
    }, []);

    return (
        <div>
            {status === 'ready' && (
                <p className="mb-6 hidden text-sm text-muted lg:block">
                    Each skill is a tower in the skyline: the taller the tower, the stronger the skill. Hover either one.
                </p>
            )}

            <div className="grid gap-6">
                {groups.map(({ key: category, items }) => (
                    <div key={category}>
                        <h4 className="eyebrow mb-3">{category}</h4>
                        <ul className="flex flex-wrap gap-2">
                            {items.map((skill) => (
                                <li
                                    key={skill.id}
                                    tabIndex={0}
                                    onPointerEnter={() => hoveredSkillSignal.set(skill.name)}
                                    onPointerLeave={() => hoveredSkillSignal.set(null)}
                                    onFocus={() => hoveredSkillSignal.set(skill.name)}
                                    onBlur={() => hoveredSkillSignal.set(null)}
                                    className={`chip transition-colors duration-200 ${hovered === skill.name ? 'border-accent bg-ink text-bg' : ''}`}
                                >
                                    {skill.name}
                                    <span className="meter" style={{ '--level': skill.proficiency / 100 } as React.CSSProperties} aria-hidden />
                                    <span className="sr-only">, {skill.proficiency} percent</span>
                                </li>
                            ))}
                        </ul>
                    </div>
                ))}
            </div>

            <div
                ref={tooltip}
                aria-hidden
                className={`card pointer-events-none fixed left-0 top-0 z-40 px-3 py-2 font-mono text-xs transition-opacity duration-150 data-[over-content=true]:opacity-0 ${
                    hoveredSkill ? 'opacity-100' : 'opacity-0'
                }`}
            >
                {hoveredSkill && (
                    <>
                        <span className="text-ink">{hoveredSkill.name}</span>
                        <span className="ml-3 text-accent-text">{hoveredSkill.proficiency}%</span>
                        <span className="mt-1 block text-muted">{hoveredSkill.category}</span>
                    </>
                )}
            </div>
        </div>
    );
}
