import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import { project } from "@/data/project";
import "./globals.css";

/** one family for the whole app; weights are set in globals.css */
const text = Plus_Jakarta_Sans({ variable: "--font-text", subsets: ["latin"] });

export const metadata: Metadata = {
  title: project.name,
  description: `${project.headline}. ${project.intro}`,
  applicationName: project.name,
  appleWebApp: { capable: true, title: project.name, statusBarStyle: "black-translucent" },
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, maximumScale: 1, viewportFit: "cover", themeColor: "#10262e" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={text.variable}>
      <body>{children}</body>
    </html>
  );
}
