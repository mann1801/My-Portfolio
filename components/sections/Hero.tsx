import { FaArrowDown, FaEnvelope } from 'react-icons/fa';
import Magnetic from '@/components/site/Magnetic';
import RoleRotator from '@/components/site/RoleRotator';
import SplitWords from '@/components/site/SplitWords';
import type { SiteProfileData } from '@/lib/data';

export default function Hero({ profile }: { profile: SiteProfileData }) {
    const taglineParts = profile.tagline.split('|').map((part) => part.trim()).filter(Boolean);

    return (
        <section id="top" data-section="top" data-scene="buddy" data-scene-side="right" className="stage" aria-labelledby="hero-title">
            <div className="shell">
                <div className="stage-col" data-content>
                    {profile.availabilityVisible && (
                        <p className="chip mb-7" data-reveal>
                            <span className="relative flex h-2 w-2" aria-hidden>
                                <span className="absolute inset-0 rounded-full bg-accent" style={{ animation: 'pulse-dot 1.8s ease-out infinite' }} />
                                <span className="relative h-2 w-2 rounded-full bg-accent" />
                            </span>
                            {profile.availabilityText}
                        </p>
                    )}

                    <p className="eyebrow mb-3" data-reveal style={{ '--d': 1 } as React.CSSProperties}>Hi, I&rsquo;m</p>
                    <h1 id="hero-title" aria-label={profile.name} className="display text-[clamp(3.4rem,10.5vw,10rem)]">
                        <SplitWords text={profile.name} />
                    </h1>

                    {profile.heroRoles.length > 0 && (
                        <p className="mt-3 font-display text-[clamp(1.5rem,3.2vw,2.8rem)] italic leading-tight text-accent-text" data-reveal style={{ '--d': 3 } as React.CSSProperties}>
                            <RoleRotator roles={profile.heroRoles} />
                        </p>
                    )}

                    <ul className="mt-7 flex flex-wrap items-center gap-x-3 gap-y-2 text-base text-muted lg:text-lg" data-reveal style={{ '--d': 4 } as React.CSSProperties}>
                        {taglineParts.map((part, index) => (
                            <li key={part} className="flex items-center gap-3">
                                {index > 0 && <span aria-hidden className="h-1.5 w-1.5 bg-accent" />}
                                {part}
                            </li>
                        ))}
                    </ul>

                    <div className="mt-10 flex flex-wrap gap-4" data-reveal style={{ '--d': 5 } as React.CSSProperties}>
                        <Magnetic>
                            <a href={profile.cvUrl} download className="btn btn-primary">
                                View my CV <FaArrowDown aria-hidden />
                            </a>
                        </Magnetic>
                        <Magnetic>
                            <a href="#contact" className="btn btn-ghost">
                                <FaEnvelope aria-hidden /> Contact Me
                            </a>
                        </Magnetic>
                    </div>
                </div>
            </div>

            <div className="pointer-events-none absolute bottom-7 left-1/2 hidden -translate-x-1/2 flex-col items-center gap-2 lg:flex" aria-hidden>
                <span className="eyebrow">Scroll</span>
                <span className="relative block h-12 w-px overflow-hidden bg-line">
                    <span className="absolute inset-0 bg-accent" style={{ animation: 'scroll-cue 1.8s ease-in-out infinite' }} />
                </span>
            </div>
        </section>
    );
}
