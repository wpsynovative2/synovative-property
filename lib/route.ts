"use client";
import { usePathname } from "next/navigation";
import { useMemo } from "react";

import { SECTIONS } from "./sections";

export type Section = "home" | (typeof SECTIONS)[number];
export type Route = { section: Section; floor?: number; home?: string; item?: string };

export function parse(path: string): Route {
  const [a, b, c] = path.split("/").filter(Boolean);
  if (!a || !(SECTIONS as readonly string[]).includes(a)) return { section: "home" };
  if (a === "residences") return { section: "residences", floor: b ? Number(b) : undefined, home: c };
  return { section: a as Section, item: b };
}
export const useRoute = () => {
  const p = usePathname();
  return useMemo(() => parse(p), [p]);
};
/** History API updates keep the 3D scene mounted and need no server round trip. */
export const go = (path: string, replace = false) => {
  if (window.location.pathname === path) return;
  window.history[replace ? "replaceState" : "pushState"](null, "", path);
};
