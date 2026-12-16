'use client';

import { useState } from 'react';
import { inputClass, labelClass } from '@/components/admin/fieldStyles';

export default function LoginForm() {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    const handleLogin = async (event: React.FormEvent) => {
        event.preventDefault();
        setLoading(true);
        setError('');
        try {
            const res = await fetch('/api/auth/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email, password }),
            });
            if (res.ok) {
                // Full navigation so the server renders the panel with the new cookie.
                window.location.href = '/admin';
                return;
            }
            const data = await res.json().catch(() => ({}));
            setError(data.error || 'Invalid credentials');
        } catch {
            setError('Could not reach the server. Check your connection and try again.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="relative flex min-h-screen items-center justify-center overflow-hidden p-6">
            <div aria-hidden className="absolute left-1/2 top-1/2 h-[560px] w-[560px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-accent/15 blur-[120px]" />
            <div className="relative z-10 w-full max-w-md rounded-3xl border border-line bg-surface p-10">
                <div className="mb-10 text-center">
                    <h1 className="mb-2 font-display text-4xl">Admin <span className="text-accent">access</span></h1>
                    <p className="text-muted">Sign in to manage your portfolio</p>
                </div>
                <form onSubmit={handleLogin} className="flex flex-col gap-5">
                    <div>
                        <label htmlFor="login-email" className={labelClass}>Email address</label>
                        <input id="login-email" type="email" autoComplete="username" required value={email}
                            onChange={(e) => setEmail(e.target.value)} className={inputClass} />
                    </div>
                    <div>
                        <label htmlFor="login-password" className={labelClass}>Password</label>
                        <input id="login-password" type="password" autoComplete="current-password" required value={password}
                            onChange={(e) => setPassword(e.target.value)} className={inputClass} />
                    </div>
                    {error && (
                        <p role="alert" className="rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-center text-sm text-red-300">{error}</p>
                    )}
                    <button type="submit" disabled={loading}
                        className="mt-2 rounded-xl bg-accent py-3 font-medium text-on-accent transition-opacity hover:opacity-90 disabled:opacity-60">
                        {loading ? 'Signing in…' : 'Sign in'}
                    </button>
                </form>
            </div>
        </div>
    );
}
