import type { Metadata } from "next";
import { MembershipsPage } from "../public-pages";

export const metadata: Metadata = {
  title: "Illustrative Memberships · IRON DISTRICT",
  description: "Review clearly labeled, illustrative membership examples for the fictional IRON DISTRICT gym demonstration.",
  alternates: { canonical: "/memberships" },
  openGraph: { url: "/memberships" },
};

export default function Memberships(){return <MembershipsPage/>}
