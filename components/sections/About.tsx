import RichText from '@/components/site/RichText';
import SectionHeading from '@/components/site/SectionHeading';
import type { SiteProfileData } from '@/lib/data';

export default function About({ profile }: { profile: SiteProfileData }) {
    const [lead, ...rest] = profile.aboutParagraphs;

    return (
        <section id="about" data-section="about" data-scene="bubble" data-scene-side="left" className="stage" aria-labelledby="about-title">
            <div className="shell">
                <div className="stage-col panel panel-desktop-bare" data-content>
                    <SectionHeading index="01" label="About" title="About Me" id="about-title" />

                    {lead && (
                        <div className="font-display text-[clamp(1.3rem,2.1vw,1.85rem)] leading-snug text-ink/90" data-reveal>
                            <RichText text={lead} />
                        </div>
                    )}
                    {rest.length > 0 && (
                        <div className="mt-7 grid gap-5 text-lg leading-relaxed text-muted" data-reveal style={{ '--d': 1 } as React.CSSProperties}>
                            {rest.map((paragraph) => <RichText key={paragraph} text={paragraph} />)}
                        </div>
                    )}

                    {profile.focusAreas.length > 0 && (
                        <div className="mt-10" data-reveal style={{ '--d': 2 } as React.CSSProperties}>
                            <h3 className="eyebrow mb-4">Core Focus Areas</h3>
                            <ul className="flex flex-wrap gap-2">
                                {profile.focusAreas.map((area) => <li key={area} className="chip">{area}</li>)}
                            </ul>
                        </div>
                    )}
                </div>
            </div>
        </section>
    );
}
