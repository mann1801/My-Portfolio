import SkillsPanel from '@/components/sections/SkillsPanel';
import SectionHeading from '@/components/site/SectionHeading';
import type { EducationData, SkillData } from '@/lib/data';

const RING_RADIUS = 34;
const RING_LENGTH = 2 * Math.PI * RING_RADIUS;

function formatGpa(value: number): string {
    return Number.isInteger(value) ? String(value) : value.toFixed(2).replace(/0$/, '');
}

function GpaRing({ gpa, maxGpa }: { gpa: number; maxGpa: number }) {
    const share = maxGpa > 0 ? Math.min(1, Math.max(0, gpa / maxGpa)) : 0;
    return (
        <div className="relative h-24 w-24 shrink-0" role="img" aria-label={`GPA ${formatGpa(gpa)} out of ${formatGpa(maxGpa)}`}>
            <svg viewBox="0 0 80 80" className="h-full w-full -rotate-90" aria-hidden>
                <circle cx="40" cy="40" r={RING_RADIUS} fill="none" stroke="var(--line)" strokeWidth="4" />
                <circle
                    cx="40" cy="40" r={RING_RADIUS} fill="none" stroke="var(--accent)" strokeWidth="4"
                    strokeDasharray={`${RING_LENGTH * share} ${RING_LENGTH}`}
                />
            </svg>
            <div className="absolute inset-0 grid place-content-center text-center leading-none" aria-hidden>
                <span className="font-display text-2xl">{formatGpa(gpa)}</span>
                <span className="eyebrow mt-1 !text-[0.6rem]">GPA / {formatGpa(maxGpa)}</span>
            </div>
        </div>
    );
}

interface Props {
    education: EducationData[];
    skills: SkillData[];
}

export default function EducationSkills({ education, skills }: Props) {
    return (
        <section id="education-skills" data-section="education-skills" data-scene="cap" data-scene-side="left" className="stage" aria-labelledby="education-title">
            <div className="shell">
                <div className="stage-col panel panel-desktop-bare" data-content>
                    <SectionHeading index="03" label="Education & Skills" title="Education & Skills" id="education-title" />

                    {education.length > 0 && (
                        <ul className="mb-10 grid gap-4">
                            {education.map((entry, index) => (
                                <li key={entry.id} className="card flex items-center gap-6 p-6" data-reveal style={{ '--d': index } as React.CSSProperties}>
                                    <GpaRing gpa={entry.gpa} maxGpa={entry.maxGpa} />
                                    <div>
                                        <h3 className="font-display text-2xl leading-tight lg:text-3xl">{entry.degree}</h3>
                                        <p className="mt-1 text-lg text-accent-text">{entry.institution}</p>
                                        <p className="mt-2 font-mono text-xs uppercase tracking-wider text-muted">{entry.period}</p>
                                        <p className="mt-2 text-muted">{entry.status}</p>
                                    </div>
                                </li>
                            ))}
                        </ul>
                    )}

                    {skills.length > 0 && (
                        <div data-reveal style={{ '--d': 1 } as React.CSSProperties}>
                            <h3 className="mb-5 font-display text-3xl">Skills</h3>
                            <SkillsPanel skills={skills} />
                        </div>
                    )}
                </div>
            </div>
        </section>
    );
}
