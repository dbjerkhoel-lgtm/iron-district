"use client";

import { useEffect, useRef, useState, type CSSProperties, type MouseEvent } from "react";

const heroPhoto = "/hero-training.png";
const heroDepthMap = "/iron-hero-depth.svg";
const reducedMotion = "(prefers-reduced-motion: reduce)";
const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

type ArtworkProps = {
  src: string;
  alt: string;
  className?: string;
  position?: string;
  zoom?: number;
};

type HeroDepthProps = Omit<ArtworkProps, "src"> & {
  src?: string;
  depthSrc?: string;
  framing?: { positionX?: number; positionY?: number; zoom?: number };
};

type OrientationWithPermission = typeof DeviceOrientationEvent & {
  requestPermission?: () => Promise<PermissionState>;
};

const vertexShader = `
  attribute vec2 aPosition;
  varying vec2 vUv;
  void main() {
    vUv = vec2(aPosition.x * .5 + .5, .5 - aPosition.y * .5);
    gl_Position = vec4(aPosition, 0., 1.);
  }
`;

const depthShader = `
  precision mediump float;
  varying vec2 vUv;
  uniform sampler2D uPhoto;
  uniform sampler2D uDepth;
  uniform vec2 uVisible;
  uniform vec2 uAnchor;
  uniform vec2 uOffset;
  uniform float uTime;
  uniform float uSway;
  float depthAt(vec2 uv) {
    return texture2D(uDepth, uv).r - .47;
  }
  float bag(vec2 uv, vec2 center, vec2 radius) {
    return 1. - smoothstep(.72, 1.25, length((uv - center) / radius));
  }
  void main() {
    vec2 uv = (vUv - uAnchor) * uVisible + uAnchor;
    float near = depthAt(uv);
    vec2 sampleUv = uv - uOffset * near;
    // Resample along the displacement while limiting cross-silhouette pulls.
    float refined = clamp(depthAt(sampleUv), near - .10, near + .10);
    sampleUv = uv - uOffset * mix(near, refined, .7);
    float leftBag = bag(uv, vec2(.385,.296), vec2(.031,.20));
    float centerBag = bag(uv, vec2(.640,.285), vec2(.027,.18));
    sampleUv.x += uSway * (leftBag * sin(uTime * 1.07) * .0018 + centerBag * sin(uTime * .86 + 2.) * .0013);
    gl_FragColor = texture2D(uPhoto, sampleUv);
  }
`;

