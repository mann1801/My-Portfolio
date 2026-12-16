'use client';

import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Bloom, ChromaticAberration, EffectComposer, Noise, Vignette } from '@react-three/postprocessing';
import { BlendFunction, type BloomEffect, type ChromaticAberrationEffect, type VignetteEffect } from 'postprocessing';
import { Vector2 } from 'three';
import { rig } from '@/components/scene/rig';
import { scene } from '@/lib/scene/store';

const NO_OFFSET = new Vector2(0, 0);

/**
 * Screen-space finishing, kept deliberately light so the cubes stay sharp.
 *
 * There is no depth of field: it is computed at reduced resolution and
 * softened the whole frame. Bloom only catches the brightest pixels and adds
 * a narrow halo on top of the untouched image, and only in the dark half (on
 * the cream background it would wash out the frame).
 */
export default function Effects({ cinematic, multisampling }: { cinematic: boolean; multisampling: number }) {
    const bloom = useRef<BloomEffect>(null);
    const vignette = useRef<VignetteEffect>(null);
    const aberration = useRef<ChromaticAberrationEffect>(null);

    useFrame(() => {
        if (bloom.current) bloom.current.intensity = rig.theme * 0.38;
        if (vignette.current) vignette.current.darkness = 0.2 + rig.theme * 0.45;
        if (aberration.current) {
            // A brief colour smear while scrolling fast; exactly zero at rest so
            // a still frame is never softened.
            const speed = Math.abs(scene.velocity);
            const smear = scene.reducedMotion || speed < 0.6 ? 0 : Math.min(0.0035, (speed - 0.6) * 0.0011);
            aberration.current.offset.set(smear, smear * 0.6);
        }
    });

    return (
        <EffectComposer multisampling={multisampling}>
            <Bloom ref={bloom} intensity={0} luminanceThreshold={0.72} luminanceSmoothing={0.2} mipmapBlur radius={0.55} />
            {cinematic ? <ChromaticAberration ref={aberration} offset={NO_OFFSET} radialModulation modulationOffset={0.3} /> : <></>}
            <Noise blendFunction={BlendFunction.OVERLAY} opacity={0.05} />
            <Vignette ref={vignette} offset={0.3} darkness={0.2} />
        </EffectComposer>
    );
}
