import { describe, expect, it } from 'vitest';
import { canSpell, wordBitmap } from '@/lib/scene/font';
import { buildShape, clampFlowSteps, isKnownShape, pipelineNodes } from '@/lib/scene/shapes';
import { stagePosition, type StageInfo } from '@/lib/scene/store';
import { compileShape, EMPTY } from '@/lib/scene/voxelize';

const SHAPES = [
    'buddy', 'wave', 'bubble', 'laptop', 'cap', 'switchOn', 'switchOff', 'rocket', 'trophy', 'plane',
    'pipeline:2', 'pipeline:6', 'pipeline:8', 'text:MANN',
];

describe('shape compilation', () => {
    it.each([720, 380])('compiles every shape to exactly %i cubes', (count) => {
        for (const key of SHAPES) {
            const shape = buildShape(key, count);
            expect(shape.positions.length, key).toBe(count * 3);
            expect(shape.colors.length, key).toBe(count);
            expect(shape.visible.length, key).toBe(count);
            expect(shape.filled, key).toBeGreaterThan(count * 0.3);
            expect(shape.filled, key).toBeLessThanOrEqual(count);
            // Every cube, drawn or spare, must sit inside the unit shape space.
            for (const value of shape.positions) expect(Math.abs(value)).toBeLessThanOrEqual(1);
        }
    });

    it('parks spare cubes at an existing position with visibility off', () => {
        const shape = compileShape((x, y, z) => (Math.abs(x) < 0.2 && Math.abs(y) < 0.2 && Math.abs(z) < 0.2 ? 0 : EMPTY), 5000);
        expect(shape.filled).toBeLessThan(5000);
        expect(shape.visible[shape.filled - 1]).toBe(1);
        expect(shape.visible[shape.filled]).toBe(0);
    });

    it('survives an empty shape without throwing', () => {
        const shape = compileShape(() => EMPTY, 10);
        expect(shape.filled).toBe(0);
        expect(Array.from(shape.visible)).toEqual(new Array(10).fill(0));
    });

    it('rejects a non-positive cube count', () => {
        expect(() => compileShape(() => 0, 0)).toThrow();
    });

    it('recognises parameterised shape keys', () => {
        expect(isKnownShape('pipeline:6')).toBe(true);
        expect(isKnownShape('text:MANN')).toBe(true);
        expect(isKnownShape('dragon')).toBe(false);
    });
});

describe('pipeline', () => {
    it('clamps the number of steps to what the shape can show', () => {
        expect(clampFlowSteps(1)).toBe(2);
        expect(clampFlowSteps(6)).toBe(6);
        expect(clampFlowSteps(40)).toBe(8);
        expect(clampFlowSteps(Number.NaN)).toBe(2);
    });

    it('places one node per step, rising left to right', () => {
        const nodes = pipelineNodes(5);
        expect(nodes).toHaveLength(5);
        for (let i = 1; i < nodes.length; i++) {
            expect(nodes[i][0]).toBeGreaterThan(nodes[i - 1][0]);
            expect(nodes[i][1]).toBeGreaterThan(nodes[i - 1][1]);
        }
    });
});

describe('loader font', () => {
    it('can spell plain capitals only', () => {
        expect(canSpell('MANN')).toBe(true);
        expect(canSpell('')).toBe(false);
        expect(canSpell('M4NN')).toBe(false);
    });

    it('lays letters out with a one-pixel gap', () => {
        const { width, height, rows } = wordBitmap('MA');
        expect(width).toBe(11);
        expect(height).toBe(7);
        expect(rows.every((row) => row.length === 11)).toBe(true);
    });
});

describe('stagePosition', () => {
    const stage = (top: number, bottom: number): StageInfo => ({ shape: 'buddy', side: 0, lift: 0, top, bottom, sectionId: '' });
    const stages = [stage(0, 1000), stage(1000, 2000), stage(2000, 3000)];
    const viewport = 800;
    // Travel between stages happens in a 680px window (0.85 viewports) centred on each boundary.
    const at = (focus: number) => stagePosition(stages, focus - viewport / 2, viewport).position;

    it('rests on the first stage until the travel window opens', () => {
        expect(at(400)).toBe(0);
        expect(at(660)).toBe(0);
    });

    it('is halfway at the boundary and fully arrived after the window', () => {
        expect(at(1000)).toBeCloseTo(0.5, 5);
        expect(at(1340)).toBeCloseTo(1, 5);
        expect(at(1500)).toBe(1);
    });

    it('never runs past the last stage', () => {
        expect(at(2900)).toBe(2);
        expect(at(99999)).toBe(2);
    });

    it('increases monotonically with scroll', () => {
        let previous = -1;
        for (let focus = 0; focus <= 3200; focus += 40) {
            const position = at(focus);
            expect(position).toBeGreaterThanOrEqual(previous);
            previous = position;
        }
    });

    it('shortens the travel window for a short stage so windows never overlap', () => {
        const short = [stage(0, 1000), stage(1000, 1200), stage(1200, 2200)];
        const position = (focus: number) => stagePosition(short, focus - viewport / 2, viewport).position;
        expect(position(1100)).toBe(1); // resting on the 200px stage at its centre
    });

    it('handles a page with no stages', () => {
        expect(stagePosition([], 500, viewport)).toEqual({ position: 0, local: 0 });
    });
});
