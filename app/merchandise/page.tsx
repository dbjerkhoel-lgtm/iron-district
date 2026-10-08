import type { Metadata } from "next";
import { MerchandisePage } from "../public-pages";

export const metadata: Metadata = {
  title: "Merchandise Connection · IRON DISTRICT",
  description: "See how a gym website can showcase apparel while an existing storefront remains responsible for inventory and checkout.",
  alternates: { canonical: "/merchandise" },
  openGraph: { url: "/merchandise" },
};

export default function Merchandise(){return <MerchandisePage/>}
