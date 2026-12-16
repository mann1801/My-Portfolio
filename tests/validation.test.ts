import { describe, expect, it } from 'vitest';
import {
    contactSchema, educationSchema, fieldErrors, loginSchema, profileSchema, projectSchema, skillSchema,
} from '@/lib/validation';

const validProject = {
    title: 'AI Car Part Chat Bot',
    description: 'A chatbot.',
    tech_stack: ['Flask', 'Redis'],
    architecture_overview: 'WhatsApp -> Flask',
    github_link: '',
    live_link: 'https://example.com/demo',
    featured: true,
};

describe('projectSchema', () => {
    it('accepts a valid project and normalises empty links to null', () => {
        const parsed = projectSchema.parse(validProject);
        expect(parsed.github_link).toBeNull();
        expect(parsed.live_link).toBe('https://example.com/demo');
    });

    it('drops fields that are not part of the schema', () => {
        const parsed = projectSchema.parse({ ...validProject, id: 'forged', createdAt: '2020-01-01' });
        expect(parsed).not.toHaveProperty('id');
        expect(parsed).not.toHaveProperty('createdAt');
    });

    it('rejects links that are not http(s)', () => {
        expect(projectSchema.safeParse({ ...validProject, live_link: 'javascript:alert(1)' }).success).toBe(false);
    });

    it('rejects a missing title and reports the field', () => {
        const result = projectSchema.safeParse({ ...validProject, title: '   ' });
        expect(result.success).toBe(false);
        if (!result.success) expect(fieldErrors(result.error)).toHaveProperty('title');
    });
});

describe('skillSchema', () => {
    it('coerces a numeric string and enforces the 1 to 100 range', () => {
        expect(skillSchema.parse({ category: 'Tools', name: 'Next.js', proficiency: '85' }).proficiency).toBe(85);
        expect(skillSchema.safeParse({ category: 'Tools', name: 'Next.js', proficiency: 0 }).success).toBe(false);
        expect(skillSchema.safeParse({ category: 'Tools', name: 'Next.js', proficiency: 101 }).success).toBe(false);
    });
});

describe('educationSchema', () => {
    const base = { degree: 'B.Tech', institution: 'LJ University', period: '2023 – 2027', status: 'Semester 6', gpa: 8.7, maxGpa: 10 };

    it('accepts a GPA up to the maximum', () => {
        expect(educationSchema.safeParse(base).success).toBe(true);
        expect(educationSchema.safeParse({ ...base, gpa: 10 }).success).toBe(true);
    });

    it('rejects a GPA above the maximum', () => {
        expect(educationSchema.safeParse({ ...base, gpa: 10.5 }).success).toBe(false);
    });
});

describe('profileSchema', () => {
    const base = {
        name: 'Mann Soni', heroRoles: ['an AI Engineer'], tagline: 'Engineer', availabilityText: 'Available',
        availabilityVisible: true, aboutParagraphs: ['Hello.'], focusAreas: ['Python'], contactIntro: 'Say hi.',
        email: 'someone@example.com', phone: '+91 0000000000', githubUrl: 'https://github.com/someone',
        linkedinUrl: 'https://www.linkedin.com/in/someone', location: 'Ahmedabad, India', cvUrl: '/cv.pdf',
        seoTitle: 'Title', seoDescription: 'Description',
    };

    it('accepts a site-relative or absolute CV link', () => {
        expect(profileSchema.safeParse(base).success).toBe(true);
        expect(profileSchema.safeParse({ ...base, cvUrl: 'https://example.com/cv.pdf' }).success).toBe(true);
    });

    it('rejects protocol-relative and script CV links', () => {
        expect(profileSchema.safeParse({ ...base, cvUrl: '//evil.example/cv.pdf' }).success).toBe(false);
        expect(profileSchema.safeParse({ ...base, cvUrl: 'javascript:alert(1)' }).success).toBe(false);
    });

    it('requires at least one about paragraph', () => {
        expect(profileSchema.safeParse({ ...base, aboutParagraphs: [] }).success).toBe(false);
    });
});

describe('contactSchema and loginSchema', () => {
    it('accepts a normal message', () => {
        expect(contactSchema.safeParse({ name: 'A', email: 'a@example.com', message: 'Hello' }).success).toBe(true);
    });

    it('rejects a bad email and an over-long message', () => {
        expect(contactSchema.safeParse({ name: 'A', email: 'not-an-email', message: 'Hello' }).success).toBe(false);
        expect(contactSchema.safeParse({ name: 'A', email: 'a@example.com', message: 'x'.repeat(4001) }).success).toBe(false);
    });

    it('requires both login fields', () => {
        expect(loginSchema.safeParse({ email: 'a@example.com', password: '' }).success).toBe(false);
        expect(loginSchema.safeParse({ email: 'a@example.com' }).success).toBe(false);
    });
});
