import SplitWords from '@/components/site/SplitWords';

interface SectionHeadingProps {
    /** Two-digit position in the journey, e.g. "02". */
    index: string;
    label: string;
    title: string;
    id: string;
}

export default function SectionHeading({ index, label, title, id }: SectionHeadingProps) {
    return (
        <header className="mb-8 lg:mb-10">
            <p className="eyebrow mb-4 flex items-center gap-3" data-reveal>
                <span className="text-accent-text">{index}</span>
                <span className="h-px w-8 bg-line" aria-hidden />
                {label}
            </p>
            <h2 id={id} aria-label={title} className="display text-[clamp(2.4rem,5.6vw,5rem)]">
                <SplitWords text={title} />
            </h2>
        </header>
    );
}
