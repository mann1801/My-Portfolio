import { FaChalkboardTeacher, FaEnvelope, FaProjectDiagram } from 'react-icons/fa';
import { prisma } from '@/lib/prisma';
import { requireAdminPage } from '@/lib/adminSession';

export const dynamic = 'force-dynamic';

export default async function AdminDashboard() {
    // Contact messages are private: verify the session here, next to the query.
    await requireAdminPage();

    const [messagesCount, projectsCount, skillsCount, messages] = await Promise.all([
        prisma.contactMessage.count(),
        prisma.project.count(),
        prisma.skill.count(),
        prisma.contactMessage.findMany({
            orderBy: { createdAt: 'desc' },
            take: 20,
            select: { id: true, name: true, email: true, message: true, createdAt: true },
        }),
    ]);

    const stats = [
        { label: 'Total messages', value: messagesCount, icon: FaEnvelope },
        { label: 'Projects', value: projectsCount, icon: FaProjectDiagram },
        { label: 'Skills', value: skillsCount, icon: FaChalkboardTeacher },
    ];

    return (
        <div className="flex flex-col gap-8">
            <header>
                <h1 className="mb-2 font-display text-4xl">Dashboard</h1>
                <p className="text-muted">Overview of your portfolio and the most recent messages.</p>
            </header>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                {stats.map(({ label, value, icon: Icon }) => (
                    <div key={label} className="flex items-center gap-4 rounded-2xl border border-line bg-surface p-6">
                        <div className="rounded-xl bg-accent/10 p-3 text-accent"><Icon size={22} aria-hidden /></div>
                        <div>
                            <p className="text-sm text-muted">{label}</p>
                            <p className="font-display text-3xl">{value}</p>
                        </div>
                    </div>
                ))}
            </div>

            <section className="overflow-hidden rounded-2xl border border-line bg-surface">
                <h2 className="border-b border-line p-6 font-display text-2xl">Recent messages</h2>
                <div className="overflow-x-auto">
                    <table className="w-full border-collapse text-left">
                        <thead>
                            <tr className="border-b border-line text-sm text-muted">
                                <th className="min-w-[130px] p-4 font-medium">Date</th>
                                <th className="min-w-[200px] p-4 font-medium">Sender</th>
                                <th className="p-4 font-medium">Message</th>
                            </tr>
                        </thead>
                        <tbody>
                            {messages.length === 0 ? (
                                <tr><td colSpan={3} className="p-8 text-center text-muted">No messages received yet.</td></tr>
                            ) : (
                                messages.map((msg) => (
                                    <tr key={msg.id} className="border-b border-line align-top last:border-b-0">
                                        <td className="p-4 text-sm text-muted">
                                            {msg.createdAt.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}
                                        </td>
                                        <td className="p-4">
                                            <p className="font-medium">{msg.name}</p>
                                            <a href={`mailto:${msg.email}`} className="text-sm text-accent-text hover:underline">{msg.email}</a>
                                        </td>
                                        <td className="max-w-md whitespace-pre-wrap p-4 text-sm text-ink/85">{msg.message}</td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </section>
        </div>
    );
}
