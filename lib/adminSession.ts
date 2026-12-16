import { redirect } from 'next/navigation';
import { getAuthSession, type JwtPayload } from '@/lib/auth';

/**
 * For server components under /admin. Verifies the session token (not merely
 * that a cookie exists) and sends everyone else to the login page. Call it in
 * every page that reads private data: a layout check alone is not enough,
 * because layouts do not re-run on client-side navigation.
 */
export async function requireAdminPage(): Promise<JwtPayload> {
    const session = await getAuthSession();
    if (!session) redirect('/admin/login');
    return session;
}
