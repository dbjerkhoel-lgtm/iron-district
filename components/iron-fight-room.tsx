"use client";

import {useEffect, useRef, useState} from "react";
import {createIronRenderer, ironBox, ironPlane, type IronDrawable, type Vec3} from "@/lib/iron-webgl";

export type FightPoster = {
  id: string;
  division: string;
  billing: string;
  corners: readonly [FightCorner | undefined, FightCorner | undefined];
};

type FightCorner = {
  name: string;
  record: string;
  portrait: string;
  atlasPosition?: string;
  framing?: {positionX: number; positionY: number; zoom: number};
};

const black: Vec3 = [.065, .041, .034];
const scarlet: Vec3 = [1, .085, .027];
type IronRenderer = NonNullable<ReturnType<typeof createIronRenderer>>;

function loadPicture(src: string) {
  return new Promise<HTMLImageElement | null>(resolve => {
    const image = new Image();
    image.decoding = "async";
    image.onload = () => resolve(image);
    image.onerror = () => resolve(null);
    image.src = src;
  });
}

function drawPortrait(context: CanvasRenderingContext2D, image: HTMLImageElement, athlete: FightCorner, x: number, width: number, height: number) {
  const [atlasX, atlasY] = (athlete.atlasPosition ?? "").split(" ").map(parseFloat);
  const atlas = Number.isFinite(atlasX) && Number.isFinite(atlasY);
  const panelWidth = atlas ? image.naturalWidth / 4 : image.naturalWidth;
  const panelHeight = atlas ? image.naturalHeight / 3 : image.naturalHeight;
  const zoom = Math.max(1, athlete.framing?.zoom ?? 1);
  const scale = Math.max(width / panelWidth, height / panelHeight) * zoom;
  const cropWidth = Math.min(panelWidth, width / scale);
  const cropHeight = Math.min(panelHeight, height / scale);
  const insetX = (panelWidth - cropWidth) * (athlete.framing?.positionX ?? 50) / 100;
  const insetY = (panelHeight - cropHeight) * (athlete.framing?.positionY ?? 27) / 100;
  const sx = (atlas ? (image.naturalWidth - panelWidth) * atlasX / 100 : 0) + insetX;
  const sy = (atlas ? (image.naturalHeight - panelHeight) * atlasY / 100 : 0) + insetY;
  context.drawImage(image, sx, sy, cropWidth, cropHeight, x, 0, width, height);
}

function posterTexture(bout: FightPoster, index: number, images: Map<string, HTMLImageElement | null>) {
  const canvas = document.createElement("canvas");
  canvas.width = 448;
  canvas.height = 528;
  const context = canvas.getContext("2d");
  if (!context) return canvas;

  const {width, height} = canvas;
  context.fillStyle = "#1e1011";
  context.fillRect(0, 0, width, height);
  bout.corners.forEach((fighter, side) => {
    if (!fighter) return;
    const image = images.get(fighter.portrait);
    if (image) drawPortrait(context, image, fighter, side * width / 2, width / 2, height - 85);
  });

  const shadow = context.createLinearGradient(0, 0, 0, height);
  shadow.addColorStop(0, "rgba(11, 5, 5, .4)");
  shadow.addColorStop(.24, "transparent");
  shadow.addColorStop(.52, "rgba(34, 6, 6, .12)");
  shadow.addColorStop(.86, "#1a0b0a");
  shadow.addColorStop(1, "#180909");
  context.fillStyle = shadow;
  context.fillRect(0, 0, width, height);
  context.strokeStyle = "#f94b32";
  context.lineWidth = 4;
  context.strokeRect(3, 3, width - 6, height - 6);
  context.fillStyle = "#f6492e";
  context.fillRect(width / 2 - 1, 12, 2, 338);
  context.textAlign = "center";
  context.textBaseline = "alphabetic";
  context.font = '900 156px "Arial Black", Impact, sans-serif';
  context.fillStyle = "#ff573a";
  context.strokeStyle = "#1d0705";
  context.lineWidth = 7;
  const number = String(index + 1).padStart(2, "0");
  context.strokeText(number, width / 2, 378);
  context.fillText(number, width / 2, 378);
  context.fillStyle = "#f8eddd";
  context.font = 'bold 23px Arial, sans-serif';
  context.fillText(bout.billing.toUpperCase(), width / 2, 405, 408);
  context.font = '900 25px "Arial Black", Arial, sans-serif';
  context.fillText(bout.corners.map(fighter => fighter?.name ?? "").join("  /  ").toUpperCase(), width / 2, 440, 405);
  context.font = '700 18px Arial, sans-serif';
  context.fillStyle = "#ffb69a";
  const records = bout.corners.map(fighter => fighter?.record).filter(Boolean);
  if (records.length) context.fillText(records.join("    VS    "), width / 2, 464, 400);
  context.fillStyle = "#f6ded0";
  context.fillText(bout.division.toUpperCase(), width / 2, 496, 402);
  return canvas;
}

