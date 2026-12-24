"use client";
import gsap from "gsap";
import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { offline } from "@/data/media";
import { isDark } from "@/lib/light";
import { useRoute } from "@/lib/route";
import { mapFile } from "@/lib/streets";
import { useApp } from "@/lib/store";
import { Chrome } from "./ui/Chrome";
import { Finish } from "./ui/Finish";
import { Start } from "./screens/Start";
import { Home } from "./screens/Home";
import { Residences } from "./screens/Residences";
import { FloorDetail } from "./screens/FloorDetail";
import { Amenities } from "./screens/Amenities";
import { Views } from "./screens/Views";
import { Location } from "./screens/Location";
import { Gallery } from "./screens/Gallery";
import { ProjectInfo } from "./screens/ProjectInfo";
import { Shortlist } from "./screens/Shortlist";
import { Brochure } from "./screens/Brochure";

const World = dynamic(() => import("./world/World").then((m) => m.World), { ssr: false });
/** if the street map cannot be fetched, the view from the air takes its place and the rest of the app carries on */
const getMap = () => import("./map/CityMap").catch(() => { useApp.getState().set({ mapView: "aerial" }); return { default: (): null => null }; });
const CityMap = dynamic(getMap, { ssr: false });

export function Experience() {
  const route = useRoute(), started = useApp((s) => s.started), dark = useApp((s) => isDark(s.hour)), set = useApp((s) => s.set);
  useEffect(() => { void useApp.persist.rehydrate(); if (process.env.NODE_ENV !== "production") Object.assign(window, { app: useApp }); }, []);
  useEffect(() => { if ("serviceWorker" in navigator && process.env.NODE_ENV === "production") void navigator.serviceWorker.register("/sw.js"); }, []);
  // once the presentation is up and the line is quiet, keep a copy of everything on the device
  useEffect(() => {
    if (!started || !("serviceWorker" in navigator) || process.env.NODE_ENV !== "production") return;
    if ((navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData) return;
    const t = setTimeout(() => {
      // the page and its scripts load before the worker takes over on a first visit, so name them too
      const own = performance.getEntriesByType("resource").map((r) => new URL(r.name)).filter((u) => u.origin === location.origin && u.pathname.startsWith("/_next/static/")).map((u) => u.pathname + u.search);
      void navigator.serviceWorker.ready.then((r) => r.active?.postMessage({ keep: ["/", ...own, ...offline(window.innerWidth < 700)] }));
    }, 20000);
    return () => clearTimeout(t);
  }, [started]);
  // the scene rests while a full-screen photo covers it
  const streetMap = useApp((s) => s.mapView === "map"), mapReady = useApp((s) => s.mapReady), onMap = started && route.section === "location" && streetMap;
  const [mapped, setMapped] = useState(false);
  if (onMap && !mapped) setMapped(true);
  // have the map at hand before anyone asks for it
  useEffect(() => { if (!started) return; const t = setTimeout(() => { void getMap(); void fetch(mapFile).catch(() => {}); }, 9000); return () => clearTimeout(t); }, [started]);
  const mode = useApp((s) => s.mode), covered = (onMap && mapReady) || route.section === "views" || route.section === "gallery" || route.section === "brochure" || (route.section === "amenities" && !!route.item) || (route.section === "residences" && !!route.floor && mode === "view");
  useEffect(() => { const t = setTimeout(() => set({ full: started && covered }), covered ? 1600 : 0); return () => clearTimeout(t); }, [covered, started, set]);
  useEffect(() => { if (route.section !== "residences" || !route.floor) set({ mode: "inside", compare: null, room: null, hoverHome: null }); if (route.section !== "location") set({ dest: null }); if (route.section !== "home") set({ tour: false }); }, [route.section, route.floor, set]);

  const begin = () => {
    void document.documentElement.requestFullscreen?.().catch(() => {});
    set({ started: true });
    const o = { h: useApp.getState().hour };
    gsap.to(o, { h: 17.75, duration: 5.2, ease: "sine.inOut", onUpdate: () => set({ hour: o.h }) });
  };
  return (
    <div className="app" data-dark={dark} data-map={onMap || undefined} data-glass={(started && route.section === "views") || undefined}>
      <World />
      <Finish />
      {mapped && <CityMap shown={onMap} />}
      {!started ? <Start onBegin={begin} /> : (
        <>
          {route.section === "home" && <Home />}
          {route.section === "residences" && (route.floor ? <FloorDetail floor={route.floor} homeId={route.home} /> : <Residences />)}
          {route.section === "amenities" && <Amenities item={route.item} />}
          {route.section === "views" && <Views />}
          {route.section === "location" && <Location />}
          {route.section === "gallery" && <Gallery />}
          {route.section === "brochure" && <Brochure />}
          {route.section === "project" && <ProjectInfo />}
          {route.section === "shortlist" && <Shortlist />}
          <Chrome />
        </>
      )}
      <a className="maker" href="https://synovative.in/contact" target="_blank" rel="noopener" aria-label="Built by Synovative: contact us (opens in a new tab)">Built by <b>SYNOVATIVE</b></a>
    </div>
  );
}
