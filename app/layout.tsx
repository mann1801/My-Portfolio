import type { Metadata, Viewport } from 'next';
import { Fraunces, Geist, Geist_Mono } from 'next/font/google';
import './globals.css';

const fraunces = Fraunces({
    variable: '--font-fraunces',
    subsets: ['latin'],
    style: ['normal', 'italic'],
    axes: ['SOFT', 'WONK', 'opsz'],
    display: 'swap',
});

const geistSans = Geist({ variable: '--font-geist-sans', subsets: ['latin'], display: 'swap' });
const geistMono = Geist_Mono({ variable: '--font-geist-mono', subsets: ['latin'], display: 'swap' });

export const metadata: Metadata = {
    title: 'Mann Soni | AI Systems Engineer & MERN Stack Developer',
    description: 'Portfolio of Mann Soni.',
};

export const viewport: Viewport = {
    themeColor: [
        { media: '(prefers-color-scheme: light)', color: '#f3eee4' },
        { media: '(prefers-color-scheme: dark)', color: '#f3eee4' },
    ],
};

/*
 * Runs before first paint. It marks the document as script-enabled (scroll
 * reveals only hide content when this class is present) and decides whether
 * the cube loader plays: not for reduced motion, not on a repeat visit in the
 * same tab, and not when the page reloads part-way down. The timeout is a
 * safety net so content can never stay hidden if the main bundle fails.
 */
const bootScript = `(function(){try{var d=document.documentElement;d.classList.add('js');var seen=false;try{seen=!!sessionStorage.getItem('intro-seen')}catch(e){}if(!seen&&!matchMedia('(prefers-reduced-motion: reduce)').matches&&window.scrollY<40&&!/^\\/admin/.test(location.pathname)){d.dataset.intro='waiting';setTimeout(function(){if(d.dataset.intro==='waiting'){delete d.dataset.intro}},8000)}}catch(e){}})();`;

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
    return (
        // Font variables live on <html> so rules declared on :root can resolve them.
        <html lang="en" data-theme="light" className={`${fraunces.variable} ${geistSans.variable} ${geistMono.variable}`} suppressHydrationWarning>
            <head>
                <script dangerouslySetInnerHTML={{ __html: bootScript }} />
            </head>
            <body className="min-h-screen">
                {children}
            </body>
        </html>
    );
}
