import type { Metadata } from "next";
import { CoachesPage } from "../public-pages";

export const metadata: Metadata = {
  title: "Fighter Select · IRON DISTRICT Coaches",
  description: "Meet the fictional IRON DISTRICT coaching roster through an interactive fighter-select experience.",
  alternates: { canonical: "/coaches" },
  openGraph: { url: "/coaches" },
};

export default function Coaches(){return <CoachesPage/>}
