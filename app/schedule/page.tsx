import type { Metadata } from "next";
import { EnhancedSchedulePage } from "../v4-pages";

export const metadata: Metadata = {
  title: "Weekly Class Schedule · IRON DISTRICT",
  description: "Filter the fictional IRON DISTRICT weekly class schedule by day, program, or coach and try the simulated trial workflow.",
  alternates: { canonical: "/schedule" },
  openGraph: { url: "/schedule" },
};

export default function Schedule(){return <EnhancedSchedulePage/>}
