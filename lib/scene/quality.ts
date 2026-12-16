/**
 * Rendering tiers. The scene starts on a tier guessed from the device and
 * steps down if the measured frame rate stays low.
 */
export type Tier = 'high' | 'medium' | 'low';

export interface TierSettings {
    /** Cubes the buddy is made of. Fixed for the lifetime of the scene. */
    cubes: number;
    maxPixelRatio: number;
    shadows: boolean;
    /** Bloom, grain and vignette. */
    postprocessing: boolean;
    /** Depth of field and chromatic smear, the most expensive passes. */
    cinematic: boolean;
}

export const TIERS: Record<Tier, TierSettings> = {
    high: { cubes: 720, maxPixelRatio: 1.75, shadows: true, postprocessing: true, cinematic: true },
    medium: { cubes: 720, maxPixelRatio: 1.5, shadows: true, postprocessing: true, cinematic: false },
    low: { cubes: 380, maxPixelRatio: 1.5, shadows: false, postprocessing: false, cinematic: false },
};

const ORDER: Tier[] = ['high', 'medium', 'low'];

export function lowerTier(tier: Tier): Tier {
    return ORDER[Math.min(ORDER.length - 1, ORDER.indexOf(tier) + 1)];
}

function supportsWebGL2(): boolean {
    try {
        const canvas = document.createElement('canvas');
        const context = canvas.getContext('webgl2');
        // Release the probe context straight away; browsers cap live contexts.
        context?.getExtension('WEBGL_lose_context')?.loseContext();
        return context !== null;
    } catch {
        return false;
    }
}

/** Returns the starting tier, or null when WebGL 2 is not available at all. */
export function detectTier(): Tier | null {
    if (!supportsWebGL2()) return null;

    const nav = navigator as Navigator & { deviceMemory?: number };
    const cores = nav.hardwareConcurrency ?? 4;
    const memory = nav.deviceMemory ?? 8;
    const coarse = window.matchMedia('(pointer: coarse)').matches;
    const narrow = window.innerWidth < 768;

    if (coarse || narrow || cores <= 2 || memory <= 2) return 'low';
    if (cores <= 4 || memory <= 4) return 'medium';
    return 'high';
}
