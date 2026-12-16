/**
 * Pure helpers that turn free-text fields edited in the admin panel into
 * structures the UI can render. Kept free of React so they are easy to test.
 */

/** "A -> B -> C" becomes ["A", "B", "C"]. Empty steps are dropped. */
export function parseFlow(overview: string | null | undefined): string[] {
    if (!overview) return [];
    return overview
        .split('->')
        .map((step) => step.trim())
        .filter(Boolean);
}

export interface TextBlock {
    type: 'paragraph' | 'list';
    lines: string[];
}

const BULLET = /^\s*[–—\-•*]\s+/;

/**
 * Splits a description into paragraphs and bullet lists.
 *
 * Text pasted from a PDF often wraps mid-sentence, so inside a bulleted
 * block a line that does not start with a bullet continues the previous
 * item. In plain text each line break starts a new paragraph.
 */
export function parseDescription(text: string): TextBlock[] {
    const lines = text.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
    const hasBullets = lines.some((line) => BULLET.test(line));
    const blocks: TextBlock[] = [];

    for (const line of lines) {
        const last = blocks[blocks.length - 1];
        if (BULLET.test(line)) {
            const item = line.replace(BULLET, '');
            if (last?.type === 'list') last.lines.push(item);
            else blocks.push({ type: 'list', lines: [item] });
        } else if (hasBullets && last?.type === 'list') {
            last.lines[last.lines.length - 1] += ` ${line}`;
        } else {
            blocks.push({ type: 'paragraph', lines: [line] });
        }
    }
    return blocks;
}

export interface TextSpan {
    text: string;
    strong: boolean;
}

/** Splits "plain **bold** plain" into spans. Unbalanced markers stay literal. */
export function parseEmphasis(text: string): TextSpan[] {
    const parts = text.split('**');
    if (parts.length % 2 === 0) return [{ text, strong: false }];
    return parts
        .map((part, index) => ({ text: part, strong: index % 2 === 1 }))
        .filter((span) => span.text.length > 0);
}

/** Groups items by a key while preserving first-seen order of the groups. */
export function groupBy<T>(items: T[], keyOf: (item: T) => string): { key: string; items: T[] }[] {
    const groups = new Map<string, T[]>();
    for (const item of items) {
        const key = keyOf(item);
        const bucket = groups.get(key);
        if (bucket) bucket.push(item);
        else groups.set(key, [item]);
    }
    return Array.from(groups, ([key, grouped]) => ({ key, items: grouped }));
}

/** First name in upper case, restricted to letters, for the voxel loader. */
export function initialsWord(name: string, maxLength = 6): string {
    const first = name.trim().split(/\s+/)[0] ?? '';
    const letters = first.toUpperCase().replace(/[^A-Z]/g, '');
    return letters.slice(0, maxLength);
}
