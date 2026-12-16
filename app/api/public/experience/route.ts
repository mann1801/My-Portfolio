import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET() {
    try {
        const experience = await prisma.experience.findMany({ orderBy: { createdAt: 'desc' } });
        return NextResponse.json(experience);
    } catch (error) {
        console.error('[public] failed to load experience', error);
        return NextResponse.json({ error: 'Error fetching experience' }, { status: 500 });
    }
}
