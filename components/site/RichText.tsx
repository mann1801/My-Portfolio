import { parseDescription, parseEmphasis } from '@/lib/content';

interface RichTextProps {
    text: string;
    /** Show every line as a bullet point, even without bullet characters. */
    linesAsPoints?: boolean;
    className?: string;
}

/** Renders admin-edited text: paragraphs, bullet lists and **emphasis**. */
export default function RichText({ text, linesAsPoints = false, className = '' }: RichTextProps) {
    const blocks = parseDescription(text);
    const allPlain = blocks.every((block) => block.type === 'paragraph');
    const inline = (line: string) =>
        parseEmphasis(line).map((span, index) =>
            span.strong ? <strong key={index} className="font-semibold text-ink">{span.text}</strong> : <span key={index}>{span.text}</span>);

    if (linesAsPoints && allPlain && blocks.length > 1) {
        return (
            <ul className={`points ${className}`}>
                {blocks.map((block, index) => <li key={index}>{inline(block.lines[0])}</li>)}
            </ul>
        );
    }

    return (
        <div className={`grid gap-4 ${className}`}>
            {blocks.map((block, index) =>
                block.type === 'list' ? (
                    <ul key={index} className="points">
                        {block.lines.map((line, lineIndex) => <li key={lineIndex}>{inline(line)}</li>)}
                    </ul>
                ) : (
                    <p key={index}>{inline(block.lines[0])}</p>
                ))}
        </div>
    );
}
