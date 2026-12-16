import Sidebar from '@/components/admin/Sidebar';
import { requireAdminPage } from '@/lib/adminSession';

export default async function AdminPanelLayout({ children }: { children: React.ReactNode }) {
    const session = await requireAdminPage();

    return (
        <div className="flex min-h-screen flex-col md:flex-row">
            <Sidebar email={session.email} />
            <main className="w-full flex-grow p-6 md:p-12">{children}</main>
        </div>
    );
}
