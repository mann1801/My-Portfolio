import { describe, expect, it } from 'vitest';
import { groupBy, initialsWord, parseDescription, parseEmphasis, parseFlow } from '@/lib/content';

describe('parseFlow', () => {
    it('splits steps on arrows and trims them', () => {
        expect(parseFlow('WhatsApp -> Flask Webhook->Redis Queue')).toEqual(['WhatsApp', 'Flask Webhook', 'Redis Queue']);
    });

    it('drops empty steps and handles missing input', () => {
        expect(parseFlow('A -> -> B ->')).toEqual(['A', 'B']);
        expect(parseFlow(null)).toEqual([]);
        expect(parseFlow('')).toEqual([]);
    });
});

describe('parseDescription', () => {
    it('keeps a single paragraph intact', () => {
        expect(parseDescription('One long paragraph.')).toEqual([{ type: 'paragraph', lines: ['One long paragraph.'] }]);
    });

    it('treats each plain line as its own paragraph', () => {
        expect(parseDescription('First.\nSecond.')).toEqual([
            { type: 'paragraph', lines: ['First.'] },
            { type: 'paragraph', lines: ['Second.'] },
        ]);
    });

    it('joins wrapped lines back onto their bullet', () => {
        const text = '– Built a visitor system with QR-based\ncheck-in/check-out.\n– Integrated biometric devices.';
        expect(parseDescription(text)).toEqual([
            { type: 'list', lines: ['Built a visitor system with QR-based check-in/check-out.', 'Integrated biometric devices.'] },
        ]);
    });

    it('does not mistake a hyphenated word for a bullet', () => {
        expect(parseDescription('Tinder-style matching')[0].type).toBe('paragraph');
    });
});

describe('parseEmphasis', () => {
    it('marks text between double asterisks as strong', () => {
        expect(parseEmphasis('real **AI systems** and more')).toEqual([
            { text: 'real ', strong: false },
            { text: 'AI systems', strong: true },
            { text: ' and more', strong: false },
        ]);
    });

    it('leaves unbalanced markers as literal text', () => {
        expect(parseEmphasis('2 ** 3 is 8')).toEqual([{ text: '2 ** 3 is 8', strong: false }]);
    });
});

describe('groupBy', () => {
    it('groups items and preserves first-seen order', () => {
        const groups = groupBy([{ c: 'b', n: 1 }, { c: 'a', n: 2 }, { c: 'b', n: 3 }], (item) => item.c);
        expect(groups.map((group) => group.key)).toEqual(['b', 'a']);
        expect(groups[0].items.map((item) => item.n)).toEqual([1, 3]);
    });
});

describe('initialsWord', () => {
    it('returns the first name in capitals', () => {
        expect(initialsWord('Mann Soni')).toBe('MANN');
    });

    it('strips anything that is not a letter and limits the length', () => {
        expect(initialsWord('  jean-luc picard')).toBe('JEANLU');
        expect(initialsWord('')).toBe('');
    });
});
