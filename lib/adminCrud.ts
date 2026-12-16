import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { Prisma } from '@prisma/client';
import type { z } from 'zod';
import { getAuthSession } from '@/lib/auth';
import { fieldErrors, idSchema } from '@/lib/validation';

interface CrudOperations<T> {
    create(data: T): Promise<unknown>;
    update(id: string, data: T): Promise<unknown>;
    remove(id: string): Promise<unknown>;
}

interface CrudConfig<S extends z.ZodType> {
    /** Human-readable name used in error messages and logs, e.g. "project". */
    label: string;
    schema: S;
    operations: CrudOperations<z.output<S>>;
}

const PRISMA_NOT_FOUND = 'P2025';

export function unauthorized() {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
}

export function badRequest(error: string, fields?: Record<string, string>) {
    return NextResponse.json({ error, fields }, { status: 400 });
}

/** Parses a JSON body, returning null when it is missing or malformed. */
export async function readJson(request: Request): Promise<unknown | null> {
    try {
        return await request.json();
    } catch (error) {
        if (error instanceof SyntaxError) return null;
        throw error;
    }
}

/** The public page is cached; every admin write must invalidate it. */
export function revalidateSite() {
    revalidatePath('/');
}

function failure(label: string, action: string, error: unknown) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === PRISMA_NOT_FOUND) {
        return NextResponse.json({ error: `That ${label} no longer exists` }, { status: 404 });
    }
    console.error(`[admin] failed to ${action} ${label}`, error);
    return NextResponse.json({ error: `Could not ${action} the ${label}` }, { status: 500 });
}

/**
 * Builds the POST / PUT / DELETE handlers shared by every admin resource.
 * Each handler authenticates first, validates the body against the schema
 * (so only whitelisted fields ever reach Prisma) and invalidates the cached
 * public page after a successful write.
 */
export function createCrudHandlers<S extends z.ZodType>({ label, schema, operations }: CrudConfig<S>) {
    async function POST(request: Request) {
        if (!(await getAuthSession())) return unauthorized();

        const body = await readJson(request);
        if (body === null) return badRequest('Request body must be valid JSON');
        const parsed = schema.safeParse(body);
        if (!parsed.success) return badRequest('Please check the highlighted fields', fieldErrors(parsed.error));

        try {
            const created = await operations.create(parsed.data);
            revalidateSite();
            return NextResponse.json(created, { status: 201 });
        } catch (error) {
            return failure(label, 'create', error);
        }
    }

    async function PUT(request: Request) {
        if (!(await getAuthSession())) return unauthorized();

        const body = await readJson(request);
        if (body === null || typeof body !== 'object') return badRequest('Request body must be valid JSON');
        const id = idSchema.safeParse((body as { id?: unknown }).id);
        if (!id.success) return badRequest('A valid id is required');
        const parsed = schema.safeParse(body);
        if (!parsed.success) return badRequest('Please check the highlighted fields', fieldErrors(parsed.error));

        try {
            const updated = await operations.update(id.data, parsed.data);
            revalidateSite();
            return NextResponse.json(updated);
        } catch (error) {
            return failure(label, 'update', error);
        }
    }

    async function DELETE(request: Request) {
        if (!(await getAuthSession())) return unauthorized();

        const id = idSchema.safeParse(new URL(request.url).searchParams.get('id'));
        if (!id.success) return badRequest('A valid id is required');

        try {
            await operations.remove(id.data);
            revalidateSite();
            return NextResponse.json({ success: true });
        } catch (error) {
            return failure(label, 'delete', error);
        }
    }

    return { POST, PUT, DELETE };
}
