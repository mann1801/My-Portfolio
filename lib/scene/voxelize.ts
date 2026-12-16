/**
 * Turns an implicit shape into a fixed number of cube positions.
 *
 * Every shape the buddy can take is described by a function over the unit
 * cube [-1, 1]^3 that says "is this point inside, and what colour is it".
 * Compiling samples that function on a grid and keeps exactly `count` cubes,
 * so any shape can morph into any other: cube i of one shape simply flies to
 * the position of cube i in the next.
 */

/** Palette slot for a voxel, or EMPTY when the point is outside the shape. */
export type ShapeFn = (x: number, y: number, z: number) => number;

export const EMPTY = -1;

export interface CompiledShape {
    /** xyz triples in shape space ([-1, 1] on each axis). */
    positions: Float32Array;
    /** Palette slot per cube. */
    colors: Uint8Array;
    /** 1 when the cube is drawn, 0 for spare cubes parked at zero scale. */
    visible: Uint8Array;
    /** Edge length of one voxel in shape space. */
    cube: number;
    /** Grid resolution that was chosen. */
    resolution: number;
    /** Number of visible cubes. */
    filled: number;
}

const MIN_RESOLUTION = 5;
const MAX_RESOLUTION = 40;

interface Sampled {
    surface: number[];
    interior: number[];
    grid: Int8Array;
}

function sample(fn: ShapeFn, res: number): Sampled {
    const grid = new Int8Array(res * res * res);
    const step = 2 / res;
    let index = 0;
    for (let k = 0; k < res; k++) {
        const z = -1 + (k + 0.5) * step;
        for (let j = 0; j < res; j++) {
            const y = -1 + (j + 0.5) * step;
            for (let i = 0; i < res; i++) {
                const x = -1 + (i + 0.5) * step;
                grid[index++] = fn(x, y, z);
            }
        }
    }

    const surface: number[] = [];
    const interior: number[] = [];
    const filled = (i: number, j: number, k: number) =>
        i >= 0 && j >= 0 && k >= 0 && i < res && j < res && k < res && grid[i + res * (j + res * k)] !== EMPTY;

    for (let k = 0; k < res; k++) {
        for (let j = 0; j < res; j++) {
            for (let i = 0; i < res; i++) {
                const cell = i + res * (j + res * k);
                if (grid[cell] === EMPTY) continue;
                const buried =
                    filled(i - 1, j, k) && filled(i + 1, j, k) &&
                    filled(i, j - 1, k) && filled(i, j + 1, k) &&
                    filled(i, j, k - 1) && filled(i, j, k + 1);
                (buried ? interior : surface).push(cell);
            }
        }
    }
    return { surface, interior, grid };
}

/**
 * Compiles `fn` into exactly `count` cubes.
 *
 * The grid resolution is the finest one whose surface still fits in `count`
 * cubes, so detail scales with the cube budget (fewer cubes on phones simply
 * means a coarser buddy). Spare cubes fill the interior first, where they are
 * hidden, and any that remain are parked at zero scale.
 */
export function compileShape(fn: ShapeFn, count: number): CompiledShape {
    if (count <= 0) throw new Error('compileShape: count must be positive');

    // Find the finest grid whose surface fits. The surface count grows with
    // resolution, so a binary search needs about six samplings instead of one
    // per candidate resolution.
    let chosen: Sampled | null = null;
    let resolution = MIN_RESOLUTION;
    let low = MIN_RESOLUTION;
    let high = MAX_RESOLUTION;
    while (low <= high) {
        const mid = (low + high) >> 1;
        const candidate = sample(fn, mid);
        if (candidate.surface.length <= count) {
            if (candidate.surface.length > 0) {
                chosen = candidate;
                resolution = mid;
            }
            low = mid + 1;
        } else {
            high = mid - 1;
        }
    }
    if (!chosen) {
        // Either the shape is empty or it does not fit even at the coarsest
        // grid; fall back to the coarsest sampling and truncate.
        chosen = sample(fn, MIN_RESOLUTION);
        resolution = MIN_RESOLUTION;
    }

    const step = 2 / resolution;
    const cells = chosen.surface.slice(0, count);
    for (const cell of chosen.interior) {
        if (cells.length >= count) break;
        cells.push(cell);
    }
    const filled = cells.length;

    const centre = (cell: number): [number, number, number] => {
        const i = cell % resolution;
        const j = Math.floor(cell / resolution) % resolution;
        const k = Math.floor(cell / (resolution * resolution));
        return [-1 + (i + 0.5) * step, -1 + (j + 0.5) * step, -1 + (k + 0.5) * step];
    };

    // Order cubes bottom-to-top and around the vertical axis. Using the same
    // ordering for every shape keeps a morph coherent: low cubes travel to
    // low positions instead of every cube crossing the whole figure.
    const ordered = cells
        .map((cell) => {
            const [x, y, z] = centre(cell);
            return { cell, x, y, z, key: Math.round(y / step) * 10 + Math.atan2(z, x) / Math.PI };
        })
        .sort((a, b) => a.key - b.key);

    const positions = new Float32Array(count * 3);
    const colors = new Uint8Array(count);
    const visible = new Uint8Array(count);

    for (let n = 0; n < count; n++) {
        // Spare cubes reuse the position of a real one so they emerge from
        // (and vanish into) the body rather than from empty space.
        const source = filled > 0 ? ordered[n < filled ? n : (n * 7919) % filled] : null;
        positions[n * 3] = source ? source.x : 0;
        positions[n * 3 + 1] = source ? source.y : 0;
        positions[n * 3 + 2] = source ? source.z : 0;
        colors[n] = source ? chosen.grid[source.cell] : 0;
        visible[n] = n < filled ? 1 : 0;
    }

    return { positions, colors, visible, cube: step, resolution, filled };
}
