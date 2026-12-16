import { redirect } from 'next/navigation';
import LoginForm from '@/components/admin/LoginForm';
import { getAuthSession } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export default async function AdminLoginPage() {
    if (await getAuthSession()) redirect('/admin');
    return <LoginForm />;
}
