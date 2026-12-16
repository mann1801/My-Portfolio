import { wordBitmap } from '@/lib/scene/font';
import { compileShape, EMPTY, type CompiledShape, type ShapeFn } from '@/lib/scene/voxelize';

/**
 * Palette slots. Shapes only name a slot; the actual colour depends on the
 * theme (matte clay in the light half, glowing embers in the dark half).
 */
export const SLOT = { BODY: 0, DARK: 1, LIGHT: 2, DEEP: 3, HOT: 4, PAPER: 5 } as const;
const { BODY, DARK, LIGHT, DEEP, HOT, PAPER } = SLOT;

/*
 * Coordinates: x right, y up, z towards the viewer, each in [-1, 1].
 * Features are kept at least ~0.16 thick so they survive the coarse grid
 * used on phones (see compileShape).
 */

const inRoundBox = (
    x: number, y: number, z: number,
    cx: number, cy: number, cz: number,
    hx: number, hy: number, hz: number, r: number,
) => {
    const qx = Math.max(Math.abs(x - cx) - (hx - r), 0);
    const qy = Math.max(Math.abs(y - cy) - (hy - r), 0);
    const qz = Math.max(Math.abs(z - cz) - (hz - r), 0);
    return qx * qx + qy * qy + qz * qz <= r * r;
};

/** The buddy: a round-cornered creature with ears, stubby arms and feet. */
function buddy(waving: boolean): ShapeFn {
    return (x, y, z) => {
        const ax = Math.abs(x);
        const body = inRoundBox(x, y, z, 0, 0.02, 0, 0.6, 0.5, 0.46, 0.3);
        const ears = inRoundBox(ax, y, z, 0.36, 0.62, -0.02, 0.14, 0.17, 0.14, 0.08);
        const feet = inRoundBox(ax, y, z, 0.27, -0.6, 0.06, 0.16, 0.16, 0.22, 0.07);
        const raised = waving && x > 0;
        const arms = raised
            ? inRoundBox(x, y, z, 0.74, 0.3, 0.06, 0.12, 0.26, 0.15, 0.07)
            : inRoundBox(ax, y, z, 0.7, -0.1, 0.06, 0.12, 0.15, 0.15, 0.07);
        if (!body && !ears && !feet && !arms) return EMPTY;

        if (body && z > 0.24) {
            if (ax >= 0.165 && ax <= 0.335 && y >= -0.01 && y <= 0.25) {
                // A light pixel in the upper-left of each eye reads as a glint.
                const glint = y > 0.16 && (x > 0 ? x < 0.25 : x < -0.25);
                return glint ? PAPER : DARK;
            }
            if (ax >= 0.36 && ax <= 0.5 && y >= -0.15 && y <= -0.05) return DEEP; // cheeks
            if (ax <= 0.08 && y >= -0.135 && y <= -0.065) return DARK; // mouth
            const bx = x / 0.3;
            const by = (y + 0.36) / 0.13;
            if (bx * bx + by * by <= 1) return LIGHT; // belly
        }
        if (ears && y > 0.66) return DEEP;
        if (feet && !body) return DEEP;
        return BODY;
    };
}

/** Speech bubble with three typing dots. */
const bubble: ShapeFn = (x, y, z) => {
    const body = inRoundBox(x, y, z, 0, 0.14, 0, 0.82, 0.5, 0.2, 0.2);
    const tail = y <= -0.3 && y >= -0.78 && Math.abs(z) <= 0.14 && x >= -0.52 && x <= -0.52 + (y + 0.78) * 0.75;
    if (!body && !tail) return EMPTY;
    if (body && z > 0.02) {
        for (const dx of [-0.38, 0, 0.38]) {
            if ((x - dx) ** 2 + (y - 0.14) ** 2 <= 0.115 ** 2) return PAPER;
        }
    }
    return BODY;
};

