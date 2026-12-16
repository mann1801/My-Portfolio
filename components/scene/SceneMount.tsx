'use client';

import { Component, useEffect, useSyncExternalStore, type ReactNode } from 'react';
import dynamic from 'next/dynamic';
import type { SkylineSkill } from '@/components/scene/Skyline';
import { detectTier, type Tier } from '@/lib/scene/quality';
import { introSignal, sceneStatusSignal } from '@/lib/scene/store';

// three.js and the scene are a separate chunk, fetched only on devices that can render them.
const Scene = dynamic(() => import('@/components/scene/Scene'), { ssr: false });

function markUnavailable() {
    sceneStatusSignal.set('unavailable');
    introSignal.set('done');
}

/** If WebGL fails at runtime (lost context, driver bug) the page carries on without the scene. */
class SceneBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
    state = { failed: false };

    static getDerivedStateFromError() {
        return { failed: true };
    }

    componentDidCatch(error: unknown) {
        console.error('[scene] disabled after a rendering error', error);
        markUnavailable();
    }

    render() {
        return this.state.failed ? null : this.props.children;
    }
}

interface SceneMountProps {
    word: string;
    skills: SkylineSkill[];
}

/** "unknown" on the server and during hydration, then the detected tier or "none". */
type Detected = Tier | 'none' | 'unknown';

let detected: Detected = 'unknown';
const subscribe = () => () => undefined;
const getServerSnapshot = (): Detected => 'unknown';
const getClientSnapshot = (): Detected => {
    // Probing creates a WebGL context, so do it once and remember the answer.
    if (detected === 'unknown') detected = detectTier() ?? 'none';
    return detected;
};

export default function SceneMount({ word, skills }: SceneMountProps) {
    // The device can only be inspected in the browser. Reading it as an
    // external store keeps the server and hydration renders identical (nothing)
    // and then renders the scene without a state update inside an effect.
    const tier = useSyncExternalStore(subscribe, getClientSnapshot, getServerSnapshot);

    useEffect(() => {
        if (tier === 'none') markUnavailable();
    }, [tier]);

    if (tier === 'none' || tier === 'unknown') return null;
    return (
        <div className="pointer-events-none fixed inset-0 z-0" aria-hidden>
            <SceneBoundary>
                <Scene initialTier={tier} word={word} skills={skills} />
            </SceneBoundary>
        </div>
    );
}
