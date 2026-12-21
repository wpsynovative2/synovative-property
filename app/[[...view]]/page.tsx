import { Suspense } from "react";
import { notFound } from "next/navigation";
import { Experience } from "@/components/Experience";
import { amenities } from "@/data/amenities";
import { floors } from "@/data/inventory";
import { SECTIONS } from "@/lib/sections";

/** Every screen has its own address, and each one is built as a static page. */
const paths = (): string[][] => [
  [],
  ...SECTIONS.map((s) => [s]),
  ...amenities.map((a) => ["amenities", a.id]),
  ...floors.filter((f) => f.homes.length).flatMap((f) => [["residences", String(f.level)], ...f.homes.map((h) => ["residences", String(f.level), h.id])]),
];
export const generateStaticParams = () => paths().map((view) => ({ view }));

export default function Page({ params }: PageProps<"/[[...view]]">) {
  return (
    <Suspense>
      <Checked params={params} />
    </Suspense>
  );
}
async function Checked({ params }: { params: PageProps<"/[[...view]]">["params"] }) {
  const key = ((await params).view ?? []).join("/");
  if (!paths().some((p) => p.join("/") === key)) notFound();
  return <Experience />;
}
