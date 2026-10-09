"use client";

import { useEffect, useState, type MouseEvent } from "react";
import { guidedTourStateEvent, launchGuidedTour, readGuidedTourState, type GuidedTourState } from "./guided-demo-tour";

const defaultShowroomUrl =
  "https://handsinthesmoke.com/showroom?demo=iron_district&demo_id=iron_district&utm_source=iron_district&utm_medium=demo_navigation&utm_campaign=interactive_demos&utm_content=return_showroom#interactive-demos";
const contactUrl =
  "https://handsinthesmoke.com/websites?source=showroom&demo=iron_district&demo_id=iron_district&industry=Sports+%26+Organizations&return=https%3A%2F%2Firon-district.handsinthesmoke.com#project-inquiry";
const returnStorageKey = "hits_showroom_tour_return_iron_district";

function safeShowroomReturn(value: string | null) {
  if (!value) return null;
  try {
    const url = new URL(value);
    if (url.origin !== "https://handsinthesmoke.com" || url.pathname !== "/showroom") return null;
    if (url.searchParams.get("demo") !== "iron_district" || url.searchParams.get("tour") !== "resume" || !["1","2"].includes(url.searchParams.get("tour_version")||"")) return null;
    const step = Number(url.searchParams.get("tour_step"));
    return Number.isInteger(step) && step >= 1 && step <= 6 ? url.toString() : null;
  } catch {
    return null;
  }
}

/**
 * Keeps this fictional demonstration connected to its builder without
 * competing with IRON DISTRICT's own gym-specific calls to action.
 */
export function HitsDemoNav() {
  const [showroomUrl, setShowroomUrl] = useState(defaultShowroomUrl);
  const [tour, setTour] = useState<GuidedTourState | null>(null);

  useEffect(() => {
    const incoming = safeShowroomReturn(new URLSearchParams(window.location.search).get("hits_return"));
    if (incoming) {
      sessionStorage.setItem(returnStorageKey, incoming);
    }
    const referrerOrigin = document.referrer ? new URL(document.referrer).origin : "";
    const navigation = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
    const continueExisting = referrerOrigin === window.location.origin || navigation?.type === "reload" || navigation?.type === "back_forward";
    if (!incoming && !continueExisting) sessionStorage.removeItem(returnStorageKey);
    const destination = incoming ?? (continueExisting ? safeShowroomReturn(sessionStorage.getItem(returnStorageKey)) : null);
    let cancelled = false;
    if (destination) queueMicrotask(() => { if (!cancelled) setShowroomUrl(destination); });
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    let cancelled = false;
    queueMicrotask(() => { if (!cancelled) setTour(readGuidedTourState()); });
    const update = (event: Event) => setTour((event as CustomEvent<GuidedTourState | null>).detail);
    window.addEventListener(guidedTourStateEvent, update);
    return () => { cancelled = true; window.removeEventListener(guidedTourStateEvent, update); };
  }, []);

  const hasProgress = Boolean(tour);
  const resume = (event: MouseEvent<HTMLButtonElement>) => {
    event.currentTarget.closest("details")?.removeAttribute("open");
    launchGuidedTour("resume");
  };
  const restart = (event: MouseEvent<HTMLButtonElement>) => {
    event.currentTarget.closest("details")?.removeAttribute("open");
    launchGuidedTour("restart");
  };

  return (
    <aside className="hits-demo-nav" aria-label="Hands in the Smoke demonstration navigation">
      <p className="hits-demo-nav__identity">
        <strong>HITS</strong>
        <span>Built by Hands in the Smoke · Fictional demonstration</span>
      </p>
      <nav aria-label="Hands in the Smoke links">
        <a href={showroomUrl}>Return to HITS Showroom</a>
        {hasProgress ? (
          <details className="hits-demo-nav__tour-menu">
            <summary>Guided Tour</summary>
            <div>
              <button type="button" onClick={resume}>Resume Tour</button>
              <button type="button" onClick={restart}>Restart Tour</button>
            </div>
          </details>
        ) : (
          <button className="hits-demo-nav__tour-start" type="button" onClick={() => launchGuidedTour("start")}>Start Guided Tour</button>
        )}
        <a href={contactUrl}>Contact the Builder</a>
      </nav>
    </aside>
  );
}