/** Open laptop with lines of code on the screen. */
const laptop: ShapeFn = (x, y, z) => {
    const base = inRoundBox(x, y, z, 0, -0.5, 0.2, 0.8, 0.085, 0.46, 0.05);
    const zs = z + (y + 0.42) * 0.28; // the lid leans back as it rises
    const screen = inRoundBox(x, y, zs, 0, 0.1, -0.24, 0.8, 0.56, 0.085, 0.05);
    if (!base && !screen) return EMPTY;
    if (screen && zs > -0.24 && Math.abs(x) < 0.68 && Math.abs(y - 0.1) < 0.44) {
        const lineLengths = [0.62, 1.05, 0.8, 0.4];
        for (let row = 0; row < lineLengths.length; row++) {
            const lineY = 0.4 - row * 0.2;
            if (Math.abs(y - lineY) <= 0.05 && x > -0.58 && x < -0.58 + lineLengths[row]) {
                return row === 0 ? HOT : PAPER;
            }
        }
        return DARK;
    }
    if (base && y > -0.5 && Math.abs(x) < 0.66 && z > -0.14 && z < 0.5) return DEEP; // keyboard deck
    return BODY;
};

/** Graduation cap with a tassel. */
const cap: ShapeFn = (x, y, z) => {
    const r2 = x * x + z * z;
    const board = Math.abs(x) + Math.abs(z) <= 0.86 && y >= 0.16 && y <= 0.34;
    const skull = r2 <= 0.46 * 0.46 && y >= -0.3 && y < 0.16;
    const button = r2 <= 0.13 * 0.13 && y > 0.34 && y <= 0.48;
    const cord = y > 0.34 && y <= 0.46 && Math.abs(z) <= 0.07 && x >= 0 && x <= 0.9;
    const hang = Math.abs(x - 0.9) <= 0.07 && Math.abs(z) <= 0.07 && y <= 0.46 && y >= -0.22;
    const tuft = inRoundBox(x, y, z, 0.9, -0.34, 0, 0.1, 0.14, 0.1, 0.05);
    if (button || cord || hang || tuft) return HOT;
    if (board) return BODY;
    if (skull) return DEEP;
    return EMPTY;
};

/** Wall light switch. `on` is the lit, lever-up state. */
function lightSwitch(on: boolean): ShapeFn {
    const leverY = on ? 0.2 : -0.2;
    return (x, y, z) => {
        const plate = inRoundBox(x, y, z, 0, 0, -0.08, 0.52, 0.82, 0.1, 0.1);
        const lever = inRoundBox(x, y, z, 0, leverY, 0.14, 0.17, 0.24, 0.16, 0.06);
        if (!plate && !lever) return EMPTY;
        if (lever) return on ? HOT : BODY;
        if (z > -0.08) {
            if (Math.abs(x) < 0.27 && Math.abs(y) < 0.5) return DARK;
            if (x * x + (Math.abs(y) - 0.66) ** 2 <= 0.075 ** 2) return DEEP; // screws
        }
        return LIGHT;
    };
}

/** Rocket with four fins and a flame. */
const rocket: ShapeFn = (x, y, z) => {
    const r = Math.hypot(x, z);
    let hullRadius = -1;
    if (y > 0.4 && y <= 0.95) hullRadius = 0.32 * Math.pow(1 - (y - 0.4) / 0.55, 0.7);
    else if (y >= -0.5 && y <= 0.4) hullRadius = 0.32;
    const hull = hullRadius >= 0 && r <= hullRadius;

    const finReach = 0.32 + (-0.1 - y) * 0.62;
    const fin = y >= -0.72 && y <= -0.1 && (
        (Math.abs(z) <= 0.085 && Math.abs(x) <= finReach) || (Math.abs(x) <= 0.085 && Math.abs(z) <= finReach)
    );
    const nozzle = y < -0.5 && y >= -0.62 && r <= 0.22;
    const flameRadius = (0.2 * (y + 0.98)) / 0.36;
    const flame = y < -0.62 && y >= -0.98 && r <= flameRadius;

    if (!hull && !fin && !nozzle && !flame) return EMPTY;
    if (flame) return r <= flameRadius * 0.5 ? PAPER : HOT;
    if (nozzle) return DARK;
    if (hull) {
        if (y > 0.62) return DEEP;
        const porthole = x * x + (y - 0.12) ** 2;
        if (z > 0 && porthole <= 0.13 ** 2) return DARK;
        if (z > 0 && porthole <= 0.2 ** 2) return PAPER;
        if (y < -0.3 && y > -0.42) return PAPER;
        return BODY;
    }
    return DEEP;
};

