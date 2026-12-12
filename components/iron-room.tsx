"use client";

import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import {
  createIronRenderer, ironBox, ironCylinder, ironPlane, type IronCamera, type IronDrawable, type IronMaterial, type IronRenderer,
} from "@/lib/iron-webgl";
import { createChalkHands } from "@/lib/iron-clap";
import { ironRoomContacts, ironRoomMaterials, ironRoomMeshes } from "@/lib/iron-gym-scene";

const originalPoster = "/hero-training.png";
const noMotion = "(prefers-reduced-motion: reduce)";
const introDuration = 2.86;
const settleDuration = .72;
const maxPrelude = 5600;
const clamp = (value: number, minimum: number, maximum: number) => Math.min(maximum, Math.max(minimum, value));
const progress = (value: number) => clamp(value, 0, 1);
const impactEase = (value: number) => 1 - (1 - progress(value)) ** 3;
const chalkClapStorage = "iron-district:spatial-opening:v1";
const frontLights = [
  {position:[-3.7,4.91,5.6], color:[.93,.67,.46], range:7.3},
  {position:[2.2,4.93,3], color:[1.16,.67,.38], range:9},
  {position:[-2.2,4.9,-2.4], color:[.68,.59,.44], range:8.6},
  {position:[.19,3.31,.6], color:[.43,.12,.049], range:5},
] as const;
const rearLights = [
  frontLights[0],
  frontLights[1],
  {position:[-4.1,4.62,12.6], color:[.66,.53,.35], range:8.6},
  {position:[4.1,4.62,12.6], color:[.90,.53,.31], range:8.8},
] as const;

type Props = {
  src?: string;
  alt: string;
  title: string;
  intro?: boolean;
  framing?: {positionX?: number; positionY?: number; zoom?: number};
};

const prelude = `(() => {
  if (matchMedia("${noMotion}").matches) return;
  const root = document.documentElement;
  const bootButton = document.currentScript?.previousElementSibling;
  let repeat = false;
  try { repeat = Boolean(sessionStorage.getItem("${chalkClapStorage}")); } catch {}
  root.dataset.ironRoomOpening = repeat ? "settle" : "true";
  if (!repeat) {
    try { bootButton?.showPopover?.(); } catch {}
  }
  function skip() {
    if (root.dataset.ironRoomOpening === "true" || root.dataset.ironRoomOpening === "settle") {
      root.dataset.ironRoomOpening = "skipped";
    }
    try { bootButton?.hidePopover?.(); } catch {}
    abort.abort();
  }
  const abort = new AbortController();
  document.addEventListener("click", skip, {capture: true, signal: abort.signal});
  bootButton?.addEventListener("click", skip, {signal: abort.signal});
  document.addEventListener("keydown", event => {
    if (event.key === "Escape") skip();
  }, {capture: true, signal: abort.signal});
  setTimeout(() => {
    if (root.dataset.ironRoomOpening === "true" || root.dataset.ironRoomOpening === "settle") {
      root.dataset.ironRoomOpening = "expired";
    }
    try { bootButton?.hidePopover?.(); } catch {}
    abort.abort();
  }, ${maxPrelude});
})();`;

function makeWordTexture(word: string, accent: boolean) {
  const texture = document.createElement("canvas");
  texture.width = 1024;
  texture.height = 256;
  const context = texture.getContext("2d");
  if (!context) return texture;
  context.font = "900 218px 'Arial Black', Impact, Arial, sans-serif";
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.fillStyle = accent ? "#ff875b" : "#fff2d9";
  context.fillText(word, 512, 135, 970);
  context.globalCompositeOperation = "destination-out";
  // Flecks cut into the ink, kept in world space with the title.
  for (let i = 0; i < 1080; i++) {
    const x = (i * 3571) % 1024;
    const y = (i * 2377) % 256;
    const width = i % 13 === 0 ? 2 : 1;
    context.globalAlpha = .14 + i % 4 * .045;
    context.fillRect(x,y,width,1);
  }
  return texture;
}