function makeDepthScene(canvas: HTMLCanvasElement, photo: HTMLImageElement, map: HTMLImageElement, sway: boolean) {
  const gl = canvas.getContext("webgl", { alpha: false, depth: false, antialias: false });
  if (!gl) return null;

  const program = gl.createProgram();
  if (!program) return null;
  const shaders: WebGLShader[] = [];
  const textures: WebGLTexture[] = [];
  let buffer: WebGLBuffer | null = null;
  const dispose = () => {
    for (const texture of textures) gl.deleteTexture(texture);
    for (const shader of shaders) gl.deleteShader(shader);
    if (buffer) gl.deleteBuffer(buffer);
    gl.deleteProgram(program);
  };

  try {
    for (const [kind, source] of [[gl.VERTEX_SHADER, vertexShader], [gl.FRAGMENT_SHADER, depthShader]] as const) {
      const shader = gl.createShader(kind);
      if (!shader) throw new Error("WebGL shader unavailable");
      shaders.push(shader);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error("WebGL shader compilation failed");
      gl.attachShader(program, shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error("WebGL program link failed");
    gl.useProgram(program);
    buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const point = gl.getAttribLocation(program, "aPosition");
    gl.enableVertexAttribArray(point);
    gl.vertexAttribPointer(point, 2, gl.FLOAT, false, 0, 0);

    for (const [index, name, source] of [[0, "uPhoto", photo], [1, "uDepth", map]] as const) {
      const texture = gl.createTexture();
      if (!texture) throw new Error("WebGL texture unavailable");
      textures.push(texture);
      gl.activeTexture(gl.TEXTURE0 + index);
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
      if (gl.getError() !== gl.NO_ERROR) throw new Error("WebGL texture upload failed");
      gl.uniform1i(gl.getUniformLocation(program, name), index);
    }
    gl.uniform1f(gl.getUniformLocation(program, "uSway"), sway ? 1 : 0);
    const visible = gl.getUniformLocation(program, "uVisible");
    const anchor = gl.getUniformLocation(program, "uAnchor");
    const offset = gl.getUniformLocation(program, "uOffset");
    const time = gl.getUniformLocation(program, "uTime");

    return {
      draw(width: number, height: number, x: number, y: number, zoom: number, deltaX: number, deltaY: number, seconds: number) {
        const cover = Math.max(width / photo.naturalWidth, height / photo.naturalHeight) * zoom * 1.037;
        gl.viewport(0, 0, width, height);
        gl.uniform2f(visible, width / (photo.naturalWidth * cover), height / (photo.naturalHeight * cover));
        gl.uniform2f(anchor, x, y);
        gl.uniform2f(offset, deltaX, deltaY);
        gl.uniform1f(time, seconds);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      },
      dispose,
    };
  } catch {
    dispose();
    return null;
  }
}

function axisPosition(value: string | undefined, fallback: number) {
  if (value === "left" || value === "top") return 0;
  if (value === "right" || value === "bottom") return 1;
  if (value?.endsWith("%")) return clamp(Number.parseFloat(value) / 100 || 0, 0, 1);
  return fallback;
}

export function HeroDepth({
  src = heroPhoto,
  depthSrc = src === heroPhoto ? heroDepthMap : undefined,
  alt,
  className = "",
  position,
  zoom,
  framing,
}: HeroDepthProps) {
  const host = useRef<HTMLSpanElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const poster = useRef<HTMLImageElement>(null);
  const [tilt, setTilt] = useState<"hidden" | "available" | "enabled" | "unavailable">("hidden");
  const x = framing?.positionX;
  const y = framing?.positionY;
  const crop = position ?? `${x ?? 50}% ${y ?? 50}%`;
  const scale = zoom ?? framing?.zoom ?? 1;

  useEffect(() => {
    const shell = host.current;
    const sceneCanvas = canvas.current;
    const photo = poster.current;
    const surface = shell?.parentElement;
    if (!shell || !surface || !sceneCanvas || !photo) return;
    const preference = window.matchMedia(reducedMotion);
    const hasPermissionPrompt = typeof (window.DeviceOrientationEvent as OrientationWithPermission | undefined)?.requestPermission === "function";
    const [cropX, cropY] = crop.split(" ");
    const anchorX = axisPosition(cropX, .5);
    const anchorY = axisPosition(cropY, .5);
    const map = new window.Image();
    let scene: ReturnType<typeof makeDepthScene> = null;
    let inView = false;
    let failed = false;
    let frame = 0;
    let previous = 0;
    const goal = { x: 0, y: 0 };
    const current = { x: 0, y: 0 };
    let neutral: { beta: number; gamma: number; angle: number } | null = null;

    function start() {
      if (!frame && inView && !preference.matches && !document.hidden) {
        frame = requestAnimationFrame(render);
      }
    }

    function render(now: number) {
      frame = 0;
      if (!inView || preference.matches || document.hidden) return;
      const moving = Math.abs(goal.x - current.x) + Math.abs(goal.y - current.y) > .017;
      // Idle only animates the soft movement of hanging bags. Run the scene
      // more frequently while the visitor is moving the camera.
      if (now - previous >= (moving ? 14 : 43)) {
        previous = now;
        current.x += (goal.x - current.x) * .15;
        current.y += (goal.y - current.y) * .15;
        if (scene && sceneCanvas!.width && sceneCanvas!.height) {
          const narrow = sceneCanvas!.width < 700;
          scene.draw(sceneCanvas!.width, sceneCanvas!.height, anchorX, anchorY, scale,
            current.x * (narrow ? .034 : .027),
            current.y * (narrow ? .036 : .032), now / 1000);
          if (shell!.dataset.depthReady !== "true") shell!.dataset.depthReady = "true";
        } else if (moving) {
          shell!.style.setProperty("--iron-plane-x", `${current.x * -8}px`);
          shell!.style.setProperty("--iron-plane-y", `${current.y * -6}px`);
        }
      }
      if (scene || moving) start();
    }

    function prepare() {
      if (!inView || preference.matches) return;
      if (!scene && !failed && photo!.naturalWidth && map.naturalWidth) {
        scene = makeDepthScene(sceneCanvas!, photo!, map, src === heroPhoto && depthSrc === heroDepthMap);
        failed = !scene;
      }
      start();
    }

    const resize = new ResizeObserver(([entry]) => {
      const width = entry.contentRect.width;
      const height = entry.contentRect.height;
      if (!width || !height) return;
      const ratio = Math.min(window.devicePixelRatio || 1, 1.25, 1240 / width, 940 / height);
      sceneCanvas.width = Math.round(width * ratio);
      sceneCanvas.height = Math.round(height * ratio);
      start();
    });
    resize.observe(shell);
    const io = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      if (inView) prepare();
      else {
        cancelAnimationFrame(frame);
        frame = 0;
      }
    });
    io.observe(shell);

    const pointer = (event: PointerEvent) => {
      if (!inView || preference.matches) return;
      const bounds = surface.getBoundingClientRect();
      const strength = event.pointerType === "touch" ? .75 : 1;
      goal.x = clamp((event.clientX - bounds.left) / bounds.width * 2 - 1, -1, 1) * strength;
      goal.y = clamp((event.clientY - bounds.top) / bounds.height * 2 - 1, -1, 1) * strength;
      start();
    };
    const center = () => {
      goal.x = 0;
      goal.y = 0;
      start();
    };
    const orientation = (event: DeviceOrientationEvent) => {
      if (!inView || event.beta === null || event.gamma === null) return;
      const angle = screen.orientation?.angle ?? 0;
      if (!neutral || neutral.angle !== angle) neutral = { beta: event.beta, gamma: event.gamma, angle };
      const horizontal = clamp((event.gamma - neutral.gamma) / 20, -1, 1);
      const vertical = clamp((event.beta - neutral.beta) / 20, -1, 1);
      goal.x = angle === 90 ? vertical : angle === 270 ? -vertical : horizontal;
      goal.y = angle === 90 ? -horizontal : angle === 270 ? horizontal : vertical;
      start();
    };
    const listenForTilt = () => window.addEventListener("deviceorientation", orientation, { passive: true });
    const onPreference = () => {
      if (preference.matches) {
        cancelAnimationFrame(frame);
        frame = 0;
        delete shell.dataset.depthReady;
        shell.style.removeProperty("--iron-plane-x");
        shell.style.removeProperty("--iron-plane-y");
      } else {
        if (depthSrc && !map.src) map.src = depthSrc;
        prepare();
      }
    };
    const contextLost = (event: Event) => {
      event.preventDefault();
      delete shell.dataset.depthReady;
      scene = null;
      failed = true;
    };

    if (hasPermissionPrompt && window.matchMedia("(pointer: coarse)").matches && !preference.matches) {
      queueMicrotask(() => setTilt("available"));
    } else if (window.matchMedia("(pointer: coarse)").matches && !preference.matches) {
      listenForTilt();
    }
    surface.addEventListener("pointermove", pointer, { passive: true });
    surface.addEventListener("pointerleave", center);
    surface.addEventListener("pointercancel", center);
    surface.addEventListener("pointerup", center);
    shell.addEventListener("iron-tilt-enabled", listenForTilt);
    preference.addEventListener("change", onPreference);
    document.addEventListener("visibilitychange", start);
    sceneCanvas.addEventListener("webglcontextlost", contextLost);
    photo.addEventListener("load", prepare);
    map.addEventListener("load", prepare);
    if (depthSrc && !preference.matches) map.src = depthSrc;

    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
      io.disconnect();
      scene?.dispose();
      delete shell.dataset.depthReady;
      shell.style.removeProperty("--iron-plane-x");
      shell.style.removeProperty("--iron-plane-y");
      window.removeEventListener("deviceorientation", orientation);
      document.removeEventListener("visibilitychange", start);
      preference.removeEventListener("change", onPreference);
      sceneCanvas.removeEventListener("webglcontextlost", contextLost);
      surface.removeEventListener("pointermove", pointer);
      surface.removeEventListener("pointerleave", center);
      surface.removeEventListener("pointercancel", center);
      surface.removeEventListener("pointerup", center);
      shell.removeEventListener("iron-tilt-enabled", listenForTilt);
      photo.removeEventListener("load", prepare);
      map.removeEventListener("load", prepare);
    };
  }, [crop, depthSrc, scale, src]);

  async function enableTilt(event: MouseEvent<HTMLButtonElement>) {
    event.stopPropagation();
    const orientation = window.DeviceOrientationEvent as OrientationWithPermission | undefined;
    try {
      if (await orientation?.requestPermission?.() === "granted") {
        host.current?.dispatchEvent(new Event("iron-tilt-enabled"));
        setTilt("enabled");
      } else setTilt("unavailable");
    } catch {
      setTilt("unavailable");
    }
  }

  return (
    <span ref={host} className={`iron-depth ${className}`} style={{ "--iron-image-zoom": scale, "--iron-image-position": crop } as CSSProperties}>
      {/* eslint-disable-next-line @next/next/no-img-element -- The same decoded image is the WebGL texture and static fallback. */}
      <img ref={poster} className="iron-depth__poster" src={src} alt={alt} fetchPriority="high" decoding="async" />
      <canvas ref={canvas} className="iron-depth__canvas" aria-hidden="true" />
      <span className="iron-depth__chalk" aria-hidden="true" />
      {tilt === "available" && <button className="iron-depth__tilt" type="button" onClick={enableTilt}>Enable tilt</button>}
    </span>
  );
}

