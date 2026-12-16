import ContactForm from '@/components/sections/ContactForm';
import SectionHeading from '@/components/site/SectionHeading';
import type { SiteProfileData } from '@/lib/data';

interface Props {
    profile: SiteProfileData;
    side: 'left' | 'right';
}

export default function Contact({ profile, side }: Props) {
    const phoneHref = `tel:${profile.phone.replace(/[^\d+]/g, '')}`;

    return (
        <section id="contact" data-section="contact" data-scene="plane" data-scene-side={side} className="stage" aria-labelledby="contact-title">
            <div className="shell">
                <div className="stage-col panel panel-desktop-bare" data-content>
                    <SectionHeading index="06" label="Contact" title="Let's Connect" id="contact-title" />

                    {profile.contactIntro && <p className="mb-8 max-w-xl text-lg leading-relaxed text-muted" data-reveal>{profile.contactIntro}</p>}

                    <div data-reveal style={{ '--d': 1 } as React.CSSProperties}>
                        <ContactForm />
                    </div>

                    <dl className="mt-10 grid gap-x-10 gap-y-4 sm:grid-cols-3" data-reveal style={{ '--d': 2 } as React.CSSProperties}>
                        {profile.email && (
                            <div>
                                <dt className="eyebrow mb-1">Email</dt>
                                <dd><a className="link break-all" href={`mailto:${profile.email}`}>{profile.email}</a></dd>
                            </div>
                        )}
                        {profile.phone && (
                            <div>
                                <dt className="eyebrow mb-1">Phone</dt>
                                <dd><a className="link" href={phoneHref}>{profile.phone}</a></dd>
                            </div>
                        )}
                        {profile.location && (
                            <div>
                                <dt className="eyebrow mb-1">Based in</dt>
                                <dd>{profile.location}</dd>
                            </div>
                        )}
                    </dl>
                </div>
            </div>
        </section>
    );
}
