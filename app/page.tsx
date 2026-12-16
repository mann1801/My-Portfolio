import type { Metadata } from 'next';
import SceneMount from '@/components/scene/SceneMount';
import About from '@/components/sections/About';
import Achievements from '@/components/sections/Achievements';
import Contact from '@/components/sections/Contact';
import EducationSkills from '@/components/sections/EducationSkills';
import Experience from '@/components/sections/Experience';
import Footer from '@/components/sections/Footer';
import Hero from '@/components/sections/Hero';
import LightSwitch from '@/components/sections/LightSwitch';
import Projects from '@/components/sections/Projects';
import BuddyFallback from '@/components/site/BuddyFallback';
import CubeCursor from '@/components/site/CubeCursor';
import Loader from '@/components/site/Loader';
import Nav from '@/components/site/Nav';
import ProgressCubes from '@/components/site/ProgressCubes';
import Runtime from '@/components/site/Runtime';
import { XRayHud } from '@/components/site/XRay';
import { initialsWord } from '@/lib/content';
import { getPortfolioData, getSiteProfile } from '@/lib/data';

// The page is rendered once and served from cache. Every admin write calls
// revalidatePath('/'), so edits appear immediately; the hourly revalidation
// is only a safety net.
export const revalidate = 3600;

export async function generateMetadata(): Promise<Metadata> {
    const profile = await getSiteProfile();
    return {
        title: profile.seoTitle,
        description: profile.seoDescription,
        authors: [{ name: profile.name }],
        openGraph: { title: profile.seoTitle, description: profile.seoDescription, type: 'website' },
    };
}

export default async function Home() {
    const { profile, projects, skills, experience, education, hackathons, certifications } = await getPortfolioData();
    const firstName = profile.name.trim().split(/\s+/)[0] ?? '';

    // The buddy alternates sides from one stage to the next; carry that on
    // from the last project so the rhythm holds however many projects exist.
    const lastProjectSide = (projects.length - 1) % 2 === 0 ? 'left' : 'right';
    const achievementsSide = projects.length === 0 || lastProjectSide === 'right' ? 'left' : 'right';
    const contactSide = achievementsSide === 'left' ? 'right' : 'left';

    return (
        <>
            <SceneMount
                word={initialsWord(profile.name)}
                skills={skills.map(({ name, category, proficiency }) => ({ name, category, proficiency }))}
            />
            <BuddyFallback />
            <Loader firstName={firstName} />

            <div data-page>
                <a href="#about" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-ink focus:px-5 focus:py-3 focus:text-bg">
                    Skip to content
                </a>
                <Nav wordmark={firstName.toUpperCase()} />
                <ProgressCubes />

                <main className="relative z-10">
                    <Hero profile={profile} />
                    <About profile={profile} />
                    <Experience experience={experience} />
                    <EducationSkills education={education} skills={skills} />
                    <LightSwitch />
                    <Projects projects={projects} />
                    <Achievements certifications={certifications} hackathons={hackathons} side={achievementsSide} />
                    <Contact profile={profile} side={contactSide} />
                </main>
                <div className="relative z-10">
                    <Footer profile={profile} />
                </div>
            </div>

            <XRayHud />
            <CubeCursor />
            <Runtime />
        </>
    );
}