const noise = (seed: number) => {
  const number = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return number - Math.floor(number);
};

function photographCrop(
  target: CanvasRenderingContext2D,
  source: HTMLImageElement,
  width: number,
  height: number,
  position: string,
  zoom: number,
) {
  const [x, y] = position.split(" ");
  const scale = Math.max(width / source.naturalWidth, height / source.naturalHeight);
  const coverWidth = source.naturalWidth * scale;
  const coverHeight = source.naturalHeight * scale;
  target.drawImage(source,
    ((width - coverWidth) * axisPosition(x, .5) - width / 2) * zoom + width / 2,
    ((height - coverHeight) * axisPosition(y, .5) - height / 2) * zoom + height / 2,
    coverWidth * zoom, coverHeight * zoom,
  );
}

function portraitAnimation(context: CanvasRenderingContext2D, source: HTMLCanvasElement) {
  const sample = document.createElement("canvas");
  const { width, height } = source;
  const gap = Math.max(6, Math.sqrt(width * height / 1030));
  sample.width = Math.ceil(width / gap);
  sample.height = Math.ceil(height / gap);
  const sampler = sample.getContext("2d", { willReadFrequently: true });
  if (!sampler) return null;
  sampler.drawImage(source, 0, 0, sample.width, sample.height);
  const colors = sampler.getImageData(0, 0, sample.width, sample.height).data;
  const flecks = Array.from({ length: sample.width * sample.height }, (_, index) => {
    const n = index * 5;
    const x = index % sample.width * gap;
    const y = Math.floor(index / sample.width) * gap;
    const intensity = noise(n + 1);
    const pixel = index * 4;
    const radius = noise(n + 2) * width * .74;
    const angle = noise(n + 3) * Math.PI * 2;
    const luminance = .22 * colors[pixel] + .69 * colors[pixel + 1] + .09 * colors[pixel + 2];
    return {
      x,
      y,
      dx: Math.cos(angle) * radius,
      dy: Math.sin(angle) * radius - height * .10,
      size: gap * (.19 + intensity * .83),
      delay: noise(n + 4) * .29 + (1 - y / height) * .14,
      chalk: luminance > 100 ? "#e6dac4" : "#938a7a",
      color: `rgb(${colors[pixel]},${colors[pixel + 1]},${colors[pixel + 2]})`,
    };
  });

  return (progress: number) => {
    for (const fleck of flecks) {
      const step = clamp((progress - fleck.delay) / .61, 0, 1);
      if (step === 0) continue;
      const drift = (1 - step) ** 3;
      const x = fleck.x + fleck.dx * drift;
      const y = fleck.y + fleck.dy * drift;
      const size = fleck.size * (.35 + step * 1.12);
      context.globalAlpha = Math.min(step * 7, 1) * (step < .52 ? .8 : .95);
      context.fillStyle = step < .48 ? fleck.chalk : fleck.color;
      context.fillRect(x, y, size, size);
      if (step < .66 && fleck.size > gap * .71) {
        context.globalAlpha *= .35;
        context.fillStyle = fleck.chalk;
        context.fillRect(x - fleck.dx * drift * .1, y - 2, 1.3, 1.3);
      }
    }
  };
}

