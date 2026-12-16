'use client';

import { useEffect, useState } from 'react';
import { scene } from '@/lib/scene/store';

const ROTATE_MS = 2600;

/** Cycles through the roles from the admin profile ("an AI Engineer", ...). */
export default function RoleRotator({ roles }: { roles: string[] }) {
    const [index, setIndex] = useState(0);

    useEffect(() => {
        if (roles.length < 2 || scene.reducedMotion) return;
        const timer = window.setInterval(() => setIndex((value) => (value + 1) % roles.length), ROTATE_MS);
        return () => window.clearInterval(timer);
    }, [roles.length]);

    if (roles.length === 0) return null;
    return (
        <span className="inline-block [perspective:600px]">
            {/* Screen readers get every role once instead of a ticker. */}
            <span className="sr-only">{roles.join(', ')}</span>
            <span key={index} aria-hidden className="role-word">{roles[index % roles.length]}</span>
        </span>
    );
}
