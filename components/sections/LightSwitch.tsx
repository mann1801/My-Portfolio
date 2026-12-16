import SplitWords from '@/components/site/SplitWords';

/**
 * The intermission. Scrolling past the middle of this section flips the theme
 * (see data-theme-flip in Runtime); the buddy becomes the switch that does it.
 */
export default function LightSwitch() {
    return (
        <section data-section="education-skills" data-scene="switch" data-scene-side="right" data-theme-flip className="stage !min-h-[130svh]" aria-labelledby="switch-title">
            <div className="shell">
                <div className="stage-col" data-content>
                    <p className="eyebrow mb-4" data-reveal>Intermission</p>
                    <h2 id="switch-title" aria-label="Lights off." className="display text-[clamp(3rem,8vw,7.5rem)]">
                        <SplitWords text="Lights off." />
                    </h2>
                    <p className="mt-6 max-w-md text-lg text-muted" data-reveal style={{ '--d': 2 } as React.CSSProperties}>
                        That was the daylight tour. The things I&rsquo;ve built look better in the dark, so keep scrolling and the buddy will get the switch.
                    </p>
                </div>
            </div>
        </section>
    );
}