const bayer = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

function ditherAnimation(context: CanvasRenderingContext2D, source: HTMLCanvasElement) {
  const { width, height } = source;
  const tile = Math.max(8, Math.ceil(Math.sqrt(width * height / 335)));
  const columns = Math.ceil(width / tile);
  const rows = Math.ceil(height / tile);
  const pieces = Array.from({ length: columns * rows }, (_, index) => {
    const col = index % columns;
    const row = Math.floor(index / columns);
    const x = col * tile;
    const y = row * tile;
    const threshold = bayer[(row % 4) * 4 + col % 4] / 16;
    return {
      x,
      y,
      width: Math.min(tile, width - x),
      height: Math.min(tile, height - y),
      threshold,
      dx: (x - width / 2) * .33 + (noise(index * 2) - .5) * width * .57,
      dy: (y - height / 2) * .28 + (noise(index * 2 + 1) - .5) * height * .5,
    };
  });

  return (progress: number) => {
    const releasing = progress < .26;
    const intensity = releasing ? (progress / .26) ** .55 : (1 - (progress - .26) / .74) ** 2.4;
    for (const piece of pieces) {
      const displacement = Math.max(0, intensity - piece.threshold * .54);
      const x = piece.x + piece.dx * displacement;
      const y = piece.y + piece.dy * displacement;
      if (displacement > .09 && piece.threshold > .35) {
        context.fillStyle = piece.threshold > .68 ? "#b5242d" : "#dbd1bd";
        context.globalAlpha = .35 + piece.threshold * .4;
        context.fillRect(x, y, piece.width * (1 - displacement * .87), piece.height * (1 - displacement * .87));
      } else {
        context.globalAlpha = 1 - displacement * .32;
        context.drawImage(source, piece.x, piece.y, piece.width, piece.height, x, y, piece.width, piece.height);
      }
    }
  };
}

