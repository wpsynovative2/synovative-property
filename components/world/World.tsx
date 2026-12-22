"use client";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Bloom, EffectComposer, N8AO, ToneMapping, Vignette } from "@react-three/postprocessing";
import { ToneMappingMode } from "postprocessing";
import { Suspense, useCallback, useEffect, useMemo, useRef } from "react";
import { ACESFilmicToneMapping, NoToneMapping, PCFShadowMap } from "three";
import { useRoute } from "@/lib/route";
import { isDark } from "@/lib/light";
import { useApp } from "@/lib/store";
import { City } from "./City";
import { cleanPass } from "./clean";
import { FloorPlate } from "./FloorPlate";
import { preload } from "./homeLook";
import { Lighting } from "./Lighting";
import { PinDriver, Pins } from "./Pins";
import { Rig } from "./Rig";
import { Routes } from "./Routes";
import { Site } from "./Site";
import { Tower } from "./Tower";

if (process.env.NODE_ENV !== "production") void import("./dev");

function Quality() {
  const quality = useApp((s) => s.quality), hour = useApp((s) => s.hour);
  const { gl } = useThree();
  const clean = useMemo(() => cleanPass(), []);
  useEffect(() => () => clean.dispose(), [clean]);
  useEffect(() => { gl.toneMapping = quality ? NoToneMapping : ACESFilmicToneMapping; }, [quality, gl]);
  if (!quality) return null;
  return (
    <EffectComposer multisampling={quality > 1 ? 4 : 2}>
      {quality > 1 ? <N8AO halfRes aoRadius={9} distanceFalloff={1} intensity={2.2} color="#1a1410" /> : <></>}
      <primitive object={clean} />
      <Bloom mipmapBlur intensity={isDark(hour) ? 0.75 : 0.32} luminanceThreshold={0.92} luminanceSmoothing={0.3} radius={0.72} />
      <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
      <Vignette eskil={false} offset={0.24} darkness={0.26} />
    </EffectComposer>
  );
}

/** Watches real frame times once everything has loaded, and settles on the best look this device can hold. */
function Governor() {
  const g = useRef({ t: 0, n: 0, wait: 3, good: 0, max: 2, fixed: false });
  useEffect(() => {
    const q = new URLSearchParams(window.location.search).get("quality");
    if (q && /^[012]$/.test(q)) { g.current.fixed = true; useApp.getState().set({ quality: Number(q) as 0 | 1 | 2 }); }
  }, []);
  useFrame((_, dt) => {
    const s = useApp.getState(), k = g.current;
    if (k.fixed || !s.ready || !s.skyReady || document.hidden) return;
    if (k.wait > 0) { k.wait -= Math.min(dt, 0.1); return; }
    if (dt > 0.4) return; // a single long pause is loading, not a slow device
    k.t += dt; k.n++;
    if (k.t < 1.6) return;
    const fps = k.n / k.t; k.t = 0; k.n = 0;
    if (fps < 27 && s.quality > 0) { k.max = s.quality - 1; k.good = 0; k.wait = 1.5; s.set({ quality: k.max as 0 | 1 }); }
    else if (fps > 54 && s.quality < k.max) { if (++k.good > 1) { k.good = 0; k.wait = 1.5; s.set({ quality: (s.quality + 1) as 1 | 2 }); } }
    else k.good = 0;
  });
  return null;
}

/** The one 3D scene behind every screen. It stays mounted while screens change on top of it. */
export function World() {
  const route = useRoute(), set = useApp((s) => s.set), started = useApp((s) => s.started), aerial = useApp((s) => s.mapView === "aerial"), paused = useApp((s) => s.full || s.still);
  const sharp = useApp((s) => [0.8, 1.15, 1.75][s.quality]);
  const choosing = started && route.section === "residences";
  useEffect(() => { if (choosing) preload(); }, [choosing]);
  const ready = useCallback(() => set({ ready: true }), [set]);
  return (
    <>
    <Canvas
      className="!fixed inset-0 touch-none" flat shadows={{ type: PCFShadowMap }} dpr={Math.min(window.devicePixelRatio || 1, sharp)} frameloop={paused ? "never" : "always"}
      gl={{ antialias: true, powerPreference: "high-performance", stencil: false }}
      camera={{ fov: 30, near: 5, far: 9000, position: [-900, 500, 900] }}
    >
      <Governor />
      <Lighting />
      <Rig />
      <Site />
      <Suspense fallback={null}>
        <Tower interactive={started} />
        <City onReady={ready} />
      </Suspense>
      {route.section === "residences" && route.floor && <FloorPlate level={route.floor} />}
      {route.section === "location" && aerial && <Routes />}
      <PinDriver />
      <Quality />
    </Canvas>
    <Pins />
    </>
  );
}
