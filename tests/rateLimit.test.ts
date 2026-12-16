import { randomUUID } from 'node:crypto';
import { afterAll, describe, expect, it } from 'vitest';

// Needs a real Postgres: the atomic upsert is the behaviour under test.
const hasDatabase = Boolean(process.env.DATABASE_URL);

describe.skipIf(!hasDatabase)('consumeRateLimit (database)', () => {
    const scope = `test-${randomUUID()}`;

    afterAll(async () => {
        const { prisma } = await import('@/lib/prisma');
        await prisma.rateLimit.deleteMany({ where: { key: { startsWith: `${scope}` } } });
        await prisma.$disconnect();
    });

    it('allows requests up to the limit, then blocks with a retry time', async () => {
        const { consumeRateLimit } = await import('@/lib/rateLimit');
        const options = { scope, identifier: 'visitor-a', limit: 3, windowSeconds: 60 };
        for (let i = 0; i < 3; i++) expect((await consumeRateLimit(options)).allowed).toBe(true);
        const blocked = await consumeRateLimit(options);
        expect(blocked.allowed).toBe(false);
        expect(blocked.retryAfterSeconds).toBeGreaterThan(0);
        expect(blocked.retryAfterSeconds).toBeLessThanOrEqual(60);
    });

    it('counts each caller separately', async () => {
        const { consumeRateLimit } = await import('@/lib/rateLimit');
        expect((await consumeRateLimit({ scope, identifier: 'visitor-b', limit: 1, windowSeconds: 60 })).allowed).toBe(true);
        expect((await consumeRateLimit({ scope, identifier: 'visitor-c', limit: 1, windowSeconds: 60 })).allowed).toBe(true);
    });

    it('starts a fresh window once the old one has ended', async () => {
        const { consumeRateLimit } = await import('@/lib/rateLimit');
        const options = { scope, identifier: 'visitor-d', limit: 1, windowSeconds: 1 };
        expect((await consumeRateLimit(options)).allowed).toBe(true);
        expect((await consumeRateLimit(options)).allowed).toBe(false);
        await new Promise((resolve) => setTimeout(resolve, 1100));
        expect((await consumeRateLimit(options)).allowed).toBe(true);
    });

    it('does not let concurrent requests slip past the limit', async () => {
        const { consumeRateLimit } = await import('@/lib/rateLimit');
        const options = { scope, identifier: 'visitor-e', limit: 5, windowSeconds: 60 };
        const results = await Promise.all(Array.from({ length: 20 }, () => consumeRateLimit(options)));
        expect(results.filter((result) => result.allowed)).toHaveLength(5);
    });

    it('never stores the raw identifier', async () => {
        const { consumeRateLimit } = await import('@/lib/rateLimit');
        const { prisma } = await import('@/lib/prisma');
        await consumeRateLimit({ scope, identifier: '203.0.113.7', limit: 5, windowSeconds: 60 });
        const rows = await prisma.rateLimit.findMany({ where: { key: { startsWith: scope } } });
        expect(rows.some((row) => row.key.includes('203.0.113.7'))).toBe(false);
    });
});
