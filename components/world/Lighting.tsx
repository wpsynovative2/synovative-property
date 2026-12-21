"use client";
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import { DirectionalLight, FogExp2, HemisphereLight, Mesh, PMREMGenerator, Scene, SphereGeometry, type WebGLRenderTarget } from "three";
import { lightAt, skyMix } from "@/lib/light";
import { useApp } from "@/lib/store";
import { U, light, yOf } from "./shared";
import { ambient, loadSky, mixHaze, skyMaterial, skyU } from "./sky";

/** Sun, sky, haze and reflections, all driven by the hour in the store. */
export function Lighting() {
  const { gl, scene } = useThree();
  const quality = useApp((s) => s.quality);
  const sun = useRef<DirectionalLight>(null), hemi = useRef<HemisphereLight>(null), dome = useRef<Mesh>(null);
  const cur = useRef(-1), last = useRef({ h: -9, t: 0, open: -1, cut: -1, near: false }), dirty = useRef(true), shown = useRef([false, false, false]);
  const sky = useMemo(() => skyMaterial(false), []);
  const kit = useMemo(() => { const s = new Scene(); s.add(new Mesh(new SphereGeometry(10, 48, 32), skyMaterial(true))); return { s, p: new PMREMGenerator(gl) }; }, [gl]);
  const rt = useRef<WebGLRenderTarget | null>(null);
  useEffect(() => { scene.fog = new FogExp2("#cccccc", 0.0003); gl.shadowMap.autoUpdate = false; return () => { scene.fog = null; rt.current?.dispose(); kit.p.dispose(); }; }, [scene, gl, kit]);
  useEffect(() => loadSky([1, 0, 2], (i) => { shown.current[i] = true; dirty.current = true; if (i === 1) useApp.getState().set({ skyReady: true }); }), []);
  useEffect(() => { dirty.current = true; }, [quality]);

  /** one wide shadow map for the city; when a floor is open it closes in on that floor, so furniture throws crisp shadows */
  const aim = (near: boolean) => {
    const s = sun.current!, y = near ? yOf(U.uCut.value) : 0, r = near ? 130 : 640, c = s.shadow.camera;
    last.current.near = near;
    s.target.position.set(0, y, 0); s.target.updateMatrixWorld();
    s.position.copy(light.dir).multiplyScalar(1500); s.position.y += y;
    if (c.right !== r) { c.left = c.bottom = -r; c.right = c.top = r; c.near = 200; c.far = 3200; c.updateProjectionMatrix(); s.shadow.normalBias = near ? 0.06 : 0.9; }
    gl.shadowMap.needsUpdate = true;
  };

  useFrame((st, dt) => {
    const goal = useApp.getState().hour, L = last.current;
    if (cur.current < 0) cur.current = goal;
    cur.current += (goal - cur.current) * (1 - Math.exp(-dt * 3.2));
    if (Math.abs(goal - cur.current) < 0.002) cur.current = goal;
    const h = cur.current;
    dome.current?.position.copy(st.camera.position);
    // the air clears as you climb, so the map stays crisp
    // near the ground the photo of the city starts a few streets away; from high up the modelled city has to run to the horizon
    const far = st.camera.position.length(), up = Math.min(Math.max((st.camera.position.y - 230) / 330, 0), 1), high = up * up * (3 - 2 * up);
    const low = 600 + Math.max(far - 420, 0) * 1.25, wide = 1750 + Math.max(far - 700, 0) * 2.4;
    U.uHigh.value = high; U.uReach.value = low + (wide - low) * high;
    U.uEdge.value.set(U.uReach.value * (0.8 + 0.15 * high), U.uReach.value * (1 + 0.5 * high));
    if (scene.fog) (scene.fog as FogExp2).density = (0.00042 - 0.00015 * high) * light.haze * Math.min(1, 620 / Math.max(far, 1));
    if (dirty.current || Math.abs(h - L.h) > 0.0005) {
      lightAt(h, light);
      // a picture that is still loading is covered by the one that is there
      const w = skyMix(h).map((v, i) => (shown.current[i] ? v : 0)) as [number, number, number], sum = w[0] + w[1] + w[2];
      if (sum < 0.01) w[1] = 1; else for (let i = 0; i < 3; i++) w[i] /= sum;
      skyU.pW.value.set(...w); skyU.dir.value.copy(light.dir); skyU.sun.value.set(light.sun.r, light.sun.g, light.sun.b).multiplyScalar(light.sunUp);
      mixHaze(w, quality === 0);
      sun.current!.color.copy(light.sun); sun.current!.intensity = light.sunI * light.exp;
      hemi.current!.color.copy(light.sky); hemi.current!.groundColor.copy(light.ground); hemi.current!.intensity = light.hemi * light.exp;
      U.uLit.value = light.lit; ambient.value = light.amb; U.uDay.value = 1 - light.lit * 0.88; U.uSky.value.copy(light.sky); U.uSunCol.value.copy(light.sun); U.uSunDir.value.copy(light.dir);
      L.t += dt;
      if (dirty.current || L.t > 0.12 || h === goal || !rt.current) {
        L.t = 0; dirty.current = false;
        const next = kit.p.fromScene(kit.s, 0, 0.1, 100, { size: 256 });
        scene.environment = next.texture; rt.current?.dispose(); rt.current = next;
      }
      aim(L.near);
      L.h = h;
    }
    if (U.uOpen.value !== L.open || U.uCut.value !== L.cut) { L.open = U.uOpen.value; L.cut = U.uCut.value; aim(U.uCut.value > 0 && U.uOpen.value > 0.45); }
  });
  return (
    <>
      <mesh ref={dome} material={sky} renderOrder={-10} frustumCulled={false}><sphereGeometry args={[7000, 64, 40]} /></mesh>
      <hemisphereLight ref={hemi} />
      <directionalLight key={quality ? "fine" : "light"} ref={sun} castShadow shadow-mapSize={quality ? [4096, 4096] : [2048, 2048]} shadow-bias={-0.0003} />
    </>
  );
}
