"use client";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { noFilter, type Filter } from "@/data/inventory";
import type { PlaceGroup } from "@/data/location";

export type Mode = "inside" | "view" | "plan";
type State = {
  started: boolean; ready: boolean; skyReady: boolean; hour: number; quality: 0 | 1 | 2;
  hoverFloor: number | null; hoverHome: string | null; filter: Filter;
  mode: Mode; viewpoint: number; sidebar: boolean; compare: number | null; room: string | null;
  heading: number; dest: string | null; shortlist: string[]; tour: boolean; full: boolean; wide: boolean; /** the camera stands where a finished photo was taken */ rest: boolean; /** that photo covers the scene */ still: boolean;
  /** Location: the street map, or the 3D city from the air */ mapView: "map" | "aerial"; mapReady: boolean; group: PlaceGroup;
  set: (p: Partial<State>) => void; setFilter: (p: Partial<Filter>) => void; resetFilter: () => void; toggleSaved: (id: string) => void;
};
export const useApp = create<State>()(
  persist(
    (set) => ({
      started: false, ready: false, skyReady: false, hour: 6.9, quality: 1,
      hoverFloor: null, hoverHome: null, filter: noFilter,
      mode: "inside", viewpoint: 0, sidebar: true, compare: null, room: null,
      heading: 0, dest: null, shortlist: [], tour: false, full: false, wide: true, rest: false, still: false, mapView: "map", mapReady: false, group: "Travel",
      set: (p) => set(p),
      setFilter: (p) => set((s) => ({ filter: { ...s.filter, ...p } })),
      resetFilter: () => set({ filter: noFilter }),
      toggleSaved: (id) => set((s) => ({ shortlist: s.shortlist.includes(id) ? s.shortlist.filter((x) => x !== id) : [...s.shortlist, id] })),
    }),
    { name: "synovative-property", partialize: (s) => ({ shortlist: s.shortlist }), skipHydration: true },
  ),
);
