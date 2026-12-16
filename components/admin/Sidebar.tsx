'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
    FaBriefcase, FaCertificate, FaChalkboardTeacher, FaGraduationCap, FaHome,
    FaIdBadge, FaProjectDiagram, FaSignOutAlt, FaTrophy,
} from 'react-icons/fa';

const links = [
    { name: 'Dashboard', href: '/admin', icon: FaHome },
    { name: 'Profile', href: '/admin/profile', icon: FaIdBadge },
    { name: 'Experience', href: '/admin/experience', icon: FaBriefcase },
    { name: 'Education', href: '/admin/education', icon: FaGraduationCap },
    { name: 'Skills', href: '/admin/skills', icon: FaChalkboardTeacher },
    { name: 'Projects', href: '/admin/projects', icon: FaProjectDiagram },
    { name: 'Hackathons', href: '/admin/hackathons', icon: FaTrophy },
    { name: 'Certifications', href: '/admin/certifications', icon: FaCertificate },
];

export default function Sidebar({ email }: { email: string }) {
    const pathname = usePathname();

    const handleLogout = async () => {
        const res = await fetch('/api/auth/logout', { method: 'POST' });
        // A full navigation drops every cached admin page from the client.
        if (res.ok) window.location.href = '/admin/login';
    };

    return (
        <aside className="top-0 z-20 flex w-full flex-col border-b border-line bg-surface px-5 pt-8 md:sticky md:h-screen md:w-64 md:border-b-0 md:border-r">
            <div className="mb-8">
                <Link href="/admin" className="grid font-display text-2xl">
                    <span className="font-mono text-xs uppercase tracking-[0.2em] text-accent-text">Portfolio</span>
                    Dashboard
                </Link>
                <Link href="/" className="mt-2 inline-block text-xs text-muted transition-colors hover:text-ink">
                    &larr; View public site
                </Link>
            </div>

            <nav aria-label="Admin sections" className="mb-auto flex flex-row gap-1 overflow-x-auto pb-4 md:flex-col md:overflow-visible md:pb-0">
                {links.map(({ name, href, icon: Icon }) => {
                    const active = href === '/admin' ? pathname === href : pathname.startsWith(href);
                    return (
                        <Link
                            key={href}
                            href={href}
                            aria-current={active ? 'page' : undefined}
                            className={`flex items-center gap-3 whitespace-nowrap rounded-lg px-3 py-2.5 text-sm transition-colors ${
                                active ? 'bg-surface-2 text-ink' : 'text-muted hover:bg-surface-2 hover:text-ink'
                            }`}
                        >
                            <Icon className="text-accent" aria-hidden />
                            <span className="font-medium">{name}</span>
                        </Link>
                    );
                })}
            </nav>

            <div className="mt-6 hidden pb-6 md:block">
                <p className="mb-2 truncate px-3 font-mono text-xs text-muted" title={email}>{email}</p>
                <button
                    onClick={handleLogout}
                    className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-red-400 transition-colors hover:bg-red-500/10"
                >
                    <FaSignOutAlt aria-hidden />
                    <span>Sign out</span>
                </button>
            </div>
            <button onClick={handleLogout} className="mb-4 self-start text-sm text-red-400 md:hidden">Sign out</button>
        </aside>
    );
}
