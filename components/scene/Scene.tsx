'use client';

import { useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { PerformanceMonitor } from '@react-three/drei';
import Buddy from '@/components/scene/Buddy';
import { Atmosphere, CameraRig, RigDriver } from '@/components/scene/Drivers';
import Effects from '@/components/scene/Effects';
import Skyline, { type SkylineSkill } from '@/components/scene/Skyline';
import { Debris, FlowPackets, PaperSheets, Particles, StageSets } from '@/components/scene/World';
import { lowerTier, TIERS, type Tier } from '@/lib/scene/quality';

interface SceneProps {
    initialTier: Tier;
    /** First name in capitals, spelled out in cubes by the loader. */
    word: string;
    skills: SkylineSkill[];
}

export default function Scene({ initialTier, word, skills }: SceneProps) {
    // The cube count is fixed at mount; later tier changes only switch effects.
    const [cubes] = useState(() => TIERS[initialTier].cubes);
    const [tier, setTier] = useState<Tier>(initialTier);
    const settings = TIERS[tier];

    return (
        <Canvas
            flat
            shadows={settings.shadows ? 'percentage' : false}
            dpr={[1, settings.maxPixelRatio]}
            camera={{ fov: 32, near: 0.5, far: 160, position: [0, 0.5, 11.5] }}
            gl={{ antialias: !settings.postprocessing, powerPreference: 'high-performance' }}
            // The canvas sits behind the page; pointer input is read from the window instead.
            style={{ pointerEvents: 'none' }}
            aria-hidden
        >
            <PerformanceMonitor flipflops={2} onDecline={() => setTier((current) => lowerTier(current))} />
            <RigDriver word={word} />
            <CameraRig />
            <Atmosphere shadows={settings.shadows} shadowMapSize={settings.shadowMapSize} />
            <Buddy count={cubes} reflection />
            <FlowPackets />
            <StageSets />
            <Skyline skills={skills} />
            <PaperSheets />
            <Debris />
            <Particles />
            {settings.postprocessing && <Effects cinematic={settings.cinematic} multisampling={settings.multisampling} />}
        </Canvas>
    );
}
