import type { Metadata, Viewport } from "next";
import { Allura, Lato, Playfair_Display } from "next/font/google";
import { project } from "@/data/project";
import "./globals.css";

/** headings in a high-contrast serif, text in a calm sans, and a script for a few short lines; weights are set in globals.css */
const text = Lato({ variable: "--font-text", subsets: ["latin"], weight: ["400", "700"] });
const display = Playfair_Display({ variable: "--font-display", subsets: ["latin"] });
const script = Allura({ variable: "--font-script", subsets: ["latin"], weight: "400" });

export const metadata: Metadata = {
  title: project.name,
  description: `${project.headline}. ${project.intro}`,
  applicationName: project.name,
  appleWebApp: { capable: true, title: project.name, statusBarStyle: "black-translucent" },
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, maximumScale: 1, viewportFit: "cover", themeColor: "#231b16" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${text.variable} ${display.variable} ${script.variable}`}>
      <body>{children}</body>
    </html>
  );
}
