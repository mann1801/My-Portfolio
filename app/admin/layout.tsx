import type { Metadata } from 'next';

export const metadata: Metadata = {
    title: 'Portfolio admin',
    robots: { index: false, follow: false },
};

export default function AdminRootLayout({ children }: { children: React.ReactNode }) {
    // The admin panel always uses the dark palette, independent of the public page.
    return (
        <div data-theme="dark" className="min-h-screen bg-bg text-ink font-sans">
            {children}
        </div>
    );
}
