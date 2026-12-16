/**
 * The world is a descending column of stages. Each stage has an anchor (where
 * the buddy stands) and a viewing angle; the camera follows the same path as
 * the page scrolls, so moving between sections is a move through space.
 */

export interface Anchor {
    x: number;
    y: number;
    z: number;
    /** Angle around the vertical axis from which the camera views this stage. */
    yaw: number;
}

/** Vertical distance between consecutive stages, in world units. */
export const STAGE_DROP = 9;

export function stageAnchor(index: number): Anchor {
    return {
        x: Math.sin(index * 1.3) * 2.2,
        y: -index * STAGE_DROP,
        z: Math.cos(index * 0.9) * 1.6,
        yaw: Math.sin(index * 1.7 + 0.4) * 0.55,
    };
}

export const clamp01 = (value: number) => Math.min(1, Math.max(0, value));

export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

export const easeInOutCubic = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

export const smoothstep = (edge0: number, edge1: number, value: number) => {
    const t = clamp01((value - edge0) / (edge1 - edge0));
    return t * t * (3 - 2 * t);
};

/** Frame-rate independent exponential approach: returns the blend factor for `dt`. */
export const damp = (rate: number, dt: number) => 1 - Math.exp(-rate * dt);

/** Deterministic pseudo-random number in [0, 1) for a given integer seed. */
export function hash(seed: number): number {
    const value = Math.sin(seed * 127.1 + 311.7) * 43758.5453123;
    return value - Math.floor(value);
}