function makeTitlePoster(title: string) {
  const texture = document.createElement("canvas");
  texture.width = 1024;
  texture.height = 630;
  const context = texture.getContext("2d");
  if (!context) return texture;
  const light = context.createLinearGradient(0,0,1000,680);
  light.addColorStop(0,"#2b1a13");
  light.addColorStop(.65,"#140e0b");
  light.addColorStop(1,"#28140c");
  context.fillStyle = light;
  context.fillRect(0,0,1024,630);
  context.strokeStyle = "#b65038";
  context.lineWidth = 9;
  context.strokeRect(17,17,990,596);
  context.strokeStyle = "#714333";
  context.lineWidth = 2;
  context.strokeRect(32,32,960,566);
  const tokens = title.toUpperCase().trim().split(/\s+/).filter(Boolean);
  const rows = tokens.length <= 3 ? tokens : [tokens.slice(0,2).join(" "),tokens.slice(2,4).join(" "),tokens.slice(4).join(" ")].filter(Boolean);
  const size = Math.min(182,Math.floor(540/Math.max(1,rows.length)));
  context.textBaseline = "middle";
  context.textAlign = "center";
  context.font = `900 ${size}px 'Arial Black', Impact, Arial, sans-serif`;
  for (const [index,row] of rows.entries()) {
    context.fillStyle = index===rows.length-1 ? "#ff8159" : "#ffedd7";
    context.fillText(row,512,326+(index-(rows.length-1)/2)*size*.81,884);
  }
  for (let i = 0; i < 2300; i++) {
    context.fillStyle = i%2 ? "#120a085e" : "#dec4ac49";
    context.fillRect((i*3517)%1024,(i*2341)%630,1+(i%11===0 ? 2 : 0),1);
  }
  return texture;
}

