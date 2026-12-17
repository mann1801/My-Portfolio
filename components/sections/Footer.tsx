import { FaEnvelope, FaGithub, FaLinkedin, FaPhone } from 'react-icons/fa';
import { XRayToggle } from '@/components/site/XRay';
import type { SiteProfileData } from '@/lib/data';

export default function Footer({ profile }: { profile: SiteProfileData }) {
    const year = new Date().getFullYear();
    const [first, ...others] = profile.name.toUpperCase().split(/\s+/);
    const phoneHref = `tel:${profile.phone.replace(/[^\d+]/g, '')}`;

    const socials = [
        { href: profile.githubUrl, label: 'GitHub', icon: FaGithub, external: true },
        { href: profile.linkedinUrl, label: 'LinkedIn', icon: FaLinkedin, external: true },
        { href: profile.email ? `mailto:${profile.email}` : '', label: 'Email', icon: FaEnvelope, external: false },
        { href: profile.phone ? phoneHref : '', label: 'Phone', icon: FaPhone, external: false },
    ].filter((item) => item.href);

    return (
        <footer data-section="contact" data-scene="wave" data-scene-side="center" data-scene-lift="1" className="stage stage-bottom !pb-10">
            <div className="shell" data-content>
                {/* Decorative wordmark; the name is already the page's main heading. */}
                <p className="display text-center text-[clamp(3rem,15.5vw,15rem)] leading-[0.82]" aria-hidden>
                    {first}<span className="text-accent">{others.join('')}</span>
                </p>

                <hr className="rule my-8" />

                <div className="flex flex-wrap items-center justify-between gap-6">
                    <ul className="flex gap-3">
                        {socials.map(({ href, label, icon: Icon, external }) => (
                            <li key={label}>
                                <a
                                    href={href}
                                    {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                                    aria-label={external ? `${label} (opens in a new tab)` : label}
                                    className="grid h-12 w-12 place-content-center rounded-full border border-line transition-colors hover:border-ink hover:bg-ink hover:text-bg"
                                >
                                    <Icon size={18} aria-hidden />
                                </a>
                            </li>
                        ))}
                    </ul>

                    {profile.phone && <a href={phoneHref} className="font-mono text-sm text-muted hover:text-ink">{profile.phone}</a>}

                    <XRayToggle />
                </div>

                <div className="mt-8 flex flex-wrap items-center justify-between gap-4 text-sm text-muted">
                    <p>&copy; {year} {profile.name} | All rights reserved.</p>
                    <p className="flex items-center gap-2">
                        <span aria-hidden className="h-2 w-2 bg-accent" />
                        Turning complex logic into clean, scalable code
                    </p>
                </div>
            </div>
        </footer>
    );
}
