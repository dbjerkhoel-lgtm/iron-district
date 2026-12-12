"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import "@/app/iron-intro.css";

type IntroPhase = "checking" | "full" | "settle" | "done";

export type IronIntroProps = {
  heroImage?: string;
  sessionKey?: string;
  className?: string;
  onComplete?: () => void;
};

const defaultSessionKey = "iron-district:chalk-clap:v1";
const durations = {full: 2850, settle: 720};
const dust = Array.from({ length: 28 }, (_, index) => ({
  id: index,
  angle: `${(index * 137.5) % 360}deg`,
  distance: `${48 + (index % 7) * 18}px`,
  delay: `${(index % 5) * 18}ms`,
  size: `${2 + (index % 4)}px`,
}));

function getPreludeScript(sessionKey: string) {
  const key = JSON.stringify(sessionKey).replace(/</g, "\\u003c");
  return `(() => {
    const root = document.documentElement;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let scene = "full";
    try {
      if (sessionStorage.getItem(${key}) === "played") scene = "settle";
      sessionStorage.setItem(${key}, "played");
    } catch {}
    root.dataset.ironIntro = scene;
    root.dataset.ironIntroStart = String(performance.now());
    const listeners = new AbortController();
    const skip = () => {
      root.dataset.ironIntro = "skipped";
      listeners.abort();
    };
    document.addEventListener("pointerdown", skip, {capture: true, signal: listeners.signal});
    document.addEventListener("keydown", event => {
      if (event.key === "Escape") skip();
    }, {capture: true, signal: listeners.signal});
    setTimeout(() => listeners.abort(), scene === "full" ? 2850 : 720);
  })();`;
}

export function IronIntro({
  heroImage = "/hero-training.png",
  sessionKey = defaultSessionKey,
  className = "",
  onComplete,
}: IronIntroProps) {
  const [phase, setPhase] = useState<IntroPhase>("checking");
  const onCompleteRef = useRef(onComplete);

  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);

  const finish = useCallback(() => {
    setPhase("done");
    onCompleteRef.current?.();
  }, []);

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const frame = window.requestAnimationFrame(() => {
      const prelude = document.documentElement.dataset.ironIntro;
      if (reduced || prelude === "skipped") {
        finish();
        return;
      }
      if (prelude === "full" || prelude === "settle") {
        setPhase(prelude);
        return;
      }
      let hasPlayed = false;
      try {
        hasPlayed = window.sessionStorage.getItem(sessionKey) === "played";
        if (!hasPlayed) window.sessionStorage.setItem(sessionKey, "played");
      } catch {
        // The opening remains optional if storage is unavailable.
      }
      setPhase(hasPlayed ? "settle" : "full");
    });
    return () => window.cancelAnimationFrame(frame);
  }, [finish, sessionKey]);

  useEffect(() => {
    if (phase !== "full" && phase !== "settle") return;
    const start = Number(document.documentElement.dataset.ironIntroStart) || performance.now();
    const timer = window.setTimeout(finish, Math.max(0, durations[phase] - (performance.now() - start)));

    const skipOnIntent = () => finish();
    const skipOnKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") finish();
    };

    // Capture observes intent without cancelling or delaying the underlying action.
    document.addEventListener("pointerdown", skipOnIntent, true);
    document.addEventListener("keydown", skipOnKey, true);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("pointerdown", skipOnIntent, true);
      document.removeEventListener("keydown", skipOnKey, true);
    };
  }, [finish, phase]);

  if (phase === "done") return null;

  const classes = ["iron-intro", `is-${phase}`, className].filter(Boolean).join(" ");

  return (
    <>
    <script dangerouslySetInnerHTML={{ __html: getPreludeScript(sessionKey) }} />
    <div className={classes} aria-hidden={phase === "settle" ? "true" : undefined}>
      <div className="iron-intro__hero" style={{ backgroundImage: `url(${heroImage})` }} />
      <div className="iron-intro__blackout" />
      <div className="iron-intro__shaft" />

      <div className="iron-intro__clap" aria-hidden="true">
        <span className="iron-intro__hand iron-intro__hand--left"><i /></span>
        <span className="iron-intro__hand iron-intro__hand--right"><i /></span>
        <span className="iron-intro__impact" />
        <span className="iron-intro__dust">
          {dust.map(particle => (
            <i
              key={particle.id}
              style={{
                "--dust-angle": particle.angle,
                "--dust-distance": particle.distance,
                "--dust-delay": particle.delay,
                "--dust-size": particle.size,
              } as React.CSSProperties}
            />
          ))}
        </span>
      </div>

      <div className="iron-intro__title" aria-hidden="true">
        <strong><span>IRON.</span><span>DISTRICT.</span></strong>
        <small>Built through discipline.</small>
      </div>

      <button className="iron-intro__skip" type="button" onClick={finish}>
        Skip intro
      </button>
    </div>
    </>
  );
}
