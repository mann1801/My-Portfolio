'use client';

import { useRef, useState } from 'react';
import { FaPaperPlane } from 'react-icons/fa';
import { contactSignal } from '@/lib/scene/store';

type Status = 'idle' | 'sending' | 'sent';

const EMPTY = { name: '', email: '', message: '', website: '' };

export default function ContactForm() {
    const [values, setValues] = useState(EMPTY);
    const [status, setStatus] = useState<Status>('idle');
    const [error, setError] = useState('');
    const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
    const stamp = useRef(0);

    const react = (kind: 'success' | 'error') => {
        stamp.current += 1;
        contactSignal.set({ kind, stamp: stamp.current });
    };

    const handleSubmit = async (event: React.FormEvent) => {
        event.preventDefault();
        if (status === 'sending') return; // ignore double submits
        setStatus('sending');
        setError('');
        setFieldErrors({});
        try {
            const res = await fetch('/api/contact', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(values),
            });
            if (res.ok) {
                setStatus('sent');
                setValues(EMPTY);
                react('success');
                return;
            }
            const data = await res.json().catch(() => ({}));
            setError(data.error || 'There was an error sending your message. Please try again.');
            setFieldErrors(data.fields || {});
        } catch {
            setError('Could not reach the server. Check your connection and try again.');
        }
        setStatus('idle');
        react('error');
    };

    if (status === 'sent') {
        return (
            <div className="card grid justify-items-start gap-4 p-8" role="status">
                <span className="grid h-12 w-12 place-content-center bg-accent text-on-accent"><FaPaperPlane aria-hidden /></span>
                <h3 className="font-display text-3xl">Message sent!</h3>
                <p className="text-muted">Thank you for reaching out. I&rsquo;ll get back to you as soon as possible.</p>
                <button type="button" className="link" onClick={() => setStatus('idle')}>Send another message</button>
            </div>
        );
    }

    const field = (name: 'name' | 'email', label: string, type: string, autoComplete: string, placeholder: string) => (
        <div className="grid gap-2">
            <label htmlFor={`contact-${name}`} className="text-sm text-muted">{label}</label>
            <input
                id={`contact-${name}`} name={name} type={type} required autoComplete={autoComplete} placeholder={placeholder}
                maxLength={name === 'name' ? 100 : 200}
                value={values[name]} onChange={(e) => setValues({ ...values, [name]: e.target.value })}
                className="field" aria-invalid={fieldErrors[name] ? true : undefined}
                aria-describedby={fieldErrors[name] ? `contact-${name}-error` : undefined}
            />
            {fieldErrors[name] && <p id={`contact-${name}-error`} className="text-sm text-accent-text">{fieldErrors[name]}</p>}
        </div>
    );

    return (
        <form onSubmit={handleSubmit} className="grid gap-5" noValidate={false}>
            <div className="grid gap-5 sm:grid-cols-2">
                {field('name', 'Your Name', 'text', 'name', 'John Doe')}
                {field('email', 'Your Email', 'email', 'email', 'john@example.com')}
            </div>

            <div className="grid gap-2">
                <label htmlFor="contact-message" className="text-sm text-muted">Message</label>
                <textarea
                    id="contact-message" name="message" required rows={5} maxLength={4000}
                    placeholder="Tell me about your project or inquiry..."
                    value={values.message} onChange={(e) => setValues({ ...values, message: e.target.value })}
                    className="field resize-none" aria-invalid={fieldErrors.message ? true : undefined}
                    aria-describedby={fieldErrors.message ? 'contact-message-error' : undefined}
                />
                {fieldErrors.message && <p id="contact-message-error" className="text-sm text-accent-text">{fieldErrors.message}</p>}
            </div>

            {/* Honeypot: hidden from people, filled in by bots. */}
            <div className="hp-field" aria-hidden>
                <label htmlFor="contact-website">Leave this field empty</label>
                <input id="contact-website" name="website" type="text" tabIndex={-1} autoComplete="off"
                    value={values.website} onChange={(e) => setValues({ ...values, website: e.target.value })} />
            </div>

            {error && <p role="alert" className="text-sm text-accent-text">{error}</p>}

            <button type="submit" disabled={status === 'sending'} className="btn btn-primary justify-self-start disabled:opacity-60">
                {status === 'sending' ? 'Sending…' : 'Send Message'} <FaPaperPlane aria-hidden />
            </button>
        </form>
    );
}
