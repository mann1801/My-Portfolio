import { z } from 'zod';

const text = (max: number) => z.string().trim().min(1, 'Required').max(max);
const year = z.coerce.number().int().min(1990).max(2100);

/** Empty string, null or undefined become null; anything else must be an http(s) URL. */
const optionalUrl = z
    .union([z.literal(''), z.null(), z.undefined(), z.url({ protocol: /^https?$/ }).max(500)])
    .transform((value) => (value ? value : null));

/** An absolute http(s) URL, or a path on this site such as /Mann_Soni_CV.pdf. */
const urlOrPath = z
    .string()
    .trim()
    .max(500)
    .refine((value) => /^\/[^/]/.test(value) || /^https?:\/\//.test(value), 'Must be a URL or a path starting with /');

const stringList = (maxItems: number, maxLength: number) =>
    z.array(z.string().trim().min(1).max(maxLength)).max(maxItems);

export const projectSchema = z.object({
    title: text(160),
    description: text(4000),
    tech_stack: stringList(30, 60),
    architecture_overview: z
        .union([z.string().trim().max(600), z.null(), z.undefined()])
        .transform((value) => (value ? value : null)),
    github_link: optionalUrl,
    live_link: optionalUrl,
    featured: z.boolean().default(false),
});

export const skillSchema = z.object({
    category: text(60),
    name: text(80),
    proficiency: z.coerce.number().int().min(1).max(100),
});

export const educationSchema = z
    .object({
        degree: text(160),
        institution: text(160),
        period: text(80),
        gpa: z.coerce.number().min(0).max(100),
        maxGpa: z.coerce.number().positive().max(100),
        status: text(160),
    })
    .refine((value) => value.gpa <= value.maxGpa, { path: ['gpa'], message: 'GPA cannot exceed the maximum' });

export const experienceSchema = z.object({
    role: text(160),
    company: text(160),
    duration: text(80),
    description: text(4000),
});

export const hackathonSchema = z.object({
    name: text(160),
    description: text(400),
    role: text(120),
    year,
});

export const certificationSchema = z.object({
    name: text(200),
    issuer: text(120),
    year,
});

export const profileSchema = z.object({
    name: text(80),
    heroRoles: stringList(8, 60),
    tagline: text(200),
    availabilityText: text(80),
    availabilityVisible: z.boolean(),
    aboutParagraphs: stringList(8, 1500).min(1, 'Add at least one paragraph'),
    focusAreas: stringList(24, 40),
    contactIntro: text(600),
    email: z.email().max(200),
    phone: text(40),
    githubUrl: z.url({ protocol: /^https?$/ }).max(300),
    linkedinUrl: z.url({ protocol: /^https?$/ }).max(300),
    location: text(120),
    cvUrl: urlOrPath,
    seoTitle: text(120),
    seoDescription: text(300),
});

export const loginSchema = z.object({
    email: z.email().max(200),
    password: z.string().min(1).max(200),
});

export const contactSchema = z.object({
    name: text(100),
    email: z.email().max(200),
    message: text(4000),
    // Honeypot: real visitors never see or fill this field.
    website: z.string().max(200).optional(),
});

export const idSchema = z.string().min(1).max(64);

export type ProfileInput = z.infer<typeof profileSchema>;

/** Flattens a zod error into { field: message } for API responses. */
export function fieldErrors(error: z.ZodError): Record<string, string> {
    const out: Record<string, string> = {};
    for (const issue of error.issues) {
        const key = issue.path.join('.') || 'form';
        if (!(key in out)) out[key] = issue.message;
    }
    return out;
}
