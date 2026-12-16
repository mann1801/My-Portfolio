import { useSyncExternalStore } from 'react';

/**
 * Shared state between the DOM and the WebGL scene.
 *
 * There are two kinds of state here, kept deliberately separate:
 *
 *  - `scene` is a plain mutable object read inside the render loop. Scroll
 *    and pointer change every frame; routing them through React state would
 *    re-render the page 60 times a second.
 *  - signals are small observable values for the few things the DOM needs to
 *    react to (theme, loader phase, x-ray mode, hovered skill).
 */

export type Side = -1 | 0 | 1;

export interface StageInfo {
    /** Shape key, e.g. "buddy", "pipeline:6". */
    shape: string;
    /** Which side of the viewport the buddy occupies: -1 left, 0 centre, 1 right. */
    side: Side;
    /** Document-space extent of the element, in pixels. */
    top: number;
    bottom: number;
    /** 0..1: how far the buddy is raised towards the top of the viewport. */
    lift: number;
    /** Id of the page section this stage belongs to (used by navigation). */
    sectionId: string;
}

export const scene = {
    stages: [] as StageInfo[],
    /** Continuous stage position: 2.5 means halfway between stage 2 and 3. */
    position: 0,
    /** 0..1 progress through the stage nearest to the viewport centre. */
    local: 0,
    scrollY: 0,
    /** Smoothed scroll speed in viewport heights per second. */
    velocity: 0,
    viewportWidth: 1,
    viewportHeight: 1,
    /** Pointer in normalised device coordinates (-1..1, y up). */
    pointerX: 0,
    pointerY: 0,
    /** Timestamp (ms) of the last pointer movement, 0 if never. */
    pointerMovedAt: 0,
    finePointer: false,
    /** True while the pointer is over page content rather than open scene. */
    pointerOverContent: false,
    reducedMotion: false,
    /** Requests the buddy handles on its next frame. */
    burstRequested: false,
    dragDelta: 0,
    /** Buddy centre and radius in CSS pixels, written by the scene each frame. */
    buddyScreenX: 0,
    buddyScreenY: 0,
    buddyScreenRadius: 0,
    /** Live numbers for the x-ray HUD. */
    stats: { fps: 0, cubes: 0, drawCalls: 0, triangles: 0, shape: '' },
};

/** Fraction of the viewport height over which the buddy travels between two stages. */
const TRANSITION_VIEWPORTS = 0.85;

/**
 * Maps a scroll offset to a continuous stage position.
 *
 * The buddy rests on a stage for most of its height and travels to the next
 * one in a window centred on the boundary between them. The window is a fixed
 * distance in pixels (capped by the height of the shorter neighbour), so the
 * flight feels the same no matter how tall a section's content is.
 */
export function stagePosition(stages: StageInfo[], scrollY: number, viewportHeight: number): { position: number; local: number } {
    if (stages.length === 0) return { position: 0, local: 0 };
    const focus = scrollY + viewportHeight * 0.5;

    let position = 0;
    for (let k = 0; k < stages.length - 1; k++) {
        const current = stages[k];
        const next = stages[k + 1];
        const boundary = (current.bottom + next.top) / 2;
        const shortest = Math.min(current.bottom - current.top, next.bottom - next.top);
        const span = Math.max(1, Math.min(viewportHeight * TRANSITION_VIEWPORTS, shortest * 0.8));
        const start = boundary - span / 2;
        if (focus <= start) break;
        position = k + Math.min(1, (focus - start) / span);
    }

    const nearest = stages[Math.min(stages.length - 1, Math.round(position))];
    const height = Math.max(1, nearest.bottom - nearest.top);
    const local = Math.min(1, Math.max(0, (focus - nearest.top) / height));
    return { position, local };
}

/** Minimal observable value with a React hook. */
function createSignal<T>(initial: T) {
    let value = initial;
    const listeners = new Set<() => void>();
    return {
        get: () => value,
        set(next: T) {
            if (Object.is(next, value)) return;
            value = next;
            listeners.forEach((listener) => listener());
        },
        subscribe(listener: () => void) {
            listeners.add(listener);
            return () => {
                listeners.delete(listener);
            };
        },
    };
}

type Signal<T> = ReturnType<typeof createSignal<T>>;

export function useSignal<T>(signal: Signal<T>): T {
    return useSyncExternalStore(signal.subscribe, signal.get, signal.get);
}

/** True once the page has scrolled past the light switch. */
export const darkSignal = createSignal(false);

/** Changes whenever the list of stages (their shapes or order) changes. */
export const stageLayoutSignal = createSignal('');

/** Id of the page section currently at the centre of the viewport. */
export const activeSectionSignal = createSignal('');

export type IntroPhase = 'waiting' | 'playing' | 'done';
/** Loader state: waiting for WebGL, playing the assemble animation, or finished. */
export const introSignal = createSignal<IntroPhase>('waiting');

export type SceneStatus = 'pending' | 'ready' | 'unavailable';
/** Whether the WebGL scene is running, still loading, or not available on this device. */
export const sceneStatusSignal = createSignal<SceneStatus>('pending');

export const xraySignal = createSignal(false);

/** Name of the skill under the pointer, in the list or in the 3D skyline. */
export const hoveredSkillSignal = createSignal<string | null>(null);

export interface ContactEvent {
    kind: 'success' | 'error';
    /** Increments on every event so repeated outcomes still trigger a reaction. */
    stamp: number;
}
export const contactSignal = createSignal<ContactEvent | null>(null);
