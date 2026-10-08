import type { Metadata } from "next";
import { ContactPage } from "../public-pages";

export const metadata: Metadata = {
  title: "Contact & Join · IRON DISTRICT",
  description: "Try a fictional contact or trial inquiry and see how it connects to the IRON DISTRICT owner workflow.",
  alternates: { canonical: "/contact" },
  openGraph: { url: "/contact" },
};

export default function Contact(){return <ContactPage/>}