function backPlate(renderer: IronRenderer) {
  const backdrop = renderer.add(ironBox(18, 12, .7, {color: [.22, .115, .09], kind: "concrete"}));
  backdrop.position = [0, 2, -4.15];
  const floor = renderer.add(ironBox(18, .3, 20, {color: [.24, .108, .075], kind: "floor"}));
  floor.position = [0, -2.15, 1];
  const overhead = renderer.add(ironBox(19, .5, 15, {color: black, kind: "metal"}));
  overhead.position = [0, 4.4, 0];
  const upright = ironBox(.21, 7.2, .8, {color: [.28, .123, .084], kind: "metal"});
  for (const x of [-5.9, -3.12, 3.12, 5.9]) {
    renderer.add(upright).position = [x, .8, -3.42];
    renderer.add(ironBox(.07, 6.4, .06, {color: scarlet, kind: "emissive", emissive: .85})).position = [x, .95, -2.9];
  }
  const rack = ironBox(13, .14, .28, {color: [.34, .17, .11], kind: "metal"});
  for (const y of [-1.82, .86, 3.52]) renderer.add(rack).position = [0, y, -2.94];
  renderer.add(ironBox(14, .045, .07, {color: scarlet, kind: "emissive", emissive: 1.1})).position = [0, 3.85, -3.05];
}

