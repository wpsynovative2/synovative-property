const P = {
  sun: "M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4", dusk: "M7 16a5 5 0 0 1 10 0M3 16h18M7 20h10M12 5v3M4.9 9.3l1.8 1.5M19.1 9.3l-1.8 1.5", moon: "M19.5 14.5A8 8 0 0 1 9.5 4.5a8 8 0 1 0 10 10z",
  close: "M6 6l12 12M18 6L6 18", left: "M15 5l-7 7 7 7", up: "M5 15l7-7 7 7", down: "M5 9l7 7 7-7", right: "M9 5l7 7-7 7", full: "M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5",
  heart: "M12 20s-7.5-4.6-7.5-10A4.3 4.3 0 0 1 12 7.2 4.3 4.3 0 0 1 19.5 10c0 5.4-7.5 10-7.5 10z", play: "M8 5.5v13l11-6.5z", pause: "M8 5v14M16 5v14", plus: "M12 5v14M5 12h14", minus: "M5 12h14", panel: "M4 5h16v14H4zM14 5v14", expand: "M9 4H4v5M15 20h5v-5M4 4l6 6M20 20l-6-6", print: "M7 9V4h10v5M7 17H4v-7h16v7h-3M7 14h10v6H7z",
};
export function Icon({ name, fill, size = 24 }: { name: keyof typeof P; fill?: boolean; size?: number }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill={fill ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={P[name]} /></svg>;
}
/** placeholder mark: the tower's own floor outline and core. Replace with the official logo. */
export const Mark = ({ size = 34 }: { size?: number }) => (
  <svg width={size} height={(size * 24) / 34} viewBox="0 0 34 24" fill="none" aria-hidden="true"><rect x="1.2" y="1.2" width="31.6" height="21.6" rx="5" stroke="currentColor" strokeWidth="2.4" /><rect x="9" y="7" width="16" height="10" rx="2" fill="#e0a43a" /></svg>
);
