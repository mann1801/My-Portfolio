import { randomUUID } from 'node:crypto';
import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { prisma } from '@/lib/prisma';
import { ADMIN_COOKIE, adminCookieOptions, signToken } from '@/lib/auth';
import { badRequest, readJson } from '@/lib/adminCrud';
import { clientIdentifier, consumeRateLimit } from '@/lib/rateLimit';
import { loginSchema } from '@/lib/validation';

const LOGIN_LIMIT = { scope: 'login', limit: 8, windowSeconds: 15 * 60 };

// Compared against when the email is unknown, so a missing account costs the
// same bcrypt work as a wrong password and timing does not reveal which it was.
const DUMMY_HASH = bcrypt.hashSync(randomUUID(), 10);

export async function POST(request: Request) {
    try {
        const limit = await consumeRateLimit({ ...LOGIN_LIMIT, identifier: clientIdentifier(request) });
        if (!limit.allowed) {
            return NextResponse.json(
                { error: 'Too many sign-in attempts. Please try again later.' },
                { status: 429, headers: { 'Retry-After': String(limit.retryAfterSeconds) } },
            );
        }

        const parsed = loginSchema.safeParse(await readJson(request));
        if (!parsed.success) return badRequest('Email and password are required');
        const { email, password } = parsed.data;

        const admin = await prisma.admin.findUnique({ where: { email } });
        const passwordMatches = await bcrypt.compare(password, admin?.password_hash ?? DUMMY_HASH);
        if (!admin || !passwordMatches) {
            return NextResponse.json({ error: 'Invalid credentials' }, { status: 401 });
        }

        const response = NextResponse.json({ success: true });
        response.cookies.set({
            name: ADMIN_COOKIE,
            value: signToken({ adminId: admin.id, email: admin.email }),
            ...adminCookieOptions,
        });
        return response;
    } catch (error) {
        console.error('[auth] login failed', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}
