"use client";

import {useEffect, useRef, useState} from "react";
import {Pause, Play} from "lucide-react";
import type {ImageFraming} from "@/app/demo-context";

const phoneWidth = "(max-width: 700px)";
const posterTiming = {elementtiming: "iron-hero-poster"};
// Both clips are under the Pexels License (https://www.pexels.com/license/).
// Игорь Сафонов — https://www.pexels.com/video/intense-boxing-training-in-smoky-gym-34425523/
// cottonbro studio — https://www.pexels.com/video/falling-tiny-white-dust-particles-on-black-background-9665234/
const desktop = "/iron-heavy-bag-desktop";
const mobile = "/iron-heavy-bag-mobile";

function FilmPlayback() {
  const element = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  const [available, setAvailable] = useState(false);
  const pausedByVisitor = useRef(false);

  useEffect(() => {
    const video = element.current;
    if (!video) return;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const phone = matchMedia(phoneWidth);
    const connection = (navigator as Navigator & {
      connection?: {saveData?: boolean; effectiveType?: string};
    }).connection;
    const conserveData = connection?.saveData || ["slow-2g","2g"].includes(connection?.effectiveType ?? "");
    let inView = false;

    function updatePlayback() {
      if (!video) return;
      if (reduced.matches || conserveData || !inView || document.hidden || pausedByVisitor.current) {
        video.pause();
        return;
      }
      // Keep the server-rendered photograph visible until playback actually begins.
      video.muted = true;
      void video.play().catch(() => {});
    }

    function chooseCut() {
      if (!video) return;
      video.pause();
      setAvailable(pausedByVisitor.current && !reduced.matches && !conserveData);
      if (reduced.matches || conserveData) {
        video.removeAttribute("src");
        video.load();
        return;
      }
      const cut = phone.matches ? mobile : desktop;
      video.poster = cut + ".webp";
      video.src = cut + ".mp4";
      updatePlayback();
    }

    const observer = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      updatePlayback();
    });
    chooseCut();
    observer.observe(video);
    reduced.addEventListener("change",chooseCut);
    phone.addEventListener("change",chooseCut);
    document.addEventListener("visibilitychange",updatePlayback);
    return () => {
      observer.disconnect();
      reduced.removeEventListener("change",chooseCut);
      phone.removeEventListener("change",chooseCut);
      document.removeEventListener("visibilitychange",updatePlayback);
      video.pause();
    };
  }, []);

  function toggle() {
    const video = element.current;
    if (!video) return;
    pausedByVisitor.current = !video.paused;
    if (pausedByVisitor.current) video.pause();
    else void video.play().catch(() => setAvailable(false));
  }

  return <>
    <video
      ref={element} className="gym-film__video" aria-hidden="true"
      muted loop playsInline disablePictureInPicture preload="none"
      data-active={available}
      onPlaying={() => { setAvailable(true); setPlaying(true); }}
      onPause={() => setPlaying(false)}
      onError={() => setAvailable(false)}
    />
    {available && <button type="button" className="gym-film__toggle" onClick={toggle}
      aria-label={playing ? "Pause background video" : "Play background video"}>
      {playing ? <Pause size={17} fill="currentColor" aria-hidden="true"/> : <Play size={17} fill="currentColor" aria-hidden="true"/>}
    </button>}
  </>;
}

export function GymFilm({image,framing}: {image: string; framing?: ImageFraming}) {
  // An owner-selected hero photo takes precedence in draft previews and after publication.
  const showFilm = !image || image === "/hero-training.png";
  return <div className="gym-film" style={{
    "--film-position": `${framing?.positionX ?? 50}% ${framing?.positionY ?? 42}%`,
    "--film-zoom": framing?.zoom ?? 1,
  } as React.CSSProperties}>
    <picture>
      {showFilm && <source media={phoneWidth} srcSet={mobile + ".webp"}/>}
      <img {...posterTiming} className="gym-film__poster" alt="" fetchPriority="high"
        src={showFilm ? desktop + ".webp" : image}/>
    </picture>
    {showFilm && <FilmPlayback/>}
  </div>;
}
