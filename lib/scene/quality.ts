/**
 * Rendering tiers. The scene starts on the best tier the device is likely to
 * manage and only steps down if the measured frame rate stays low.
 */
export type Tier = 'high' | 'medium' | 'low' | 'minimal';

export interface TierSettings {
    /** Cubes the buddy is made of. Fixed for the lifetime of the scene. */
    cubes: number;
    /**
     * Upper limit on the canvas pixel ratio. The canvas renders at the
     * display's own pixel ratio up to this cap: rendering below it makes the
     * browser upscale the image, which is what makes a 3D scene look soft.
     */
    maxPixelRatio: number;
    shadows: boolean;
    shadowMapSize: number;
    /** Bloom, grain and vignette. */
    postprocessing: boolean;
    /** MSAA samples used by the post-processing pipeline. */
    multisampling: number;
    /** Chromatic smear on fast scrolls. */
    cinematic: boolean;
}

export const TIERS: Record<Tier, TierSettings> = {
    // 4x MSAA at native density: more samples cost frames without a visible gain on a Retina display.
    high: { cubes: 720, maxPixelRatio: 3, shadows: true, shadowMapSize: 2048, postprocessing: true, multisampling: 4, cinematic: true },
    medium: { cubes: 720, maxPixelRatio: 2, shadows: true, shadowMapSize: 2048, postprocessing: true, multisampling: 4, cinematic: false },
    // Phones: native resolution, but none of the full-screen passes.
    low: { cubes: 380, maxPixelRatio: 3, shadows: false, shadowMapSize: 1024, postprocessing: false, multisampling: 0, cinematic: false },
    // Last resort for devices that still cannot hold their frame rate.
    minimal: { cubes: 380, maxPixelRatio: 1.5, shadows: false, shadowMapSize: 1024, postprocessing: false, multisampling: 0, cinematic: false },
};

const ORDER: Tier[] = ['high', 'medium', 'low', 'minimal'];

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
