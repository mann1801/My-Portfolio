import { prisma } from '@/lib/prisma';

export const SITE_PROFILE_ID = 'site';

export interface SiteProfileData {
    name: string;
    heroRoles: string[];
    tagline: string;
    availabilityText: string;
    availabilityVisible: boolean;
    aboutParagraphs: string[];
    focusAreas: string[];
    contactIntro: string;
    email: string;
    phone: string;
    githubUrl: string;
    linkedinUrl: string;
    location: string;
    cvUrl: string;
    seoTitle: string;
    seoDescription: string;
}

export interface ProjectData {
    id: string;
    title: string;
    description: string;
    tech_stack: string[];
    architecture_overview: string | null;
    github_link: string | null;
    live_link: string | null;
}

export interface SkillData {
    id: string;
    category: string;
    name: string;
    proficiency: number;
}

export interface ExperienceData {
    id: string;
    role: string;
    company: string;
    duration: string;
    description: string;
}

export interface EducationData {
    id: string;
    degree: string;
    institution: string;
    period: string;
    gpa: number;
    maxGpa: number;
    status: string;
}

export interface HackathonData {
    id: string;
    name: string;
    description: string;
    role: string;
    year: number;
}

export interface CertificationData {
    id: string;
    name: string;
    issuer: string;
    year: number;
}

export interface PortfolioData {
    profile: SiteProfileData;
    projects: ProjectData[];
    skills: SkillData[];
    experience: ExperienceData[];
    education: EducationData[];
    hackathons: HackathonData[];
    certifications: CertificationData[];
}

/**
 * Used only if the SiteProfile row is missing (it is inserted by the
 * migration, so this is a safety net rather than the normal path).
 */
export const FALLBACK_PROFILE: SiteProfileData = {
    name: 'Mann Soni',
    heroRoles: ['an AI Engineer', 'a Full-Stack Dev'],
    tagline: 'AI Systems Engineer | MERN Stack Developer | ML & Automation Enthusiast',
    availabilityText: 'Available for New Opportunities',
    availabilityVisible: true,
    aboutParagraphs: [],
    focusAreas: [],
    contactIntro: '',
    email: '',
    phone: '',
    githubUrl: 'https://github.com/mann1801',
    linkedinUrl: 'https://www.linkedin.com/in/mannsoni181',
    location: '',
    cvUrl: '/Mann_Soni_CV.pdf',
    seoTitle: 'Mann Soni | AI Systems Engineer & MERN Stack Developer',
    seoDescription: 'Portfolio of Mann Soni.',
};

const profileFields = {
    name: true,
    heroRoles: true,
    tagline: true,
    availabilityText: true,
    availabilityVisible: true,
    aboutParagraphs: true,
    focusAreas: true,
    contactIntro: true,
    email: true,
    phone: true,
    githubUrl: true,
    linkedinUrl: true,
    location: true,
    cvUrl: true,
    seoTitle: true,
    seoDescription: true,
} as const;

export async function getSiteProfile(): Promise<SiteProfileData> {
    const profile = await prisma.siteProfile.findUnique({
        where: { id: SITE_PROFILE_ID },
        select: profileFields,
    });
    return profile ?? FALLBACK_PROFILE;
}

/**
 * Everything the public page needs, fetched concurrently and reduced to the
 * columns that are actually rendered (no timestamps, no internal fields).
 */
export async function getPortfolioData(): Promise<PortfolioData> {
    const [profile, projects, skills, experience, education, hackathons, certifications] = await Promise.all([
        getSiteProfile(),
        prisma.project.findMany({
            where: { featured: true },
            orderBy: { createdAt: 'desc' },
            select: {
                id: true,
                title: true,
                description: true,
                tech_stack: true,
                architecture_overview: true,
                github_link: true,
                live_link: true,
            },
        }),
        prisma.skill.findMany({
            orderBy: [{ proficiency: 'desc' }, { name: 'asc' }],
            select: { id: true, category: true, name: true, proficiency: true },
        }),
        prisma.experience.findMany({
            orderBy: { createdAt: 'desc' },
            select: { id: true, role: true, company: true, duration: true, description: true },
        }),
        prisma.education.findMany({
            orderBy: { createdAt: 'desc' },
            select: { id: true, degree: true, institution: true, period: true, gpa: true, maxGpa: true, status: true },
        }),
        prisma.hackathon.findMany({
            orderBy: [{ year: 'desc' }, { createdAt: 'desc' }],
            select: { id: true, name: true, description: true, role: true, year: true },
        }),
        prisma.certification.findMany({
            orderBy: [{ year: 'desc' }, { createdAt: 'desc' }],
            select: { id: true, name: true, issuer: true, year: true },
        }),
    ]);

    return { profile, projects, skills, experience, education, hackathons, certifications };
}
