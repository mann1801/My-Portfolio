import jwt from 'jsonwebtoken';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { getJwtSecret, signToken, verifyToken } from '@/lib/auth';

const SECRET = 'test-secret-that-is-comfortably-longer-than-32-characters';
const payload = { adminId: 'admin_1', email: 'admin@example.com' };

describe('admin session tokens', () => {
    let previous: string | undefined;

    beforeEach(() => {
        previous = process.env.JWT_SECRET;
        process.env.JWT_SECRET = SECRET;
    });

    afterEach(() => {
        if (previous === undefined) delete process.env.JWT_SECRET;
        else process.env.JWT_SECRET = previous;
    });

    it('round-trips a signed token', () => {
        expect(verifyToken(signToken(payload))).toEqual(payload);
    });

    it('rejects garbage, which is what a forged cookie looks like', () => {
        expect(verifyToken('garbage')).toBeNull();
        expect(verifyToken('')).toBeNull();
    });

    it('rejects a token signed with a different secret', () => {
        const forged = jwt.sign(payload, 'super_secret_fallback_key_portfolio', { algorithm: 'HS256' });
        expect(verifyToken(forged)).toBeNull();
    });

    it('rejects an expired token', () => {
        const expired = jwt.sign(payload, SECRET, { algorithm: 'HS256', expiresIn: -10 });
        expect(verifyToken(expired)).toBeNull();
    });

    it('rejects an unsigned token', () => {
        const unsigned = jwt.sign(payload, '', { algorithm: 'none' });
        expect(verifyToken(unsigned)).toBeNull();
    });

    it('rejects a valid signature over the wrong payload shape', () => {
        const odd = jwt.sign({ role: 'admin' }, SECRET, { algorithm: 'HS256' });
        expect(verifyToken(odd)).toBeNull();
    });

    it('refuses to run without a strong secret instead of falling back to a default', () => {
        delete process.env.JWT_SECRET;
        expect(() => getJwtSecret()).toThrow(/JWT_SECRET/);
        expect(() => verifyToken('anything')).toThrow(/JWT_SECRET/);
        process.env.JWT_SECRET = 'short';
        expect(() => signToken(payload)).toThrow(/JWT_SECRET/);
    });
});
