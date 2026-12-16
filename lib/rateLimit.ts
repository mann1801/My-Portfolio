import { createHash } from 'node:crypto';
import { prisma } from '@/lib/prisma';

export interface RateLimitResult {
    allowed: boolean;
    retryAfterSeconds: number;
}

interface LimitOptions {
    /** Logical bucket, e.g. "login" or "contact". */
    scope: string;
    /** Caller identity within the bucket, typically the client IP. */
    identifier: string;
    limit: number;
    windowSeconds: number;
}

/**
 * Fixed-window counter stored in Postgres.
 *
 * The app runs as serverless functions, so an in-memory counter would be
 * per-instance and useless. A single INSERT ... ON CONFLICT statement makes
 * the increment atomic: two concurrent requests cannot both read the same
 * count and both pass.
 */
export async function consumeRateLimit(options: LimitOptions): Promise<RateLimitResult> {
    const { scope, identifier, limit, windowSeconds } = options;
    const key = `${scope}:${hashIdentifier(identifier)}`;

    const rows = await prisma.$queryRaw<{ count: number; elapsed: number }[]>`
        INSERT INTO "RateLimit" ("key", "windowStart", "count")
        VALUES (${key}, now(), 1)
        ON CONFLICT ("key") DO UPDATE SET
            "count" = CASE
                WHEN "RateLimit"."windowStart" <= now() - make_interval(secs => ${windowSeconds}::int)
                THEN 1
                ELSE "RateLimit"."count" + 1
            END,
            "windowStart" = CASE
                WHEN "RateLimit"."windowStart" <= now() - make_interval(secs => ${windowSeconds}::int)
                THEN now()
                ELSE "RateLimit"."windowStart"
            END
        RETURNING "count", EXTRACT(EPOCH FROM (now() - "windowStart"))::float AS elapsed
    `;

    const { count, elapsed } = rows[0];
    const allowed = count <= limit;
    return {
        allowed,
        retryAfterSeconds: allowed ? 0 : Math.max(1, Math.ceil(windowSeconds - elapsed)),
    };
}

/** Removes counters whose window ended long ago. Safe to call at any time. */
export async function pruneRateLimits(olderThanSeconds = 86_400): Promise<number> {
    return prisma.$executeRaw`
        DELETE FROM "RateLimit"
        WHERE "windowStart" < now() - make_interval(secs => ${olderThanSeconds}::int)
    `;
}

/**
 * Client address as reported by the hosting proxy. On Vercel the first entry
 * of x-forwarded-for is set by the platform and cannot be spoofed by the
 * client. When no header is present all callers share one bucket, which fails
 * closed rather than open.
 */
export function clientIdentifier(request: Request): string {
    const forwarded = request.headers.get('x-forwarded-for');
    const first = forwarded?.split(',')[0]?.trim();
    return first || request.headers.get('x-real-ip') || 'unknown';
}

/** Raw IP addresses are personal data; only a truncated hash is stored. */
function hashIdentifier(identifier: string): string {
    return createHash('sha256').update(identifier).digest('hex').slice(0, 32);
}
