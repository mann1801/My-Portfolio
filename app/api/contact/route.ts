import { NextResponse, after } from 'next/server';
import nodemailer from 'nodemailer';
import { prisma } from '@/lib/prisma';
import { badRequest, readJson } from '@/lib/adminCrud';
import { clientIdentifier, consumeRateLimit } from '@/lib/rateLimit';
import { contactSchema, fieldErrors } from '@/lib/validation';

const CONTACT_LIMIT = { scope: 'contact', limit: 5, windowSeconds: 10 * 60 };
const MAIL_TIMEOUT_MS = 10_000;

export async function POST(request: Request) {
    try {
        const limit = await consumeRateLimit({ ...CONTACT_LIMIT, identifier: clientIdentifier(request) });
        if (!limit.allowed) {
            return NextResponse.json(
                { error: 'Too many messages in a short time. Please try again in a few minutes.' },
                { status: 429, headers: { 'Retry-After': String(limit.retryAfterSeconds) } },
            );
        }

        const parsed = contactSchema.safeParse(await readJson(request));
        if (!parsed.success) return badRequest('Please check the highlighted fields', fieldErrors(parsed.error));
        const { name, email, message, website } = parsed.data;

        // A filled honeypot means a bot. Report success so it does not retry.
        if (website) return NextResponse.json({ success: true });

        await prisma.contactMessage.create({ data: { name, email, message } });

        // The message is already saved and visible in the admin panel, so the
        // email is a best-effort notification sent after the response.
        after(() => notifyByEmail(name, email, message));

        return NextResponse.json({ success: true }, { status: 201 });
    } catch (error) {
        console.error('[contact] failed to store message', error);
        return NextResponse.json({ error: 'Could not send your message. Please try again.' }, { status: 500 });
    }
}

async function notifyByEmail(name: string, email: string, message: string): Promise<void> {
    const user = process.env.EMAIL_USER;
    const pass = process.env.EMAIL_PASS;
    if (!user || !pass) return;

    try {
        const transporter = nodemailer.createTransport({
            service: 'gmail',
            auth: { user, pass },
            connectionTimeout: MAIL_TIMEOUT_MS,
            socketTimeout: MAIL_TIMEOUT_MS,
        });
        await transporter.sendMail({
            from: user,
            to: user,
            replyTo: email,
            subject: `New portfolio message from ${name.replace(/[\r\n]+/g, ' ')}`,
            text: `${name} (${email}) wrote:\n\n${message}`,
        });
    } catch (error) {
        // Never log the message body or credentials, only that delivery failed.
        console.error('[contact] email notification failed', error instanceof Error ? error.message : error);
    }
}
