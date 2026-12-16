'use client';

import { useEffect, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import {
    Bloom, ChromaticAberration, DepthOfField, EffectComposer, Noise, Vignette,
} from '@react-three/postprocessing';
import {
    BlendFunction, type BloomEffect, type ChromaticAberrationEffect, type DepthOfFieldEffect, type VignetteEffect,
} from 'postprocessing';
import { Vector2 } from 'three';
import { rig } from '@/components/scene/rig';
import { scene } from '@/lib/scene/store';

const NO_OFFSET = new Vector2(0, 0);

/**
 * Screen-space finishing. Bloom and vignette only come up in the dark half
 * (on the cream background bloom would wash out the whole frame). The
 * cinematic passes are optional because they are the first thing to drop when
 * a device struggles.
 */
export default function Effects({ cinematic }: { cinematic: boolean }) {
    const bloom = useRef<BloomEffect>(null);
    const vignette = useRef<VignetteEffect>(null);
    const aberration = useRef<ChromaticAberrationEffect>(null);
    const depthOfField = useRef<DepthOfFieldEffect>(null);

    useEffect(() => {
        // Keep the buddy in focus wherever it flies.
        if (depthOfField.current) depthOfField.current.target = rig.focus;
    }, [cinematic]);

    useFrame(() => {
        if (bloom.current) bloom.current.intensity = rig.theme * 0.65;
        if (vignette.current) vignette.current.darkness = 0.25 + rig.theme * 0.5;
        if (aberration.current) {
            // A brief colour smear proportional to scroll speed.
            const smear = scene.reducedMotion ? 0 : Math.min(0.0045, Math.abs(scene.velocity) * 0.0011);
            aberration.current.offset.set(smear, smear * 0.6);
        }
    });

    return (
        <EffectComposer multisampling={cinematic ? 4 : 0}>
            {cinematic ? <DepthOfField ref={depthOfField} focusRange={8} bokehScale={1.5} resolutionScale={0.5} /> : <></>}
            <Bloom ref={bloom} intensity={0} luminanceThreshold={0.5} luminanceSmoothing={0.35} mipmapBlur radius={0.7} />
            {cinematic ? <ChromaticAberration ref={aberration} offset={NO_OFFSET} radialModulation modulationOffset={0.25} /> : <></>}
            <Noise blendFunction={BlendFunction.OVERLAY} opacity={0.07} />
            <Vignette ref={vignette} offset={0.32} darkness={0.25} />
        </EffectComposer>
    );
}
