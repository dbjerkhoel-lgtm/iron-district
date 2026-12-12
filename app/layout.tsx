import type { Metadata } from "next";
import "./globals.css";
import "./iron-public.css";
import "./iron-spatial.css";
import { DemoProvider } from "./demo-context";
import { HitsDemoNav } from "@/components/hits-demo-nav";
import { GuidedDemoTour } from "@/components/guided-demo-tour";

export const metadata: Metadata = {
  metadataBase: new URL("https://iron-district.handsinthesmoke.com"),
  title: "IRON DISTRICT · Built Through Discipline",
  description: "A fictional MMA, boxing, jiu-jitsu, and strength training platform created by Hands in the Smoke.",
  alternates: { canonical: "/" },
  openGraph: { title:"IRON DISTRICT · Built Through Discipline", description:"A fictional interactive gym platform by Hands in the Smoke.", url:"/", siteName:"IRON DISTRICT", images:[{url:"/og.png",width:1200,height:630,alt:"IRON DISTRICT — Built Through Discipline. A Hands in the Smoke demonstration."}], type:"website" },
  twitter: { card:"summary_large_image", title:"IRON DISTRICT · Built Through Discipline", description:"A fictional interactive gym platform by Hands in the Smoke.", images:["/og.png"] },
  icons: { icon: "/favicon.svg", shortcut: "/favicon.svg" },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en" suppressHydrationWarning><body><DemoProvider><HitsDemoNav />{children}<GuidedDemoTour /></DemoProvider></body></html>;
}
