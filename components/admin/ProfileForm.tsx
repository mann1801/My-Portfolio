'use client';

import { useState } from 'react';
import { ghostButtonClass, inputClass, labelClass, primaryButtonClass } from '@/components/admin/fieldStyles';
import type { SiteProfileData } from '@/lib/data';

type ListField = 'heroRoles' | 'aboutParagraphs' | 'focusAreas';
type TextField = Exclude<keyof SiteProfileData, ListField | 'availabilityVisible'>;

/** Lists are edited as text: one item per line (blank line between paragraphs). */
const listSeparators: Record<ListField, RegExp> = {
    heroRoles: /\r?\n/,
    focusAreas: /\r?\n|,/,
    aboutParagraphs: /\r?\n\s*\r?\n/,
};

function splitList(field: ListField, text: string): string[] {
    return text.split(listSeparators[field]).map((item) => item.trim()).filter(Boolean);
}

export default function ProfileForm({ initial }: { initial: SiteProfileData }) {
    const [values, setValues] = useState(initial);
    const [lists, setLists] = useState<Record<ListField, string>>({
        heroRoles: initial.heroRoles.join('\n'),
        focusAreas: initial.focusAreas.join('\n'),
        aboutParagraphs: initial.aboutParagraphs.join('\n\n'),
    });
    const [status, setStatus] = useState<'idle' | 'saving' | 'saved'>('idle');
    const [error, setError] = useState('');
    const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

    const setText = (name: TextField, value: string) => {
        setValues((current) => ({ ...current, [name]: value }));
        setStatus('idle');
    };

    const handleSubmit = async (event: React.FormEvent) => {
        event.preventDefault();
        setStatus('saving');
        setError('');
        setFieldErrors({});
        const payload: SiteProfileData = {
            ...values,
            heroRoles: splitList('heroRoles', lists.heroRoles),
            focusAreas: splitList('focusAreas', lists.focusAreas),
            aboutParagraphs: splitList('aboutParagraphs', lists.aboutParagraphs),
        };
        try {
            const res = await fetch('/api/admin/profile', {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload),
            });
            if (res.status === 401) {
                window.location.href = '/admin/login';
                return;
            }
            if (!res.ok) {
                const data = await res.json().catch(() => ({}));
                setError(data.error || `Request failed with status ${res.status}`);
                // Errors inside a list ("heroRoles.0") are shown on the list field.
                const flat: Record<string, string> = {};
                for (const [key, message] of Object.entries<string>(data.fields || {})) {
                    const root = key.split('.')[0];
                    if (!(root in flat)) flat[root] = message;
                }
                setFieldErrors(flat);
                setStatus('idle');
                return;
            }
            setStatus('saved');
        } catch (err) {
            console.error(err);
            setError('Could not reach the server. Check your connection and try again.');
            setStatus('idle');
        }
    };

    const textInput = (name: TextField, label: string, options: { type?: string; help?: string; wide?: boolean } = {}) => (
        <div className={options.wide ? 'md:col-span-2' : ''}>
            <label htmlFor={`profile-${name}`} className={labelClass}>{label}</label>
            <input id={`profile-${name}`} type={options.type ?? 'text'} required value={values[name]}
                onChange={(e) => setText(name, e.target.value)} className={inputClass}
                aria-invalid={fieldErrors[name] ? true : undefined} />
            {options.help && <p className="mt-1 text-xs text-muted">{options.help}</p>}
            {fieldErrors[name] && <p className="mt-1 text-xs text-red-300">{fieldErrors[name]}</p>}
        </div>
    );

    const listInput = (name: ListField, label: string, rows: number, help: string) => (
        <div className="md:col-span-2">
            <label htmlFor={`profile-${name}`} className={labelClass}>{label}</label>
            <textarea id={`profile-${name}`} rows={rows} value={lists[name]}
                onChange={(e) => { setLists((current) => ({ ...current, [name]: e.target.value })); setStatus('idle'); }}
                className={inputClass} aria-invalid={fieldErrors[name] ? true : undefined} />
            <p className="mt-1 text-xs text-muted">{help}</p>
            {fieldErrors[name] && <p className="mt-1 text-xs text-red-300">{fieldErrors[name]}</p>}
        </div>
    );

    const group = (heading: string, children: React.ReactNode) => (
        <fieldset className="rounded-2xl border border-line bg-surface p-6">
            <legend className="px-2 font-display text-2xl">{heading}</legend>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">{children}</div>
        </fieldset>
    );

    return (
        <form onSubmit={handleSubmit} className="flex max-w-4xl flex-col gap-6">
            <header>
                <h1 className="mb-2 font-display text-4xl">Profile</h1>
                <p className="text-muted">The hero, About text, contact details and search-engine text shown on the public page.</p>
            </header>

            {group('Hero', <>
                {textInput('name', 'Name', { help: 'The first name is spelled out in cubes by the loader.' })}
                {textInput('tagline', 'Tagline')}
                {listInput('heroRoles', 'Rotating roles', 3, 'One per line, e.g. "an AI Engineer". They cycle after "I\'m".')}
                {textInput('availabilityText', 'Availability badge text')}
                <label htmlFor="profile-availabilityVisible" className="flex items-center gap-3 self-end pb-2.5 text-sm">
                    <input id="profile-availabilityVisible" type="checkbox" checked={values.availabilityVisible}
                        onChange={(e) => { setValues((current) => ({ ...current, availabilityVisible: e.target.checked })); setStatus('idle'); }}
                        className="h-5 w-5 accent-[var(--accent)]" />
                    Show the availability badge
                </label>
                {textInput('cvUrl', 'CV link', { wide: true, help: 'A full URL, or a path to a file in the site\'s public folder such as /Mann_Soni_CV.pdf.' })}
            </>)}

            {group('About', <>
                {listInput('aboutParagraphs', 'Paragraphs', 12, 'Leave a blank line between paragraphs. Wrap words in **double asterisks** to emphasise them.')}
                {listInput('focusAreas', 'Core focus areas', 5, 'One per line (or comma separated).')}
            </>)}

            {group('Contact', <>
                <div className="md:col-span-2">
                    <label htmlFor="profile-contactIntro" className={labelClass}>Contact intro</label>
                    <textarea id="profile-contactIntro" rows={3} required value={values.contactIntro}
                        onChange={(e) => setText('contactIntro', e.target.value)} className={inputClass} />
                    {fieldErrors.contactIntro && <p className="mt-1 text-xs text-red-300">{fieldErrors.contactIntro}</p>}
                </div>
                {textInput('email', 'Public email', { type: 'email' })}
                {textInput('phone', 'Phone')}
                {textInput('githubUrl', 'GitHub URL', { type: 'url' })}
                {textInput('linkedinUrl', 'LinkedIn URL', { type: 'url' })}
                {textInput('location', 'Location', { wide: true })}
            </>)}

            {group('Search engines', <>
                {textInput('seoTitle', 'Page title', { wide: true })}
                <div className="md:col-span-2">
                    <label htmlFor="profile-seoDescription" className={labelClass}>Page description</label>
                    <textarea id="profile-seoDescription" rows={2} required value={values.seoDescription}
                        onChange={(e) => setText('seoDescription', e.target.value)} className={inputClass} />
                    {fieldErrors.seoDescription && <p className="mt-1 text-xs text-red-300">{fieldErrors.seoDescription}</p>}
                </div>
            </>)}

            {error && <p role="alert" className="rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-300">{error}</p>}

            <div className="sticky bottom-4 flex items-center gap-4 rounded-2xl border border-line bg-surface-2 p-4">
                <button type="submit" disabled={status === 'saving'} className={primaryButtonClass}>
                    {status === 'saving' ? 'Saving…' : 'Save profile'}
                </button>
                <a href="/" target="_blank" rel="noopener noreferrer" className={ghostButtonClass}>View site</a>
                <span role="status" className="text-sm text-muted">{status === 'saved' ? 'Saved. The public page is updated.' : ''}</span>
            </div>
        </form>
    );
}
