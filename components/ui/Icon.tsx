const P = {
  sun: "M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4", dusk: "M7 16a5 5 0 0 1 10 0M3 16h18M7 20h10M12 5v3M4.9 9.3l1.8 1.5M19.1 9.3l-1.8 1.5", moon: "M19.5 14.5A8 8 0 0 1 9.5 4.5a8 8 0 1 0 10 10z",
  close: "M6 6l12 12M18 6L6 18", left: "M15 5l-7 7 7 7", up: "M5 15l7-7 7 7", down: "M5 9l7 7 7-7", right: "M9 5l7 7-7 7", full: "M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5",
  heart: "M12 20s-7.5-4.6-7.5-10A4.3 4.3 0 0 1 12 7.2 4.3 4.3 0 0 1 19.5 10c0 5.4-7.5 10-7.5 10z", play: "M8 5.5v13l11-6.5z", sound: "M4 9.5h3.5L12 5.5v13l-4.5-4H4zM15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11", mute: "M4 9.5h3.5L12 5.5v13l-4.5-4H4zM16 9.5l5 5M21 9.5l-5 5", pause: "M8 5v14M16 5v14", plus: "M12 5v14M5 12h14", minus: "M5 12h14", panel: "M4 5h16v14H4zM14 5v14", expand: "M9 4H4v5M15 20h5v-5M4 4l6 6M20 20l-6-6", print: "M7 9V4h10v5M7 17H4v-7h16v7h-3M7 14h10v6H7z",
};
export function Icon({ name, fill, size = 24 }: { name: keyof typeof P; fill?: boolean; size?: number }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill={fill ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={P[name]} /></svg>;
}
/** The logo symbol: two towers whose gap draws an S. Generated with Magnific (see assets.md); the same drawing is in public/assets/logo and app/icon.svg. `size` is its height. */
const TEAL = "M 1003.32 446.166 L 1006.46 443.31 L 1007.79 443.588 C 1008.65 448.359 1008.48 498.11 1008.24 505.688 C 1007.18 540.119 1009.64 579.83 1007.99 613.638 C 1009.65 649.189 1008.27 695.403 1008.18 731.888 C 963.334 764.206 918.581 806.558 909.961 863.654 C 899.265 934.49 954.078 988.85 1007.58 1024.38 L 1007.38 1570.64 C 1003.51 1571.6 977.111 1571.24 970.958 1571.23 L 890.885 1571.12 L 693.172 1571.17 C 661.317 1571.13 616.448 1572.21 585.495 1570.21 C 590.975 1569.25 595.608 1568.21 601.191 1568.21 C 605.661 1567.77 609.585 1567.39 614.087 1567.21 C 667.182 1560.36 721.538 1554.64 753.979 1505.95 C 777.989 1469.92 773.075 1434.79 773.022 1393.38 L 772.93 1283.07 L 772.951 911.985 L 772.86 805.365 C 772.848 783.103 771.972 754.133 775.024 732.768 C 777.861 714.219 783.064 696.11 790.505 678.884 C 796.414 664.854 809.666 642.285 819.933 631.144 C 878.27 567.839 944.512 508.825 1003.32 446.166 z";
const GOLD = "M 1273.86 651.409 C 1273.27 709.929 1274.02 769.803 1274.02 828.422 L 1273.96 1192.99 L 1273.92 1364.07 C 1273.89 1384.95 1272.59 1435.33 1274.9 1454.45 C 1277.22 1475.4 1285.33 1495.29 1298.31 1511.9 C 1331.33 1554.1 1379.23 1559.96 1428.73 1566.2 C 1434.91 1566.73 1440.63 1567.78 1446.9 1568.28 C 1452.41 1568.65 1457.37 1569.2 1462.84 1569.85 C 1452.75 1571.59 1436.15 1571.19 1425.57 1571.18 L 1373.33 1571.09 L 1194.17 1571.16 L 1087.2 1571.22 C 1080.51 1571.22 1046.27 1571.62 1041.1 1570.57 C 1040.33 1487.89 1041.07 1403.24 1041.49 1320.53 C 1092.48 1287.99 1150.72 1225.02 1136.25 1158.7 C 1124.76 1106.07 1085.17 1068.18 1041.32 1039.94 C 1040.56 1015.79 1040.37 979.773 1041.22 955.6 C 1042.51 922.081 1052.66 889.502 1070.63 861.18 C 1086.79 835.265 1106.52 817.668 1127.95 796.481 C 1142.39 782.244 1156.75 767.924 1171.02 753.523 C 1203.38 721.276 1240.75 682.176 1273.86 651.409 z";
export const Mark = ({ size = 30, light = false }: { size?: number; light?: boolean }) => (
  <svg width={(size * 928) / 1180} height={size} viewBox="560 418 928 1180" aria-hidden="true"><path d={TEAL} fill={light ? "#fbf5f0" : "#231b16"} /><path d={GOLD} fill={light ? "#d6ae82" : "#b88d5e"} /></svg>
);
/** symbol and name together */
export const Logo = ({ name, size = 30, light = false }: { name: string; size?: number; light?: boolean }) => {
  const [first, ...rest] = name.split(" ");
  return (
    <span className="inline-flex items-center" style={{ gap: size * 0.3 }}>
      <Mark size={size} light={light} />
      <span className="flex flex-col text-left leading-none">
        <b className="font-display font-semibold tracking-[-0.01em]" style={{ fontSize: size * 0.6 }}>{first}</b>
        {rest.length > 0 && <span className="tracking-[0.06em] opacity-75" style={{ fontSize: size * 0.34, marginTop: size * 0.1 }}>{rest.join(" ")}</span>}
      </span>
    </span>
  );
};
