import jwt from 'jsonwebtoken';
import { cookies } from 'next/headers';

export const ADMIN_COOKIE = 'admin_token';
const TOKEN_TTL_SECONDS = 60 * 60 * 24;
const MIN_SECRET_LENGTH = 32;

export interface JwtPayload {
    adminId: string;
    email: string;
}

/**
 * Reads the signing secret at call time. There is deliberately no fallback:
 * a default secret in a public repository lets anyone forge an admin token.
 */
export function getJwtSecret(): string {
    const secret = process.env.JWT_SECRET;
    if (!secret || secret.length < MIN_SECRET_LENGTH) {
        throw new Error(
            `JWT_SECRET must be set to a random string of at least ${MIN_SECRET_LENGTH} characters.`,
        );
    }
    return secret;
}

export function signToken(payload: JwtPayload): string {
    return jwt.sign(payload, getJwtSecret(), { algorithm: 'HS256', expiresIn: TOKEN_TTL_SECONDS });
}

export function verifyToken(token: string): JwtPayload | null {
    // Resolved outside the try block so a missing secret surfaces as a
    // configuration error instead of looking like an invalid token.
    const secret = getJwtSecret();
    try {
        const decoded = jwt.verify(token, secret, { algorithms: ['HS256'] });
        if (typeof decoded === 'string') return null;
        const { adminId, email } = decoded as Partial<JwtPayload>;
        if (typeof adminId !== 'string' || typeof email !== 'string') return null;
        return { adminId, email };
    } catch (error) {
        if (error instanceof jwt.JsonWebTokenError) return null; // malformed, bad signature, expired
        throw error;
    }
}

/** Returns the signed-in admin, or null when there is no valid session. */
export async function getAuthSession(): Promise<JwtPayload | null> {
    const cookieStore = await cookies();
    const token = cookieStore.get(ADMIN_COOKIE)?.value;
    if (!token) return null;
    return verifyToken(token);
}

export const adminCookieOptions = {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict' as const,
    path: '/',
    maxAge: TOKEN_TTL_SECONDS,
};
