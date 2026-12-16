import RichText from '@/components/site/RichText';
import SectionHeading from '@/components/site/SectionHeading';
import type { ExperienceData } from '@/lib/data';

export default function Experience({ experience }: { experience: ExperienceData[] }) {
    if (experience.length === 0) return null;

    return (
        <section id="experience" data-section="experience" data-scene="laptop" data-scene-side="right" className="stage" aria-labelledby="experience-title">
            <div className="shell">
                <div className="stage-col panel panel-desktop-bare" data-content>
                    <SectionHeading index="02" label="Experience" title="Work & Experience" id="experience-title" />

                    <ol className="grid gap-5">
                        {experience.map((job, index) => (
                            <li key={job.id} className="card p-6 lg:p-8" data-reveal style={{ '--d': index } as React.CSSProperties}>
                                <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-2">
                                    <div>
                                        <h3 className="font-display text-3xl leading-tight">{job.role}</h3>
                                        <p className="mt-1 text-lg text-accent-text">{job.company}</p>
                                    </div>
                                    <p className="chip">{job.duration}</p>
                                </div>
                                <hr className="rule my-5" />
                                <RichText text={job.description} linesAsPoints className="leading-relaxed text-muted" />
                            </li>
                        ))}
                    </ol>
                </div>
            </div>
        </section>
    );
}