function AnimatedArtwork({
  src,
  alt,
  className = "",
  position = "50% 35%",
  zoom = 1,
  effect,
}: ArtworkProps & { effect: "particle" | "dither" }) {
  const figure = useRef<HTMLSpanElement>(null);
  const poster = useRef<HTMLImageElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const shell = figure.current;
    const photo = poster.current;
    const layer = canvas.current;
    const preference = window.matchMedia(reducedMotion);
    if (!shell || !photo || !layer || typeof IntersectionObserver === "undefined") return;
    let frame = 0;
    let intersecting = false;
    let started = false;

    function trigger() {
      if (started || !intersecting || preference.matches || !photo!.naturalWidth || !shell!.clientWidth || !shell!.clientHeight) return;
      started = true;
      const width = shell!.clientWidth;
      const height = shell!.clientHeight;
      const ratio = Math.min(1, 560 / width, 630 / height);
      layer!.width = Math.max(1, Math.round(width * ratio));
      layer!.height = Math.max(1, Math.round(height * ratio));
      const source = document.createElement("canvas");
      source.width = layer!.width;
      source.height = layer!.height;
      const sourceContext = source.getContext("2d");
      const context = layer!.getContext("2d");
      if (!context || !sourceContext) return;

      try {
        photographCrop(sourceContext, photo!, source.width, source.height, position, zoom);
        const render = effect === "particle" ? portraitAnimation(context, source) : ditherAnimation(context, source);
        if (!render) return;
        let beginning = 0;
        let previous = -Infinity;
        const duration = effect === "particle" ? 1120 : 920;
        const draw = (now: number) => {
          beginning ||= now;
          const elapsed = now - beginning;
          if (elapsed >= duration || preference.matches || !intersecting) {
            delete shell!.dataset.artworkAnimating;
            return;
          }
          if (now - previous >= 28) {
            previous = now;
            context.globalAlpha = 1;
            context.clearRect(0, 0, source.width, source.height);
            render(elapsed / duration);
            shell!.dataset.artworkAnimating = elapsed > duration * .69 ? "finishing" : "true";
          }
          frame = requestAnimationFrame(draw);
        };
        frame = requestAnimationFrame(draw);
      } catch {
        // Unreadable image pixels still leave the accessible poster in place.
        delete shell!.dataset.artworkAnimating;
      }
    }

    const threshold = effect === "particle" ? .55 : .35;
    const observer = new IntersectionObserver(([entry]) => {
      intersecting = entry.intersectionRatio >= threshold;
      if (intersecting) trigger();
    }, { threshold });
    observer.observe(shell);
    photo.addEventListener("load", trigger);
    preference.addEventListener("change", trigger);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
      delete shell.dataset.artworkAnimating;
      photo.removeEventListener("load", trigger);
      preference.removeEventListener("change", trigger);
    };
  }, [effect, position, src, zoom]);

  return (
    <span ref={figure} className={`iron-artwork iron-artwork--${effect} ${className}`} style={{ "--iron-image-zoom": zoom, "--iron-image-position": position } as CSSProperties}>
      {/* eslint-disable-next-line @next/next/no-img-element -- Canvas samples this poster, which remains the accessible original. */}
      <img ref={poster} src={src} alt={alt} loading="lazy" decoding="async" />
      <canvas ref={canvas} aria-hidden="true" />
    </span>
  );
}

export function ParticlePortrait(props: ArtworkProps) {
  return <AnimatedArtwork {...props} effect="particle" />;
}

export function DitherArtwork(props: ArtworkProps) {
  return <AnimatedArtwork {...props} effect="dither" />;
}
