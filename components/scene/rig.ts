import { Color, Euler, Quaternion, Vector3 } from 'three';
import { clamp01, easeInOutCubic, stageAnchor } from '@/lib/scene/path';
import { shapePose, SLOT } from '@/lib/scene/shapes';
import { darkSignal, scene } from '@/lib/scene/store';

/**
 * Per-frame values derived once (by RigDriver) and read by every part of the
 * scene, so the buddy, camera, lights and props always agree on where the
 * journey currently is.
 */
export const rig = {
    /** Smoothed stage position (see scene.position). */
    position: 0,
    from: 0,
    to: 0,
    /** Linear and eased progress from `from` to `to`. */
    t: 0,
    ease: 0,
    /** 1 when resting on a stage, 0 in the middle of a flight. */
    settle: 1,
    /** 0 = light half, 1 = dark half, smoothed. */
    theme: 0,
    time: 0,
    /** Smoothed pointer, used for the buddy's gaze and camera parallax. */
    lookX: 0,
    lookY: 0,
    /** Extra turn from dragging the buddy. */
    dragYaw: 0,
    dragVelocity: 0,
    /** Lever position of the light switch: 0 = on (up), 1 = off (down). */
    switchBlend: 0,
    /** 0 while the loader is centred on screen, 1 once the hero layout applies. */
    introMix: 0,
    intro: {
        active: false,
        fromKey: 'scatter',
        toKey: 'buddy',
        t: 0,
    },
    /** Paper-plane reaction to the contact form: seconds since launch / shake, or -1. */
    launchAge: -1,
    shakeAge: -1,
    /** Scale applied to every cube; dips briefly when reduced motion swaps shapes. */
    pop: 1,
    /** World-space centre of the buddy this frame. */
    focus: new Vector3(),
    palette: Array.from({ length: 6 }, () => new Color()),
};

/** Top of the platform under each stage, relative to its anchor. */
export const PLATFORM_TOP = -1.95;

const LIGHT_PALETTE: Record<number, string> = {
    [SLOT.BODY]: '#d9682b',
    [SLOT.DARK]: '#1b1612',
    [SLOT.LIGHT]: '#f2d6ae',
    [SLOT.DEEP]: '#a8431a',
    [SLOT.HOT]: '#f0a03c',
    [SLOT.PAPER]: '#fbf8f2',
};

const DARK_PALETTE: Record<number, string> = {
    [SLOT.BODY]: '#ff7a33',
    [SLOT.DARK]: '#150c07',
    [SLOT.LIGHT]: '#c79a63',
    [SLOT.DEEP]: '#d94f16',
    [SLOT.HOT]: '#ffb347',
    [SLOT.PAPER]: '#ecd2a6',
};

const lightColors = Object.values(LIGHT_PALETTE).map((hex) => new Color(hex));
const darkColors = Object.values(DARK_PALETTE).map((hex) => new Color(hex));

export function updatePalette(theme: number) {
    for (let slot = 0; slot < rig.palette.length; slot++) {
        rig.palette[slot].copy(lightColors[slot]).lerp(darkColors[slot], theme);
    }
}

/** The shape shown on stage `index`, resolving stateful shapes such as the light switch. */
export function stageShapeKey(index: number): string {
    const stage = scene.stages[index];
    if (!stage) return 'buddy';
    if (stage.shape === 'switch') return darkSignal.get() ? 'switchOff' : 'switchOn';
    return stage.shape;
}

export function isSwitchStage(index: number): boolean {
    return scene.stages[index]?.shape === 'switch';
}

export interface StageTransform {
    position: Vector3;
    quaternion: Quaternion;
    size: number;
}

export function createStageTransform(): StageTransform {
    return { position: new Vector3(), quaternion: new Quaternion(), size: 1 };
}

const euler = new Euler();

/** How long the paper plane takes to fly away and come back after a sent message. */
const LAUNCH_SECONDS = 3.2;

/**
 * Where and how a shape sits on its stage this frame: anchor, resting pose,
 * idle float, slow spin, gaze towards the pointer and one-off reactions.
 */
export function writeStageTransform(index: number, key: string, out: StageTransform): StageTransform {
    const anchor = stageAnchor(index);
    const pose = shapePose(key);
    const still = scene.reducedMotion;

    let x = anchor.x;
    let y = anchor.y + (still ? 0 : Math.sin(rig.time * 1.3 + index * 1.7) * 0.09);
    let z = anchor.z;
    let pitch = pose.rotation[0];
    let yaw = pose.rotation[1] + anchor.yaw + rig.dragYaw + (still ? 0 : pose.spin * rig.time);
    let roll = pose.rotation[2] + (still ? 0 : Math.sin(rig.time * 0.9 + index) * 0.03);

    if (pose.alive) {
        yaw += rig.lookX * 0.55;
        pitch -= rig.lookY * 0.32;
    }

    if (key === 'plane') {
        if (rig.launchAge >= 0 && rig.launchAge < LAUNCH_SECONDS) {
            // Fly off up and to the side, then glide back in from the other side.
            const p = rig.launchAge / LAUNCH_SECONDS;
            const out01 = easeInOutCubic(clamp01(p / 0.45));
            const back01 = easeInOutCubic(clamp01((p - 0.55) / 0.45));
            const away = out01 - back01;
            const direction = p < 0.5 ? 1 : -1;
            x += direction * away * 13;
            y += away * 5;
            z -= away * 6;
            roll += away * 0.5 * direction;
            pitch -= away * 0.3;
        }
        if (rig.shakeAge >= 0 && rig.shakeAge < 0.7) {
            const decay = 1 - rig.shakeAge / 0.7;
            yaw += Math.sin(rig.shakeAge * 38) * 0.35 * decay;
        }
    }

    out.position.set(x, y, z);
    out.quaternion.setFromEuler(euler.set(pitch, yaw, roll, 'YXZ'));
    out.size = pose.size;
    return out;
}

/** Decomposes rig.position into the stage pair and eased progress used everywhere. */
export function updateJourney() {
    const last = Math.max(0, scene.stages.length - 1);
    const position = Math.min(last, Math.max(0, rig.position));
    rig.from = Math.min(last, Math.floor(position));
    rig.to = Math.min(last, rig.from + 1);
    rig.t = rig.from === rig.to ? 0 : position - rig.from;
    rig.ease = easeInOutCubic(rig.t);
    rig.settle = Math.abs(rig.t - 0.5) * 2;
}
