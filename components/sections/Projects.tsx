import { FaExternalLinkAlt, FaGithub } from 'react-icons/fa';
import RichText from '@/components/site/RichText';
import SectionHeading from '@/components/site/SectionHeading';
import Tilt from '@/components/site/Tilt';
import { parseFlow } from '@/lib/content';
import type { ProjectData } from '@/lib/data';
import { clampFlowSteps } from '@/lib/scene/shapes';

const pad = (value: number) => String(value).padStart(2, '0');

export default function Projects({ projects }: { projects: ProjectData[] }) {
    if (projects.length === 0) return null;

    return (
        <section id="projects" data-section="projects" aria-labelledby="projects-title">
            <div data-scene="rocket" data-scene-side="right" className="stage">
                <div className="shell">
                    <div className="stage-col" data-content>
                        <SectionHeading index="04" label="Projects" title="Featured Projects" id="projects-title" />
                        <p className="max-w-lg text-lg text-muted" data-reveal>
                            {projects.length} {projects.length === 1 ? 'system' : 'systems'} I designed and shipped. For each one the buddy rebuilds itself into the architecture, and a request travels through it step by step.
                        </p>
                    </div>
                </div>
            </div>

            {projects.map((project, index) => {
                const flow = parseFlow(project.architecture_overview);
                // The buddy becomes a pipeline with one platform per step.
                const shape = flow.length >= 2 ? `pipeline:${clampFlowSteps(flow.length)}` : 'rocket';
                return (
                    <article
                        key={project.id}
                        data-scene={shape}
                        data-scene-side={index % 2 === 0 ? 'left' : 'right'}
                        className="stage"
                        aria-labelledby={`project-${project.id}`}
                    >
                        <div className="shell">
                            <div className="stage-col panel panel-desktop-bare" data-content>
                                <p className="eyebrow mb-4" data-reveal>
                                    <span className="text-accent-text">{pad(index + 1)}</span> / {pad(projects.length)}
                                </p>
                                <h3 id={`project-${project.id}`} className="display text-[clamp(2rem,4.4vw,4rem)]" data-reveal>
                                    {project.title}
                                </h3>

                                <RichText text={project.description} className="mt-6 text-lg leading-relaxed text-muted" />

                                <ul className="mt-6 flex flex-wrap gap-2" aria-label="Technology used" data-reveal>
                                    {project.tech_stack.map((tech) => <li key={tech} className="chip">{tech}</li>)}
                                </ul>

                                {flow.length > 0 && (
                                    <Tilt className="mt-7">
                                        <div className="card p-5" data-reveal>
                                            <h4 className="eyebrow mb-4">Architecture Flow</h4>
                                            <ol className="flex flex-wrap items-center gap-y-3">
                                                {flow.map((step, stepIndex) => (
                                                    <li key={`${step}-${stepIndex}`} className="flex items-center">
                                                        {stepIndex > 0 && (
                                                            <span className="flow-link mx-1.5 !w-7 !flex-none" style={{ '--i': stepIndex } as React.CSSProperties} aria-hidden />
                                                        )}
                                                        <span className={`chip ${stepIndex === flow.length - 1 ? 'border-accent' : ''}`}>{step}</span>
                                                    </li>
                                                ))}
                                            </ol>
                                        </div>
                                    </Tilt>
                                )}

                                {(project.github_link || project.live_link) && (
                                    <div className="mt-7 flex flex-wrap gap-x-7 gap-y-3" data-reveal>
                                        {project.github_link && (
                                            <a href={project.github_link} target="_blank" rel="noopener noreferrer" className="link inline-flex items-center gap-2">
                                                <FaGithub aria-hidden /> Source<span className="sr-only"> for {project.title} (opens in a new tab)</span>
                                            </a>
                                        )}
                                        {project.live_link && (
                                            <a href={project.live_link} target="_blank" rel="noopener noreferrer" className="link inline-flex items-center gap-2">
                                                <FaExternalLinkAlt aria-hidden /> Live demo<span className="sr-only"> of {project.title} (opens in a new tab)</span>
                                            </a>
                                        )}
                                    </div>
                                )}
                            </div>
                        </div>
                    </article>
                );
            })}
        </section>
    );
}
