/** Public origin of the site, without a trailing slash. */
export function siteUrl(): string {
    const explicit = process.env.NEXT_PUBLIC_SITE_URL;
    if (explicit) return explicit.replace(/\/+$/, '');
    // Set by Vercel to the production domain of the project.
    const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL;
    if (vercel) return `https://${vercel}`;
    return 'http://localhost:3000';
}
