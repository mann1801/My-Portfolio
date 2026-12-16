import ProfileForm from '@/components/admin/ProfileForm';
import { requireAdminPage } from '@/lib/adminSession';
import { getSiteProfile } from '@/lib/data';

export const dynamic = 'force-dynamic';

export default async function ProfileAdmin() {
    await requireAdminPage();
    const profile = await getSiteProfile();
    return <ProfileForm initial={profile} />;
}