export function IronFightRoom({bouts}: {bouts: FightPoster[]}) {
  const [selection, setSelection] = useState(0);
  const [active, setActive] = useState(false);
  const [ready, setReady] = useState(false);
  const preferred = Math.min(selection, Math.max(0, bouts.length - 1));
  const selected = useRef(preferred);
  const shell = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const redraw = useRef<(() => void) | null>(null);
  const currentBout = bouts[preferred];

  useEffect(() => {
    selected.current = preferred;
    redraw.current?.();
  }, [preferred]);

  useEffect(() => {
    const area = shell.current;
    if (!area || !("IntersectionObserver" in window)) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setActive(true);
        observer.disconnect();
      }
    }, {rootMargin: "240px 0px"});
    observer.observe(area);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const surface = canvas.current;
    const container = shell.current;
    if (!active || !surface || !container || bouts.length === 0) return;
    const renderer = createIronRenderer(surface);
    if (!renderer) return;
    const scene = renderer;
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const images = new Map<string, HTMLImageElement | null>();
    let stopped = false;
    let visible = true;
    let frame = 0;
    let last = 0;
    let initialized = false;
    let panels: Array<{image: IronDrawable; frame: IronDrawable; depth: number}> = [];
    let sparks: ReturnType<IronRenderer["addParticles"]> | undefined;
    let picked = selected.current;
    let ignition = -Infinity;

    function requestRender() {
      if (!frame && initialized && visible && !document.hidden) frame = requestAnimationFrame(render);
    }

    function render(now: number) {
      frame = 0;
      const elapsed = Math.min(.045, (now - (last || now)) / 1000);
      last = now;
      const width = container!.clientWidth;
      const stageHeight = surface!.clientHeight;
      const small = width < 620;
      const tight = width / Math.max(1, stageHeight) < .96;
      const rest = tight ? 1.9 : 2.33;
      let moving = false;
      if (picked !== selected.current) {
        picked = selected.current;
        ignition = now;
        if (sparks) sparks.startTime = now / 1000;
      }

      panels.forEach((panel, index) => {
        const isSelected = index === selected.current;
        const goal = isSelected ? 1 : 0;
        panel.depth = preference.matches ? goal : panel.depth + (goal - panel.depth) * (1 - Math.exp(-9 * elapsed));
        if (Math.abs(panel.depth - goal) < .003) panel.depth = goal;
        else moving = true;
        const depth = panel.depth;
        const col = index % 3;
        const row = Math.floor(index / 3);
        const x = (col - 1) * rest;
        const y = 1.95 - row * 2.06;
        const z = -2.62 + Math.abs(col - 1) * .19;
        const position: Vec3 = [x * (1 - depth), y * (1 - depth) + .86 * depth, z + (small ? 5.65 : 5.05) * depth];
        const scale = 1 + depth * (small ? .36 : .58);
        const yaw = (1 - col) * -.16 * (1 - depth);
        const clearance = .085 * scale + .045;
        panel.image.position = position;
        panel.frame.position = [position[0] - Math.sin(yaw) * clearance, position[1], position[2] - Math.cos(yaw) * clearance];
        panel.image.rotation = panel.frame.rotation = [0, yaw, 0];
        panel.image.scale = panel.frame.scale = [scale, scale, scale];
      });

      const burst = (now - ignition) / 690;
      const bursting = burst < 1 && !preference.matches;
      if (sparks) sparks.visible = bursting;

      const eye: Vec3 = [small ? .18 : .56, small ? 1.04 : 1.35, tight ? 7.5 : 7.15];
      scene.render({eye, target: [0, .72, -1.1], fov: tight ? 53 : 51}, now / 1000, {
        background: [.055, .017, .015], ambient: .82, fog: [.11, .028, .018], density: .015,
      });
      if (moving || bursting) requestRender();
    }

    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) requestRender();
    }, {rootMargin: "100px"});
    observer.observe(surface);
    const resize = new ResizeObserver(([entry]) => {
      const {width, height} = entry.contentRect;
      if (width < 1 || height < 1) return;
      scene.resize(width, height, {density: Math.min(window.devicePixelRatio || 1, 1.35), maxPixels: 700000});
      requestRender();
    });
    resize.observe(surface);
    preference.addEventListener("change", requestRender);
    document.addEventListener("visibilitychange", requestRender);
    redraw.current = requestRender;
    const lost = (event: Event) => {
      event.preventDefault();
      stopped = true;
      setReady(false);
    };
    surface.addEventListener("webglcontextlost", lost);
    const portraitSources = new Set(bouts.flatMap(bout => bout.corners.flatMap(fighter => fighter ? [fighter.portrait] : [])));

    void Promise.all([...portraitSources].map(async src => {
      images.set(src, await loadPicture(src));
    })).then(() => {
      if (stopped) return;
      backPlate(scene);
      panels = bouts.map((bout, index) => ({
        image: scene.add(ironPlane(1.7, 1.9, {color: [1, 1, 1], kind: "emissive", texture: posterTexture(bout, index, images), emissive: 1})),
        frame: scene.add(ironBox(1.79, 1.99, .17, {color: [.74, .19, .09], kind: "metal", metalness: .8})),
        depth: index === selected.current ? 1 : 0,
      }));
      sparks = scene.addParticles({style: "burst", count: 76, origin: [0, .88, 2.8],
        impulse: 2.7, lifetime: .69, size: .027, color: [1, .4, .16]});
      sparks.visible = false;
      initialized = true;
      requestRender();
      setReady(true);
    }).catch(() => {setReady(false);});

    return () => {
      stopped = true;
      cancelAnimationFrame(frame);
      observer.disconnect();
      resize.disconnect();
      surface.removeEventListener("webglcontextlost", lost);
      preference.removeEventListener("change", requestRender);
      document.removeEventListener("visibilitychange", requestRender);
      redraw.current = null;
      scene.dispose();
    };
  }, [active, bouts]);

  if (!currentBout) return null;
  return <div ref={shell} className="iron-fight-room" data-fight-ready={ready} data-fight-selected={preferred + 1}>
    <div className="iron-fight-room__stage" data-fight-stage aria-hidden="true">
      <canvas ref={canvas}/>
      {!ready && <div className="iron-fight-room__fallback">
        <span>{String(preferred + 1).padStart(2, "0")}</span>
        <strong>{currentBout.corners.map(fighter => fighter?.name).filter(Boolean).join(" vs ")}</strong>
      </div>}
    </div>
    <div className="iron-fight-room__controls" role="group" aria-label="Select a bout poster">
      {bouts.map((bout, index) => <button type="button" aria-pressed={preferred === index} data-bout={index + 1}
        key={bout.id} onClick={() => setSelection(index)}
        aria-label={`Bout ${String(index + 1).padStart(2, "0")}: ${bout.corners.map(fighter => fighter?.name).filter(Boolean).join(" vs ")}`}>
        <span>{String(index + 1).padStart(2, "0")}</span>{bout.billing}
      </button>)}
    </div>
    <p className="iron-fight-room__selection" aria-live="polite">
      <strong>{currentBout.corners.map(fighter => fighter?.name).filter(Boolean).join(" vs ")}</strong>
      <span>{currentBout.division}</span>
    </p>
  </div>;
}
