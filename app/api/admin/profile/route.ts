import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getAuthSession } from '@/lib/auth';
import { badRequest, readJson, revalidateSite, unauthorized } from '@/lib/adminCrud';
import { fieldErrors, profileSchema } from '@/lib/validation';
import { SITE_PROFILE_ID } from '@/lib/data';

export async function PUT(request: Request) {
    if (!(await getAuthSession())) return unauthorized();

    const body = await readJson(request);
    if (body === null) return badRequest('Request body must be valid JSON');
    const parsed = profileSchema.safeParse(body);
    if (!parsed.success) return badRequest('Please check the highlighted fields', fieldErrors(parsed.error));

    try {
        // Upsert keeps this idempotent and works even if the row was never seeded.
        const profile = await prisma.siteProfile.upsert({
            where: { id: SITE_PROFILE_ID },
            update: parsed.data,
            create: { id: SITE_PROFILE_ID, ...parsed.data },
        });
        revalidateSite();
        return NextResponse.json(profile);
    } catch (error) {
        console.error('[admin] failed to update site profile', error);
        return NextResponse.json({ error: 'Could not save the profile' }, { status: 500 });
    }
}
