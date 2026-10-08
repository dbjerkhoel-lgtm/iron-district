import type { Metadata } from "next";
import { ProgramsPage } from "../public-pages";

export const metadata: Metadata = {
  title: "Training Programs · IRON DISTRICT",
  description: "Explore fictional boxing, MMA, Brazilian jiu-jitsu, strength, and youth training programs in the IRON DISTRICT demonstration.",
  alternates: { canonical: "/programs" },
  openGraph: { url: "/programs" },
};

export default function Programs(){return <ProgramsPage/>}
