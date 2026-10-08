import type { Metadata } from "next";
import { EnhancedCoachesPage } from "../v4-pages";

export const metadata: Metadata = {
  title: "Fighter Select · IRON DISTRICT Coaches",
  description: "Meet the fictional IRON DISTRICT coaching roster through an interactive fighter-select experience.",
  alternates: { canonical: "/coaches" },
  openGraph: { url: "/coaches" },
};

export default function Coaches(){return <EnhancedCoachesPage/>}