/** Trophy cup with two handles on a stepped base. */
const trophy: ShapeFn = (x, y, z) => {
    const r = Math.hypot(x, z);
    if (y >= 0.02 && y <= 0.78) {
        const t = (y - 0.02) / 0.76;
        const outer = 0.2 + 0.36 * Math.pow(t, 0.6);
        const inner = y > 0.3 ? outer - 0.17 : -1; // hollow above the bowl floor
        if (r <= outer && r > inner) {
            if (z > 0 && ((Math.abs(x) <= 0.07 && Math.abs(y - 0.42) <= 0.17) || (Math.abs(x) <= 0.17 && Math.abs(y - 0.42) <= 0.07))) {
                return PAPER; // plus-shaped emblem
            }
            return y > 0.66 ? HOT : BODY;
        }
    }
    const handle = Math.hypot(Math.abs(x) - 0.56, y - 0.46);
    if (Math.abs(z) <= 0.085 && handle <= 0.27 && handle >= 0.11 && Math.abs(x) > 0.5) return BODY;
    if (y >= -0.4 && y < 0.02 && r <= 0.11 + (y < -0.25 ? (-0.25 - y) * 0.8 : 0)) return DEEP;
    if (y >= -0.62 && y < -0.4 && Math.abs(x) <= 0.42 && Math.abs(z) <= 0.34) return DEEP;
    if (y >= -0.8 && y < -0.62 && Math.abs(x) <= 0.54 && Math.abs(z) <= 0.44) return DARK;
    return EMPTY;
};

/** Paper plane, nose towards +x. */
const plane: ShapeFn = (x, y, z) => {
    if (x < -0.9 || x > 0.95) return EMPTY;
    const az = Math.abs(z);
    const halfSpan = (0.95 - x) * 0.42;
    const wingY = az * 0.3; // dihedral
    const wing = az <= halfSpan && Math.abs(y - wingY) <= 0.085;
    const keel = az <= 0.085 && y <= 0 && y >= -(0.95 - x) * 0.2;
    if (!wing && !keel) return EMPTY;
    if (az < 0.1) return DEEP; // centre fold and keel
    if (x < -0.72) return PAPER; // trailing edge
    return BODY;
};

const MIN_FLOW_STEPS = 2;
const MAX_FLOW_STEPS = 8;

export function clampFlowSteps(steps: number): number {
    if (!Number.isFinite(steps)) return MIN_FLOW_STEPS;
    return Math.min(MAX_FLOW_STEPS, Math.max(MIN_FLOW_STEPS, Math.round(steps)));
}

/** Node centres of a pipeline with `steps` stages, rising left to right. */
export function pipelineNodes(steps: number): [number, number, number][] {
    const n = clampFlowSteps(steps);
    return Array.from({ length: n }, (_, i) => {
        const t = i / (n - 1);
        return [-0.78 + 1.56 * t, -0.5 + t, Math.sin(t * Math.PI) * 0.25];
    });
}

/** Architecture flow: one platform per step, joined by thin connectors. */
function pipeline(steps: number): ShapeFn {
    const nodes = pipelineNodes(steps);
    const halfWidth = Math.min(0.2, 0.62 / nodes.length);
    return (x, y, z) => {
        for (let i = 0; i < nodes.length; i++) {
            const [nx, ny, nz] = nodes[i];
            if (inRoundBox(x, y, z, nx, ny, nz, halfWidth, 0.11, 0.2, 0.05)) {
                if (i === nodes.length - 1) return HOT;
                return y > ny + 0.02 ? PAPER : BODY;
            }
        }
        for (let i = 0; i < nodes.length - 1; i++) {
            const [ax, ay, az] = nodes[i];
            const [bx, by, bz] = nodes[i + 1];
            if (x <= ax + halfWidth || x >= bx - halfWidth) continue;
            const t = (x - ax) / (bx - ax);
            if (Math.abs(y - (ay + (by - ay) * t)) <= 0.06 && Math.abs(z - (az + (bz - az) * t)) <= 0.06) return DEEP;
        }
        return EMPTY;
    };
}

/**
 * Text is built directly from the pixel font rather than sampled, so strokes
 * keep a uniform width: each font pixel becomes k x k x depth cubes, with the
 * largest k that fits the cube budget.
 */
