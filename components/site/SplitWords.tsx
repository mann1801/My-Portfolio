/**
 * Splits text into words that rise into place one after another when the
 * element scrolls into view. Pure markup: the animation is CSS, triggered by
 * the reveal observer in Runtime.
 *
 * The per-word spans are hidden from assistive technology, so the element
 * that contains this (a heading) must carry the full text as its aria-label.
 * That way the text exists once in the document and is read as one phrase.
 */
export default function SplitWords({ text, className }: { text: string; className?: string }) {
    const words = text.split(/\s+/).filter(Boolean);
    return (
        <span data-reveal="words" className={className} aria-hidden>
            {words.map((word, index) => (
                <span key={`${word}-${index}`}>
                    <span className="word">
                        <span style={{ '--w': index } as React.CSSProperties}>{word}</span>
                    </span>
                    {index < words.length - 1 ? ' ' : ''}
                </span>
            ))}
        </span>
    );
}
