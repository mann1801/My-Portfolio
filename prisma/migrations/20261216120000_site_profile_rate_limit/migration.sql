-- Additive only: creates two new tables and seeds one row. Existing tables are
-- untouched, so the previous version of the site keeps working against the
-- same database while this branch is in preview.

-- CreateTable
CREATE TABLE "SiteProfile" (
    "id" TEXT NOT NULL DEFAULT 'site',
    "name" TEXT NOT NULL,
    "heroRoles" TEXT[],
    "tagline" TEXT NOT NULL,
    "availabilityText" TEXT NOT NULL,
    "availabilityVisible" BOOLEAN NOT NULL DEFAULT true,
    "aboutParagraphs" TEXT[],
    "focusAreas" TEXT[],
    "contactIntro" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "githubUrl" TEXT NOT NULL,
    "linkedinUrl" TEXT NOT NULL,
    "location" TEXT NOT NULL,
    "cvUrl" TEXT NOT NULL DEFAULT '/Mann_Soni_CV.pdf',
    "seoTitle" TEXT NOT NULL,
    "seoDescription" TEXT NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SiteProfile_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "SiteProfile_singleton" CHECK ("id" = 'site')
);

-- CreateTable
CREATE TABLE "RateLimit" (
    "key" TEXT NOT NULL,
    "windowStart" TIMESTAMPTZ(3) NOT NULL,
    "count" INTEGER NOT NULL,

    CONSTRAINT "RateLimit_pkey" PRIMARY KEY ("key")
);

-- Carry over the content that was hardcoded in Hero.tsx, About.tsx,
-- Contact.tsx and Footer.tsx so nothing is lost. **text** marks emphasis.
INSERT INTO "SiteProfile" (
    "id", "name", "heroRoles", "tagline", "availabilityText", "availabilityVisible",
    "aboutParagraphs", "focusAreas", "contactIntro", "email", "phone",
    "githubUrl", "linkedinUrl", "location", "cvUrl", "seoTitle", "seoDescription", "updatedAt"
) VALUES (
    'site',
    'Mann Soni',
    ARRAY['an AI Engineer', 'a Full-Stack Dev'],
    'AI Systems Engineer | MERN Stack Developer | ML & Automation Enthusiast',
    'Available for New Opportunities',
    true,
    ARRAY[
        'I am a Semester 6 Computer Science student at LJ University (GPA: 8.7/10) with a profound passion for building intelligent, full-stack architectures. I don''t just build tutorial projects; I engineer real **AI systems**, **machine learning pipelines**, and robust **backend architectures**.',
        'My expertise lies in the **MERN Stack** combined with extensive experience in automation and AI. I thrive on architecting multimodal AI pipelines—integrating Large Language Models, Vision OCR, Redis queues for asynchronous processing, and complex webhook integrations like WhatsApp APIs.',
        'Whether it''s deploying a generative AI chatbot or engineering a Tinder-style swipe matchmaking engine, my goal is to deliver production-grade scalable applications with a modern, high-end feel.'
    ],
    ARRAY['MERN Stack', 'PostgreSQL', 'Redis & RQ', 'LLM Integrations', 'WhatsApp APIs', 'Python', 'React', 'Next.js'],
    'Interested in collaboration or have a project in mind? Feel free to reach out. I''m always open to discussing new opportunities, especially in AI and full-stack development.',
    'mannsoni181@gmail.com',
    '+91 7861909355',
    'https://github.com/mann1801',
    'https://www.linkedin.com/in/mannsoni181',
    'Ahmedabad, India',
    '/Mann_Soni_CV.pdf',
    'Mann Soni | AI Systems Engineer & MERN Stack Developer',
    'Portfolio of Mann Soni, Semester 6 CS student at LJ University. Specializing in AI systems, ML pipelines, and production-grade backend architectures.',
    CURRENT_TIMESTAMP
) ON CONFLICT ("id") DO NOTHING;
