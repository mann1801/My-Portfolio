import SectionHeading from '@/components/site/SectionHeading';
import type { CertificationData, HackathonData } from '@/lib/data';

interface Props {
    certifications: CertificationData[];
    hackathons: HackathonData[];
    /** Which side the buddy takes; alternates with the last project above. */
    side: 'left' | 'right';
}

export default function Achievements({ certifications, hackathons, side }: Props) {
    if (certifications.length === 0 && hackathons.length === 0) return null;

    return (
        <section id="achievements" data-section="achievements" data-scene="trophy" data-scene-side={side} className="stage" aria-labelledby="achievements-title">
            <div className="shell">
                <div className="stage-col panel panel-desktop-bare" data-content>
                    <SectionHeading index="05" label="Achievements" title="Certifications & Achievements" id="achievements-title" />

                    {hackathons.length > 0 && (
                        <div className="mb-10">
                            <h3 className="mb-2 font-display text-3xl" data-reveal>Hackathons & Competitions</h3>
                            <ul>
                                {hackathons.map((entry, index) => (
                                    <li key={entry.id} className="grid grid-cols-[3.5rem_1fr] gap-x-4 border-b border-line py-4" data-reveal style={{ '--d': index } as React.CSSProperties}>
                                        <span className="pt-1 font-mono text-sm text-accent-text">{entry.year}</span>
                                        <div>
                                            <p className="font-display text-xl leading-tight">{entry.name}</p>
                                            <p className="mt-1 text-muted">{entry.description}<span className="mx-2 text-line" aria-hidden>/</span><span className="text-ink/80">{entry.role}</span></p>
                                        </div>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    )}

                    {certifications.length > 0 && (
                        <div>
                            <h3 className="mb-2 font-display text-3xl" data-reveal>Certifications</h3>
                            <ul>
                                {certifications.map((entry, index) => (
                                    <li key={entry.id} className="grid grid-cols-[3.5rem_1fr_auto] items-baseline gap-x-4 border-b border-line py-3.5" data-reveal style={{ '--d': index } as React.CSSProperties}>
                                        <span className="font-mono text-sm text-accent-text">{entry.year}</span>
                                        <span className="text-lg leading-snug">{entry.name}</span>
                                        <span className="chip">{entry.issuer}</span>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    )}
                </div>
            </div>
        </section>
    );
}
