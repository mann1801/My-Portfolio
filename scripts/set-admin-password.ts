/**
 * Creates the admin account, or replaces its password if it already exists.
 *
 *   ADMIN_EMAIL=you@example.com ADMIN_PASSWORD='a long passphrase' npm run admin:set-password
 *
 * To run it against another database (for example production), also pass
 * DATABASE_URL on the command line. Values given on the command line take
 * precedence over .env.local.
 */
import { existsSync } from 'node:fs';
import bcrypt from 'bcryptjs';

// loadEnvFile never overrides variables that are already set.
if (existsSync('.env.local')) process.loadEnvFile('.env.local');

const MIN_PASSWORD_LENGTH = 12;

async function main() {
    const email = process.env.ADMIN_EMAIL?.trim();
    const password = process.env.ADMIN_PASSWORD;
    if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is not set.');
    if (!email) throw new Error('Set ADMIN_EMAIL to the address you sign in with.');
    if (!password || password.length < MIN_PASSWORD_LENGTH) {
        throw new Error(`Set ADMIN_PASSWORD to at least ${MIN_PASSWORD_LENGTH} characters.`);
    }

    const { prisma } = await import('../lib/prisma');
    const password_hash = await bcrypt.hash(password, 12);
    const existing = await prisma.admin.findUnique({ where: { email }, select: { id: true } });
    await prisma.admin.upsert({ where: { email }, update: { password_hash }, create: { email, password_hash } });

    // Show which database was changed, without the credentials in its URL.
    const host = new URL(process.env.DATABASE_URL).host;
    console.log(`${existing ? 'Password updated for' : 'Admin account created for'} ${email} on ${host}.`);

    const others = await prisma.admin.findMany({ where: { email: { not: email } }, select: { email: true } });
    if (others.length > 0) {
        console.log(`Note: ${others.length} other admin account(s) can still sign in: ${others.map((admin) => admin.email).join(', ')}`);
    }
}

main()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error(error instanceof Error ? error.message : error);
        process.exit(1);
    });