export function IronRoom({src=originalPoster, alt, title, intro=true, framing}: Props) {
  const element = useRef<HTMLDivElement>(null);
  const action = useRef<(direction: number) => void>(() => {});
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const host = element.current;
    const hero = host?.parentElement;
    if (!host || !hero) return;
    const room = host;
    const surface = hero;
    const root = document.documentElement;
    const preference = matchMedia(noMotion);
    const canvas = document.createElement("canvas");
    canvas.className = "iron-room__canvas";
    canvas.setAttribute("aria-hidden","true");
    let renderer: IronRenderer | null = null;
    let opening: HTMLDivElement | undefined;
    let skipButton: HTMLButtonElement | undefined;
    let active = true;
    let visible = false;
    let playing = false;
    let settling = false;
    let settleStarted = -Infinity;
    let started = false;
    let sceneReady = false;
    let setupFrame = 0;
    let frame = 0;
    let start = 0;
    let stamp = 0;
    let rendered = 0;
    let roomMeshes: IronDrawable[] = [];
    const wallHeadline: IronDrawable[] = [];
    let words: IronDrawable[] = [];
    let hands: ReturnType<typeof createChalkHands> | undefined;
    let introFloor: IronDrawable | undefined;
    let chalk: ReturnType<IronRenderer["addParticles"]> | undefined;
    let drift: ReturnType<IronRenderer["addParticles"]> | undefined;
    let settleDust: ReturnType<IronRenderer["addParticles"]> | undefined;
    let swipeFrom: {x:number;y:number;seed:number;active:boolean} | null = null;
    let look = 0;
    let pitch = 0;
    let goal = 0;
    let goalPitch = 0;
    let focus = 0;

    function setOpening(value: string) {
      root.dataset.ironRoomOpening = value;
      const preludeSkip = surface.querySelector<HTMLButtonElement>(".iron-room__boot-skip");
      try { preludeSkip?.hidePopover?.(); } catch {}
    }

    function forgetOpening() {
      try { sessionStorage.setItem(chalkClapStorage, "played"); } catch {}
    }

    function resize() {
      const bounds = playing ? {width:innerWidth,height:innerHeight} : room.getBoundingClientRect();
      const phone = bounds.width < 620;
      renderer?.resize(bounds.width,bounds.height,{density:Math.min(devicePixelRatio,phone ? .93 : 1),maxPixels:phone || playing ? 235000 : 316000});
    }

    function wake() {
      if (!frame && active && sceneReady && renderer && (visible || playing) && !document.hidden && !preference.matches) {
        frame = requestAnimationFrame(paint);
      }
    }

    function finish() {
      if (settling) {
        settling = false;
        settleDust?.remove();
        settleDust = undefined;
        room.dataset.roomScene = "room";
        setOpening("done");
        return;
      }
      if (!playing) {
        if (["true","settle","skipped","expired"].includes(root.dataset.ironRoomOpening ?? "")) {
          setOpening("done");
          forgetOpening();
        }
        return;
      }
      playing = false;
      setOpening("done");
      forgetOpening();
      room.dataset.roomScene = "room";
      for (const word of words) word.remove();
      hands?.remove();
      hands = undefined;
      introFloor?.remove();
      chalk?.remove();
      words = [];
      for (const item of roomMeshes) item.visible = true;
      for (const item of wallHeadline) item.opacity = 1;
      if (drift) drift.visible = true;
      room.insertBefore(canvas,room.firstChild);
      opening?.remove();
      opening = undefined;
      resize();
      stamp = 0;
      wake();
    }

    function prepareOpening() {
      if (!renderer) return;
      opening = document.createElement("div");
      opening.className = "iron-room-opening";
      opening.appendChild(canvas);
      skipButton = document.createElement("button");
      skipButton.type = "button";
      skipButton.className = "iron-room__skip";
      skipButton.textContent = "Skip intro";
      skipButton.addEventListener("click",finish);
      opening.appendChild(skipButton);
      document.body.appendChild(opening);
      setOpening("running");
      playing = true;
      room.dataset.roomScene = "intro";
      for (const item of roomMeshes) item.visible = false;
      if (drift) drift.visible = false;

      hands = createChalkHands(renderer);
      introFloor = renderer.add(ironPlane(13,8,{color:[.040,.024,.017],kind:"concrete"}));
      introFloor.position = [0,2.0,6.89];
      const text = ["IRON.","DISTRICT.",title.toUpperCase().trim()].filter(Boolean);
      for (const [index,word] of text.entries()) {
        const isAccent = index === text.length-1;
        const plane = renderer.add(ironPlane(Math.min(3.75,1.13+word.length*.24),isAccent ? .55 : .84,
          {color:[1,1,1],kind:"emissive",texture:makeWordTexture(word,isAccent)}));
        plane.visible = false;
        words.push(plane);
      }
      chalk = renderer.addParticles({
        style:"burst",count:288,origin:[0,2.26,8.55],impulse:3.16,size:.067,sizeVariation:1,
        brightnessVariation:.90,lifetime:1.97,color:[1,.94,.81],
      });
      chalk.startTime = .69;
      resize();
    }

    function animateOpening(personalTime: number): IronCamera {
      const walk = progress((personalTime-1.05)/1.74);
      const smoothWalk = walk*walk*(3-2*walk);
      const mobile = canvas.width / Math.max(1,canvas.height) < .75;
      const scale = mobile ? .83 : 1;
      const reveal = progress((personalTime - 1.75) / .65);
      if (personalTime > 1.66) for (const item of roomMeshes) item.visible = true;
      const signReveal = progress((personalTime-2.35)/.34);
      for (const item of wallHeadline) {
        item.visible = signReveal>.01;
        item.opacity = signReveal;
      }
      if (introFloor) {
        introFloor.opacity = 1-reveal;
        introFloor.visible = reveal<1;
      }
      hands?.update(personalTime,mobile);
      const eyeZ = 12.25 - 4.25*smoothWalk;
      for (const [index,word] of words.entries()) {
        const appearance = 1.18 + index * .15;
        const stage = impactEase((personalTime-appearance)/.24);
        const exit = progress((personalTime-1.94)/.36);
        word.visible = stage > 0 && exit<1;
        word.position = [
          0,
          2.33+(words.length/2-.5-index)*.61+(1-stage)*.15-reveal*.26,
          eyeZ-4.3-(1-stage)*1.12-exit*.31,
        ];
        word.rotation = [0,(1-stage)*.17,0];
        const fit = mobile && index===words.length-1 ? .84 : 1;
        word.scale = [scale*fit*(.72+stage*.28),scale*(1.30-stage*.30),1];
        word.opacity = stage*(1-exit);
      }
      const eyeHeight = 2.11-.35*smoothWalk;
      const step = Math.sin(walk*6.28)*.04*Math.sin(walk*Math.PI);
      const hit = Math.max(0,1-Math.abs(personalTime-.73)/.18);
      return {
        eye:[step,eyeHeight+Math.abs(step),eyeZ],
        target:[0,2.18-.42*smoothWalk,eyeZ-9.8],
        fov:mobile ? 71 : 63,
        roll:Math.sin(personalTime*45)*.018*hit,
      };
    }

    function paint(now: number) {
      frame = 0;
      if (!renderer || !active || !canvas.width || !canvas.height || (document.hidden && !playing)) return;
      const seconds = start ? Math.max(0,(now-start)/1000) : 0;
      const mobile = canvas.width / Math.max(1,canvas.height) < .84;
      const moving = Math.abs(goal-look) + Math.abs(goalPitch-pitch) > .012 || Boolean(swipeFrom?.active);
      const minInterval = playing || settling || moving ? 14 : 62;
      if (now-stamp >= minInterval) {
        stamp = now;
        look += (goal-look)*.15;
        pitch += (goalPitch-pitch)*.12;
        if (playing && seconds >= introDuration) finish();
        if (settling && seconds-settleStarted >= settleDuration) finish();
        const yaw = look*2.08;
        const pan = Math.sin(yaw);
        const forward = Math.cos(yaw);
        const eye = [pan*.58,1.76+pitch*.26,8.0+Math.abs(pan)*.22] as const;
        const camera:IronCamera = playing ? animateOpening(seconds) : {
          eye,
          target:[eye[0]+pan*10,eye[1]+pitch*3.9,eye[2]-forward*10],
          fov:mobile ? 71 : 63,
        };
        const lift = playing ? progress((seconds-1.73)/.84) : 1;
        const impact = playing ? Math.max(0,1-Math.abs(seconds-.79)/.16) : 0;
        const lights = playing && lift < .7 ? [
          {position:[0,3.7,10.33] as const,color:[1.14+impact*.85,.85+impact*.61,.59+impact*.5] as const,range:5.6},
          {position:[-.9,2.2,7.63] as const,color:[.82,.33,.18] as const,range:3.1},
        ] : forward < .12 ? rearLights : frontLights;
        const painted = renderer.render(camera,seconds,{
          background: [.014 + lift*.012,.010 + lift*.01,.008],
          fog:[.105*lift,.085*lift,.071*lift],
          ambient: .24 + lift*.16,
          density:.0018 + lift*.0011,
          lightPosition: playing && lift < .7 ? [1.1,4.2,11.9] : [2.8,5.65,3.2],
          lightColor: [.78,.66,.56],
          lights,
        });
        if (painted) {
          if (!rendered) {
            start = performance.now();
            performance.mark("iron-gym-first-frame");
          }
          if (room.dataset.roomReady !== "true") {
            room.dataset.roomReady = "true";
            setReady(true);
          }
          room.dataset.roomFrames = String(++rendered);
          room.dataset.roomCamera = camera.eye.map(value=>value.toFixed(3)).join(",");
          room.dataset.roomYaw = yaw.toFixed(4);
        }
      }
      wake();
    }

    function initialize() {
      if (started || !active || preference.matches) return;
      started = true;
      setupFrame = requestAnimationFrame(() => {
        setupFrame = 0;
        if (!active || preference.matches) return;
        performance.mark("iron-gym-context-start");
        try {
          renderer = createIronRenderer(canvas,ironRoomMaterials,{gym:true,antialias:innerWidth >= 620});
        } catch {
          renderer = null;
        }
        performance.mark("iron-gym-context-ready");
        if (renderer) setupFrame = requestAnimationFrame(prepareScene);
        else finish();
      });
    }

    function prepareScene() {
      setupFrame = 0;
      if (!renderer || !active || preference.matches) return;
      const programs = renderer.programStatus();
      if (programs === "pending") {
        setupFrame = requestAnimationFrame(prepareScene);
        return;
      }
      if (programs === "failed") {
        renderer.dispose();
        renderer = null;
        finish();
        return;
      }
      performance.mark("iron-gym-programs-ready");
      const openingState = intro ? root.dataset.ironRoomOpening : undefined;
      try {
        roomMeshes = renderer.addStatic(ironRoomMeshes);
        renderer.setContacts(ironRoomContacts);
        const sign = renderer.add(ironBox(4.98,3.10,.11,{color:[.17,.091,.06],kind:"metal",metalness:.55,roughness:.68}));
        sign.position = [.19,3.24,.18];
        const artwork = renderer.add(ironPlane(4.92,3.03,{color:[1,1,1],kind:"poster",texture:makeTitlePoster(title)}));
        artwork.position = [.19,3.24,.241];
        roomMeshes.push(sign,artwork);
        wallHeadline.push(sign,artwork);
        const bar:IronMaterial = {color:[.20,.155,.13],kind:"metal",metalness:.76,roughness:.53};
        for (const x of [-1.56,1.94]) {
          const suspension = renderer.add(ironCylinder(.032,1.06,bar,9));
          const fastener = renderer.add(ironBox(.18,.22,.14,bar));
          suspension.position = [x,5.29,.17];
          fastener.position = [x,4.77,.195];
          roomMeshes.push(suspension,fastener);
          wallHeadline.push(suspension,fastener);
        }
        if (src !== originalPoster) {
          const pinnedPhoto = renderer.add(ironPlane(4.3,2.55,{color:[1,1,1],kind:"poster",texture:src}));
          pinnedPhoto.position = [3.10,3.2,-11.72];
          roomMeshes.push(pinnedPhoto);
        }
        drift = renderer.addParticles({count:140,origin:[0,2.5,-.55],spread:[6.5,3.3,9],size:.057,color:[1,.88,.65]});
        if (openingState === "true") prepareOpening();
        else {
          room.insertBefore(canvas,room.firstChild);
          room.dataset.roomScene = "room";
          if (openingState === "settle") {
            settling = true;
            settleStarted = 0;
            room.dataset.roomScene = "settle";
            settleDust = renderer.addParticles({style:"burst",count:152,origin:[0,2.53,3.63],impulse:2.8,size:.075,lifetime:settleDuration,color:[1,.87,.7]});
            setOpening("running-settle");
          } else finish();
          resize();
        }
        sceneReady = true;
        performance.mark("iron-gym-geometry-ready");
        wake();
      } catch {
        renderer?.dispose();
        renderer = null;
        finish();
      }
    }

    function lose(event: Event) {
      event.preventDefault();
      cancelAnimationFrame(setupFrame);
      renderer = null;
      sceneReady = false;
      finish();
      delete room.dataset.roomReady;
      setReady(false);
    }

    function track(event: PointerEvent) {
      if (playing || !sceneReady) return;
      const box = surface.getBoundingClientRect();
      if (swipeFrom) {
        const dx = event.clientX-swipeFrom.x;
        const dy = event.clientY-swipeFrom.y;
        if (!swipeFrom.active && Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy)*1.2) {
          swipeFrom.active = true;
          room.dataset.roomDragging = "true";
        }
        if (swipeFrom.active) {
          goal = swipeFrom.seed-dx/Math.max(box.width*.54,160);
          goalPitch = clamp(dy/Math.max(box.height*.45,210),-.7,.7);
        }
      } else if (event.pointerType === "mouse") {
        goal = focus+(event.clientX-box.left-box.width/2)/box.width*.66;
        goalPitch = clamp((box.top+box.height/2-event.clientY)/box.height*.72,-.55,.55);
      }
      wake();
    }

    function begin(event: PointerEvent) {
      if (playing || !sceneReady || !event.isPrimary || (event.target as HTMLElement).closest("button,a,input,select")) return;
      swipeFrom = {x:event.clientX,y:event.clientY,seed:goal,active:false};
    }

    function end() {
      if (swipeFrom?.active) focus = goal;
      swipeFrom = null;
      delete room.dataset.roomDragging;
    }

    function leave() {
      end();
      goal = focus;
      goalPitch = 0;
    }

    function skip() {
      if (playing || settling) finish();
    }
    function key(event: globalThis.KeyboardEvent) {
      if (event.key === "Escape") finish();
    }
    function syncMotion() {
      if (preference.matches) {
        finish();
        if (!sceneReady) {
          cancelAnimationFrame(setupFrame);
          setupFrame = 0;
          renderer?.dispose();
          renderer = null;
          started = false;
        }
        cancelAnimationFrame(frame);
        frame = 0;
        delete room.dataset.roomReady;
        setReady(false);
      } else if (renderer) wake();
      else initialize();
    }
    action.current = direction => {
      focus = direction ? goal+direction*.54 : 0;
      goal = focus;
      goalPitch = 0;
      wake();
    };

    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) {
        initialize();
        wake();
      }
    });
    const resizing = new ResizeObserver(() => { resize(); wake(); });
    observer.observe(room);
    resizing.observe(room);
    surface.addEventListener("pointerdown",begin,{passive:true});
    surface.addEventListener("pointermove",track,{passive:true});
    surface.addEventListener("pointerleave",leave);
    window.addEventListener("pointerup",end,{passive:true});
    window.addEventListener("pointercancel",end);
    window.addEventListener("resize",resize,{passive:true});
    document.addEventListener("click",skip,true);
    document.addEventListener("keydown",key,true);
    document.addEventListener("visibilitychange",wake);
    preference.addEventListener("change",syncMotion);
    canvas.addEventListener("webglcontextlost",lose);

    return () => {
      active = false;
      if (playing || settling || root.dataset.ironRoomOpening === "true") finish();
      cancelAnimationFrame(setupFrame);
      cancelAnimationFrame(frame);
      observer.disconnect();
      resizing.disconnect();
      surface.removeEventListener("pointerdown",begin);
      surface.removeEventListener("pointermove",track);
      surface.removeEventListener("pointerleave",leave);
      window.removeEventListener("pointerup",end);
      window.removeEventListener("pointercancel",end);
      window.removeEventListener("resize",resize);
      document.removeEventListener("click",skip,true);
      document.removeEventListener("keydown",key,true);
      document.removeEventListener("visibilitychange",wake);
      preference.removeEventListener("change",syncMotion);
      canvas.removeEventListener("webglcontextlost",lose);
      skipButton?.removeEventListener("click",finish);
      opening?.remove();
      canvas.remove();
      renderer?.dispose();
      delete room.dataset.roomReady;
      delete room.dataset.roomScene;
      delete room.dataset.roomDragging;
      delete room.dataset.roomYaw;
    };
  }, [intro,src,title]);

  function steer(event: KeyboardEvent<HTMLDivElement>) {
    if (event.target !== event.currentTarget) return;
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight" && event.key !== "Home") return;
    event.preventDefault();
    action.current(event.key === "Home" ? 0 : event.key === "ArrowLeft" ? -1 : 1);
  }

  return (
    <>
      {intro && <>
        <button className="iron-room__boot-skip" type="button" popover="manual">Skip intro</button>
        <script dangerouslySetInnerHTML={{__html:prelude}}/>
      </>}
      <div ref={element} className="iron-room" aria-label={ready ? "Interactive 3D training room. Drag or use the arrow keys to look around." : undefined}
        tabIndex={ready ? 0 : undefined} onKeyDown={steer}
        style={{"--iron-room-position":`${framing?.positionX ?? 50}% ${framing?.positionY ?? 50}%`,"--iron-room-zoom":framing?.zoom ?? 1} as CSSProperties}>
        {/* eslint-disable-next-line @next/next/no-img-element -- The same owner-selected photo is the immediate static fallback. */}
        <img className="iron-room__poster" src={src} alt={alt} decoding="async" fetchPriority="high"/>
        {ready && <div className="iron-room__status">Drag to look around</div>}
      </div>
    </>
  );
}
