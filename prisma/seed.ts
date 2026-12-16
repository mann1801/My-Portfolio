/**
 * Local development seed.
 *
 *   npm run seed                      creates the admin account only
 *   npm run seed -- --from <folder>   also imports content from JSON files
 *                                     (projects.json, skills.json, ...) as
 *                                     returned by the site's /api/public/*
 *
 * Content is only imported into empty tables, so running it twice is safe.
 */
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import bcrypt from 'bcryptjs';

if (existsSync('.env.local')) process.loadEnvFile('.env.local');

const MIN_PASSWORD_LENGTH = 12;

type Row = Record<string, unknown>;

function readRows(folder: string, name: string): Row[] {
    const file = join(folder, `${name}.json`);
    if (!existsSync(file)) return [];
    const parsed: unknown = JSON.parse(readFileSync(file, 'utf8'));
    if (!Array.isArray(parsed)) throw new Error(`${file} must contain a JSON array`);
    return parsed as Row[];
}

async function main() {
    // Imported after the env file is loaded so the client sees DATABASE_URL.
    const { prisma } = await import('../lib/prisma');

    const email = process.env.ADMIN_EMAIL || process.env.EMAIL_USER;
    const password = process.env.ADMIN_PASSWORD;
    if (!email) throw new Error('Set ADMIN_EMAIL before seeding.');
    if (!password || password.length < MIN_PASSWORD_LENGTH) {
        throw new Error(`Set ADMIN_PASSWORD (at least ${MIN_PASSWORD_LENGTH} characters) before seeding. There is no default password.`);
    }

    const existing = await prisma.admin.findUnique({ where: { email } });
    if (existing) {
        console.log(`Admin ${email} already exists; password left unchanged.`);
    } else {
        await prisma.admin.create({ data: { email, password_hash: await bcrypt.hash(password, 12) } });
        console.log(`Admin ${email} created.`);
    }

    const fromIndex = process.argv.indexOf('--from');
    if (fromIndex === -1) return;
    const folder = process.argv[fromIndex + 1];
    if (!folder || !existsSync(folder)) throw new Error('--from needs an existing folder');

    // createdAt is preserved so the original ordering carries over.
    const date = (row: Row) => (typeof row.createdAt === 'string' ? new Date(row.createdAt) : new Date());
    const str = (value: unknown) => String(value ?? '');
    const optional = (value: unknown) => (typeof value === 'string' && value.trim() ? value.trim() : null);

    const imports: [string, () => Promise<number>][] = [
        ['projects', async () => {
            if (await prisma.project.count()) return -1;
            const rows = readRows(folder, 'projects').map((r) => ({
                title: str(r.title),
                description: str(r.description),
                tech_stack: Array.isArray(r.tech_stack) ? r.tech_stack.map(str) : [],
                architecture_overview: optional(r.architecture_overview),
                github_link: optional(r.github_link),
                live_link: optional(r.live_link),
                featured: Boolean(r.featured),
                createdAt: date(r),
            }));
            return (await prisma.project.createMany({ data: rows })).count;
        }],
        ['skills', async () => {
            if (await prisma.skill.count()) return -1;
            const rows = readRows(folder, 'skills').map((r) => ({
                category: str(r.category), name: str(r.name), proficiency: Number(r.proficiency), createdAt: date(r),
            }));
            return (await prisma.skill.createMany({ data: rows })).count;
        }],
        ['experience', async () => {
            if (await prisma.experience.count()) return -1;
            const rows = readRows(folder, 'experience').map((r) => ({
                role: str(r.role), company: str(r.company), duration: str(r.duration), description: str(r.description), createdAt: date(r),
            }));
            return (await prisma.experience.createMany({ data: rows })).count;
        }],
        ['education', async () => {
            if (await prisma.education.count()) return -1;
            const rows = readRows(folder, 'education').map((r) => ({
                degree: str(r.degree), institution: str(r.institution), period: str(r.period),
                gpa: Number(r.gpa), maxGpa: Number(r.maxGpa), status: str(r.status), createdAt: date(r),
            }));
            return (await prisma.education.createMany({ data: rows })).count;
        }],
        ['hackathons', async () => {
            if (await prisma.hackathon.count()) return -1;
            const rows = readRows(folder, 'hackathons').map((r) => ({
                name: str(r.name), description: str(r.description), role: str(r.role), year: Number(r.year), createdAt: date(r),
            }));
            return (await prisma.hackathon.createMany({ data: rows })).count;
        }],
        ['certifications', async () => {
            if (await prisma.certification.count()) return -1;
            const rows = readRows(folder, 'certifications').map((r) => ({
                name: str(r.name), issuer: str(r.issuer), year: Number(r.year), createdAt: date(r),
            }));
            return (await prisma.certification.createMany({ data: rows })).count;
        }],
    ];

    for (const [name, run] of imports) {
        const count = await run();
        console.log(count === -1 ? `${name}: table not empty, skipped` : `${name}: imported ${count}`);
    }
}

main()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error(error instanceof Error ? error.message : error);
        process.exit(1);
    });