function compileText(word: string, count: number): CompiledShape {
    const { rows, width, height } = wordBitmap(word);
    const lit: [number, number][] = [];
    rows.forEach((row, r) => row.forEach((on, c) => on && lit.push([c, r])));

    let k = 1;
    let depth = 1;
    for (const [tryK, tryDepth] of [[3, 3], [3, 2], [2, 2], [2, 1], [1, 1]] as const) {
        if (lit.length * tryK * tryK * tryDepth <= count) {
            k = tryK;
            depth = tryDepth;
            break;
        }
    }

    const pixel = Math.min(1.9 / Math.max(width, 1), 1.1 / height);
    const cube = pixel / k;
    const cells: { x: number; y: number; z: number }[] = [];
    for (const [c, r] of lit) {
        for (let i = 0; i < k; i++) {
            for (let j = 0; j < k; j++) {
                for (let d = 0; d < depth; d++) {
                    cells.push({
                        x: (c - width / 2) * pixel + (i + 0.5) * cube,
                        y: (height / 2 - r) * pixel - (j + 0.5) * cube,
                        z: (d - (depth - 1) / 2) * cube,
                    });
                }
            }
        }
    }
    cells.sort((a, b) => a.x - b.x || a.y - b.y);

    const filled = Math.min(cells.length, count);
    const positions = new Float32Array(count * 3);
    const colors = new Uint8Array(count);
    const visible = new Uint8Array(count);
    for (let n = 0; n < count; n++) {
        const source = filled > 0 ? cells[n < filled ? n : (n * 7919) % filled] : { x: 0, y: 0, z: 0 };
        positions[n * 3] = source.x;
        positions[n * 3 + 1] = source.y;
        positions[n * 3 + 2] = source.z;
        colors[n] = BODY;
        visible[n] = n < filled ? 1 : 0;
    }
    return { positions, colors, visible, cube, resolution: Math.round(2 / cube), filled };
}

/** How a shape is posed in the world, independent of its voxels. */
export interface ShapePose {
    /** World-space half extent. */
    size: number;
    /** Resting rotation (Euler XYZ, radians). */
    rotation: [number, number, number];
    /** Continuous turn about the vertical axis, radians per second. */
    spin: number;
    /** Whether the shape has a face that blinks and follows the pointer. */
    alive: boolean;
}

const POSES: Record<string, ShapePose> = {
    buddy: { size: 1.55, rotation: [0, -0.28, 0], spin: 0, alive: true },
    wave: { size: 1.55, rotation: [0, 0, 0], spin: 0, alive: true },
    bubble: { size: 1.5, rotation: [0.05, -0.3, 0], spin: 0, alive: false },
    laptop: { size: 1.6, rotation: [0.12, -0.5, 0], spin: 0, alive: false },
    cap: { size: 1.55, rotation: [0.32, 0.5, 0], spin: 0.25, alive: false },
    switchOn: { size: 1.35, rotation: [0, -0.35, 0], spin: 0, alive: false },
    switchOff: { size: 1.35, rotation: [0, -0.35, 0], spin: 0, alive: false },
    rocket: { size: 1.8, rotation: [0, 0.4, 0.14], spin: 0.35, alive: false },
    pipeline: { size: 2.05, rotation: [0.18, -0.28, 0], spin: 0, alive: false },
    trophy: { size: 1.6, rotation: [0.08, -0.3, 0], spin: 0.4, alive: false },
    plane: { size: 1.7, rotation: [0.35, -0.75, 0.3], spin: 0, alive: false },
    text: { size: 2.7, rotation: [0, 0, 0], spin: 0, alive: false },
};

const FUNCTIONS: Record<string, ShapeFn> = {
    buddy: buddy(false),
    wave: buddy(true),
    bubble,
    laptop,
    cap,
    switchOn: lightSwitch(true),
    switchOff: lightSwitch(false),
    rocket,
    trophy,
    plane,
};

/** "pipeline:6" -> { name: "pipeline", arg: "6" }. */
export function parseShapeKey(key: string): { name: string; arg: string } {
    const [name, ...rest] = key.split(':');
    return { name, arg: rest.join(':') };
}

export function isKnownShape(key: string): boolean {
    const { name } = parseShapeKey(key);
    return name in POSES;
}

export function shapePose(key: string): ShapePose {
    return POSES[parseShapeKey(key).name] ?? POSES.buddy;
}

/** Compiles the shape named by `key` (e.g. "buddy", "pipeline:6", "text:MANN"). */
export function buildShape(key: string, count: number): CompiledShape {
    const { name, arg } = parseShapeKey(key);
    if (name === 'text') return compileText(arg, count);
    if (name === 'pipeline') return compileShape(pipeline(Number(arg)), count);
    return compileShape(FUNCTIONS[name] ?? FUNCTIONS.buddy, count);
}
