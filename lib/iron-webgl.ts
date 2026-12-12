import {gymContactBounds, gymFragment, gymMaterialTiles, makeGymContactMap, type IronContactShadow, type IronFixture} from "./iron-gym-shaders";

export type Vec3 = readonly [number, number, number];
export type IronMaterial = {
  color: Vec3;
  kind?: "plain" | "concrete" | "metal" | "bag" | "floor" | "net" | "emissive" | "poster" | "leather" | "canvas" | "rubber" | "paint";
  opacity?: number;
  roughness?: number;
  metalness?: number;
  emissive?: number | Vec3;
  twoSided?: boolean;
  texture?: string | TexImageSource;
};

type MeshValues = readonly number[] | Float32Array;
type IndexValues = readonly number[] | Uint16Array | Uint32Array;
export type IronMesh = {
  positions: MeshValues;
  normals?: MeshValues;
  uv?: MeshValues;
  indices?: IndexValues;
  material: IronMaterial | string;
  motion?: {
    kind: "swing";
    pivot: Vec3;
    axis: Vec3;
    amplitude: number;
    speed: number;
    phase: number;
  };
};

export type IronCamera = {
  eye: Vec3;
  target: Vec3;
  fov?: number;
  roll?: number;
};

type RenderOptions = {
  background?: Vec3;
  fog?: Vec3;
  ambient?: number;
  density?: number;
  lightPosition?: Vec3;
  lightColor?: Vec3;
  lights?: readonly IronFixture[];
};

export type IronDrawable = {
  position: Vec3;
  rotation: Vec3;
  scale: Vec3;
  visible: boolean;
  opacity: number;
  remove: () => void;
};

export type IronParticles = {
  style?: "ambient" | "burst";
  count?: number;
  origin?: Vec3;
  spread?: Vec3;
  impulse?: number;
  size?: number;
  lifetime?: number;
  color?: Vec3;
  sizeVariation?: number;
  brightnessVariation?: number;
};

type ParticleEmitter = { origin: Vec3; startTime: number; visible: boolean; remove: () => void };

const zero: Vec3 = [0, 0, 0];
const one: Vec3 = [1, 1, 1];
const whitePixel = new Uint8Array([255,255,255,255]);
const fallbackMaterial: IronMaterial = { color: [.42, .4, .36] };
const kinds = { plain: 0, concrete: 1, metal: 2, bag: 3, floor: 4, net: 5, emissive: 6, poster: 7, leather: 8, canvas: 9, rubber: 10, paint: 11 };

const vertexCode = `
  attribute vec3 aPosition;
  attribute vec3 aNormal;
  attribute vec2 aUv;
  uniform mat4 uProjectionView;
  uniform mat4 uModel;
  uniform vec3 uNormalScale;
  varying vec3 vPoint;
  varying vec3 vNormal;
  varying vec2 vUv;
  void main() {
    vec4 world = uModel * vec4(aPosition, 1.);
    vPoint = world.xyz;
    vNormal = mat3(uModel) * (aNormal * uNormalScale);
    vUv = aUv;
    gl_Position = uProjectionView * world;
  }
`;

const fragmentCode = `
  precision mediump float;
  varying vec3 vPoint;
  varying vec3 vNormal;
  varying vec2 vUv;
  uniform vec3 uCamera;
  uniform vec3 uColor;
  uniform vec3 uFog;
  uniform vec3 uLightPosition;
  uniform vec3 uLightColor;
  uniform sampler2D uTexture;
  uniform float uUseTexture;
  uniform float uKind;
  uniform float uRoughness;
  uniform float uMetalness;
  uniform vec3 uEmissive;
  uniform float uOpacity;
  uniform float uAmbient;
  uniform float uFogDensity;

  float hash(vec3 value) {
    value = mod(value, 251.);
    return fract(sin(dot(value, vec3(69.41, 113.71, 43.31))) * 1931.23);
  }
  float noise(vec3 position) {
    vec3 base = floor(position);
    vec3 f = fract(position);
    vec3 w = f * f * (3. - 2. * f);
    float a = mix(hash(base), hash(base + vec3(1.,0.,0.)), w.x);
    float b = mix(hash(base + vec3(0.,1.,0.)), hash(base + vec3(1.,1.,0.)), w.x);
    float c = mix(hash(base + vec3(0.,0.,1.)), hash(base + vec3(1.,0.,1.)), w.x);
    float d = mix(hash(base + vec3(0.,1.,1.)), hash(base + vec3(1.,1.,1.)), w.x);
    return mix(mix(a,b,w.y), mix(c,d,w.y), w.z);
  }
  void main() {
    vec4 tex = vec4(1.);
    if (uUseTexture > .5) tex = texture2D(uTexture, vUv);
    float alpha = tex.a * uOpacity;
    if (alpha < .015) discard;
    vec3 base = uColor * tex.rgb;
    if (uKind > .5 && uKind < 1.5) {
      float grain = hash(floor(vPoint * 77.));
      float patch = noise(vPoint * 2.3);
      float stains = noise(vec3(vPoint.x * .48, vPoint.y * .19, vPoint.z * .53));
      base *= .76 + .27 * patch + .19 * grain + .16 * stains;
    }
    if (uKind > 2.5 && uKind < 3.5) {
      float leather = hash(floor(vPoint * 53.));
      base *= .84 + leather * .23;
    }
    if (uKind > 3.5 && uKind < 4.5) {
      float grain = hash(floor(vPoint * 57.));
      vec2 tile = abs(fract(vPoint.xz * .63) - .5);
      float seam = smoothstep(.492,.499,max(tile.x,tile.y));
      base *= (.8 + .24 * grain + .13 * noise(vPoint * 1.4)) * (1. - seam * .62);
    }
    if (uKind > 4.5 && uKind < 5.5) {
      vec2 mesh = abs(fract(vec2(vUv.x+vUv.y,vUv.x-vUv.y)*22.) - .5);
      if (min(mesh.x,mesh.y) > .06) discard;
    }

    vec3 normal = normalize(vNormal);
    if (!gl_FrontFacing) normal = -normal;
    vec3 light = normalize(uLightPosition - vPoint);
    vec3 view = normalize(uCamera - vPoint);
    float diffuse = max(dot(normal, light), 0.);
    float above = max(normal.y, .05);
    float rim = pow(1. - max(dot(view,normal),0.), 3.);
    vec3 halfVector = normalize(light + view);
    float specular = pow(max(dot(normal,halfVector),0.), mix(6.,84.,1.-uRoughness)) * diffuse;
    vec3 lit = base * (uAmbient * (.48 + .52 * above) + diffuse * uLightColor * .9);
    lit += uLightColor * (specular * mix(.12,.62,uMetalness) + rim * .035) * (.51 + uMetalness*.49);
    if (uKind > 6.5 && uKind < 7.5) lit = mix(base,lit,.24);
    if (uKind > 5.5 && uKind < 6.5) lit = base;
    lit += base * uEmissive;
    float distanceToEye = length(uCamera - vPoint);
    float haze = 1. - exp(-uFogDensity * distanceToEye * distanceToEye);
    if (uKind > 5.5 && uKind < 6.5) haze *= .3;
    gl_FragColor = vec4(mix(lit, uFog, haze), alpha);
  }
`;

const particleVertex = `
  attribute vec3 aSeed;
  attribute float aSize;
  uniform mat4 uProjectionView;
  uniform vec3 uOrigin;
  uniform vec3 uSpread;
  uniform float uSeconds;
  uniform float uImpulse;
  uniform float uLifetime;
  uniform float uParticleSize;
  uniform float uPixelHeight;
  uniform float uBurst;
  uniform float uSizeVariation;
  uniform float uBrightnessVariation;
  varying float vAlpha;
  varying float vBrightness;
  void main() {
    float offset = aSize * 19.;
    float age = max(uSeconds,0.) / uLifetime;
    vec3 randomVector = aSeed * 2. - 1.;
    vec3 pos;
    if (uBurst > .5) {
      float speed = .22 + aSize * .75;
      vec3 direction = normalize(vec3(randomVector.x, randomVector.y + .18, randomVector.z) + vec3(.001));
      float drag = 1. - exp(-age * 4.6);
      pos = uOrigin + direction * uImpulse * drag * speed + vec3(0., -age * age * .55, 0.);
      vAlpha = smoothstep(0.,.055,age) * (1. - smoothstep(.12,1.,age)) * (.33 + aSize * .55);
    } else {
      pos = uOrigin + randomVector * uSpread;
      pos.x += sin(uSeconds*.36 + offset)*.19;
      pos.y += sin(uSeconds*.29 + offset)*.23;
      pos.z += cos(uSeconds*.32 + offset)*.16;
      vAlpha = (.21 + .18 * sin(uSeconds*.49+offset)) * aSize;
    }
    vec4 projected = uProjectionView * vec4(pos,1.);
    gl_Position = projected;
    float particleGrain = .36 + aSize + uSizeVariation*(aSeed.z*aSeed.z-.33);
    gl_PointSize = clamp(uParticleSize * uPixelHeight / max(projected.w,1.) * particleGrain, 1., 17.);
    vBrightness = 1.+uBrightnessVariation*(aSeed.x*aSeed.x*1.7-.38);
  }
`;

const particleFragment = `
  precision mediump float;
  uniform vec3 uColor;
  varying float vAlpha;
  varying float vBrightness;
  void main() {
    float strength = (1. - smoothstep(.02,.5,length(gl_PointCoord-.5))) * vAlpha;
    gl_FragColor = vec4(uColor*vBrightness,strength);
  }
`;

function normalize(vector: Vec3): Vec3 {
  const length = Math.hypot(...vector) || 1;
  return [vector[0] / length, vector[1] / length, vector[2] / length];
}

function cross(a: Vec3, b: Vec3): Vec3 {
  return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
}

function dot(a: Vec3, b: Vec3) {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

export function ironPerspective(fov: number, aspect: number, near = .06, far = 72) {
  const scale = 1 / Math.tan(fov * Math.PI / 360);
  return new Float32Array([scale / aspect, 0, 0, 0, 0, scale, 0, 0, 0, 0, (far + near) / (near - far), -1, 0, 0, 2 * far * near / (near - far), 0]);
}

export function ironLookAt(eye: Vec3, target: Vec3, roll = 0) {
  const z = normalize([eye[0] - target[0], eye[1] - target[1], eye[2] - target[2]]);
  const x = normalize(cross([Math.sin(roll), Math.cos(roll), 0], z));
  const y = cross(z, x);
  return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, eye), -dot(y, eye), -dot(z, eye), 1]);
}

function multiply(a: Float32Array, b: Float32Array) {
  const result = new Float32Array(16);
  for (let column = 0; column < 4; column++) {
    const start = column * 4;
    for (let row = 0; row < 4; row++) {
      result[start + row] = a[row] * b[start] + a[row + 4] * b[start + 1] + a[row + 8] * b[start + 2] + a[row + 12] * b[start + 3];
    }
  }
  return result;
}

const identity = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);

function model(position: Vec3, rotation: Vec3, scale: Vec3) {
  if (position === zero && rotation === zero && scale === one) return identity;
  const [sx, sy, sz] = rotation.map(Math.sin);
  const [cx, cy, cz] = rotation.map(Math.cos);
  const [w, h, d] = scale;
  return new Float32Array([
    cy * cz * w, cy * sz * w, -sy * w, 0,
    (cz * sy * sx - sz * cx) * h, (sz * sy * sx + cz * cx) * h, cy * sx * h, 0,
    (cz * sy * cx + sz * sx) * d, (sz * sy * cx - cz * sx) * d, cy * cx * d, 0,
    ...position, 1,
  ]);
}

function swingModel(motion: NonNullable<IronMesh["motion"]>, seconds: number) {
  const [x, y, z] = normalize(motion.axis);
  const a = Math.sin(seconds * motion.speed + motion.phase) * motion.amplitude;
  const cosine = Math.cos(a);
  const sine = Math.sin(a);
  const inverse = 1 - cosine;
  const transform = new Float32Array([
    cosine + x*x*inverse, y*x*inverse + z*sine, z*x*inverse - y*sine, 0,
    x*y*inverse - z*sine, cosine + y*y*inverse, z*y*inverse + x*sine, 0,
    x*z*inverse + y*sine, y*z*inverse - x*sine, cosine + z*z*inverse, 0,
    0, 0, 0, 1,
  ]);
  const [px, py, pz] = motion.pivot;
  transform[12] = px - (transform[0]*px + transform[4]*py + transform[8]*pz);
  transform[13] = py - (transform[1]*px + transform[5]*py + transform[9]*pz);
  transform[14] = pz - (transform[2]*px + transform[6]*py + transform[10]*pz);
  return transform;
}

function withNormals(mesh: IronMesh) {
  if (mesh.normals && mesh.normals.length === mesh.positions.length) return mesh.normals;
  const normals = new Float32Array(mesh.positions.length);
  const count = mesh.indices?.length ?? mesh.positions.length / 3;
  for (let i = 0; i < count; i += 3) {
    const a = (mesh.indices?.[i] ?? i) * 3;
    const b = (mesh.indices?.[i + 1] ?? i + 1) * 3;
    const c = (mesh.indices?.[i + 2] ?? i + 2) * 3;
    const vertex = mesh.positions;
    const normal = cross(
      [vertex[b]-vertex[a],vertex[b+1]-vertex[a+1],vertex[b+2]-vertex[a+2]],
      [vertex[c]-vertex[a],vertex[c+1]-vertex[a+1],vertex[c+2]-vertex[a+2]],
    );
    for (const index of [a,b,c]) {
      normals[index] += normal[0];
      normals[index + 1] += normal[1];
      normals[index + 2] += normal[2];
    }
  }
  return normals;
}

function random(seed: number) {
  const value = Math.sin(seed * 47.613 + 18.63) * 16741.24;
  return value - Math.floor(value);
}

type Program = {
  program: WebGLProgram;
  uniform: (name: string) => WebGLUniformLocation | null;
  attribute: (name: string) => number;
};

function createProgram(gl: WebGLRenderingContext, vertexSource: string, fragmentSource: string, deferred = false): Program {
  const shaders: WebGLShader[] = [];
  const program = gl.createProgram();
  if (!program) throw new Error("WebGL program allocation failed");
  try {
    const sources = [[gl.VERTEX_SHADER, vertexSource], [gl.FRAGMENT_SHADER, fragmentSource]] as const;
    for (const [type, source] of sources) {
      const shader = gl.createShader(type);
      if (!shader) throw new Error("WebGL shader allocation failed");
      shaders.push(shader);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (!deferred && !gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader) ?? "WebGL compilation failed");
      gl.attachShader(program, shader);
    }
    gl.linkProgram(program);
    if (!deferred && !gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program) ?? "WebGL linking failed");
  } catch (error) {
    gl.deleteProgram(program);
    throw error;
  } finally {
    for (const shader of shaders) gl.deleteShader(shader);
  }
  const uniforms = new Map<string, WebGLUniformLocation | null>();
  const attributes = new Map<string, number>();
  return {
    program,
    uniform(name) {
      if (!uniforms.has(name)) uniforms.set(name, gl.getUniformLocation(program, name));
      return uniforms.get(name) ?? null;
    },
    attribute(name) {
      if (!attributes.has(name)) attributes.set(name, gl.getAttribLocation(program, name));
      return attributes.get(name) ?? -1;
    },
  };
}

type DrawRecord = { state: IronDrawable; material: IronMaterial; buffer: WebGLBuffer; index?: WebGLBuffer; vao?: WebGLVertexArrayObjectOES; count: number; indexType: number; motion?: IronMesh["motion"] };
type EmitterRecord = { state: ParticleEmitter; spec: IronParticles; buffer: WebGLBuffer; count: number };

export function createIronRenderer(canvas: HTMLCanvasElement, materialLibrary: Record<string, IronMaterial> = {}, {gym = false, antialias = false} = {}) {
  const context = canvas.getContext("webgl", {alpha: false, antialias, depth: true, powerPreference: "low-power"});
  if (!context) return null;
  const gl = context;
  const parallelCompiler = gym ? gl.getExtension("KHR_parallel_shader_compile") : null;
  let programState: "pending" | "ready" | "failed" = parallelCompiler ? "pending" : "ready";
  let surfaces: Program;
  let particles: Program;
  try {
    surfaces = createProgram(gl, vertexCode, gym ? gymFragment : fragmentCode,Boolean(parallelCompiler));
    particles = createProgram(gl, particleVertex, particleFragment,Boolean(parallelCompiler));
  } catch {
    return null;
  }

  const drawables = new Set<DrawRecord>();
  const emitters = new Set<EmitterRecord>();
  const sourceTextures = new Map<TexImageSource | string, WebGLTexture>();
  const vertexArrays = gym ? gl.getExtension("OES_vertex_array_object") : null;
  const white = gl.createTexture();
  if (!white) return null;
  gl.bindTexture(gl.TEXTURE_2D, white);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, whitePixel);
  let disposed = false;
  gl.enable(gl.DEPTH_TEST);
  gl.depthFunc(gl.LEQUAL);
  gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

  function programStatus() {
    if (programState !== "pending" || !parallelCompiler) return programState;
    if (gl.isContextLost()) return "failed";
    const completion = parallelCompiler.COMPLETION_STATUS_KHR;
    if (!gl.getProgramParameter(surfaces.program,completion) || !gl.getProgramParameter(particles.program,completion)) return "pending";
    programState = gl.getProgramParameter(surfaces.program,gl.LINK_STATUS)
      && gl.getProgramParameter(particles.program,gl.LINK_STATUS) ? "ready" : "failed";
    return programState;
  }

  function textureFor(source: TexImageSource | string, initial = whitePixel) {
    const known = sourceTextures.get(source);
    if (known) return known;
    const texture = gl.createTexture();
    if (!texture) return white;
    sourceTextures.set(source, texture);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, initial);
    const upload = (picture: TexImageSource) => {
      if (disposed || gl.isContextLost()) return;
      gl.bindTexture(gl.TEXTURE_2D, texture);
      try {
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, picture);
      } catch {
        // A blocked or undecodable texture leaves its material color in the scene.
      } finally {
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      }
    };
    if (typeof source === "string") {
      const image = new Image();
      image.onload = () => upload(image);
      image.src = source;
    } else upload(source);
    return texture;
  }

  const gymAtlas = gym ? textureFor("/iron-gym-materials.webp",new Uint8Array([132,128,128,255])) : null;
  let contactMap: WebGLTexture | null = null;

  function setContacts(shadows: readonly IronContactShadow[]) {
    if (!gym || !shadows.length) return;
    const sheet = makeGymContactMap(shadows);
    if (sheet) contactMap = textureFor(sheet);
  }

  function materialFor(input: IronMesh["material"]) {
    return typeof input === "string" ? materialLibrary[input] ?? fallbackMaterial : input;
  }

  function add(mesh: IronMesh): IronDrawable {
    const buffer = gl.createBuffer();
    if (!buffer) throw new Error("WebGL buffer allocation failed");
    const vertices = mesh.positions.length / 3;
    const interleaved = new Float32Array(vertices * 8);
    const normals = withNormals(mesh);
    for (let i = 0; i < vertices; i++) {
      const triple = i * 3;
      const offset = i * 8;
      interleaved[offset] = mesh.positions[triple];
      interleaved[offset + 1] = mesh.positions[triple + 1];
      interleaved[offset + 2] = mesh.positions[triple + 2];
      interleaved[offset + 3] = normals[triple];
      interleaved[offset + 4] = normals[triple + 1];
      interleaved[offset + 5] = normals[triple + 2];
      interleaved[offset + 6] = mesh.uv?.[i * 2] ?? 0;
      interleaved[offset + 7] = mesh.uv?.[i * 2 + 1] ?? 0;
    }
    const vao = vertexArrays?.createVertexArrayOES() ?? undefined;
    if (vao) vertexArrays?.bindVertexArrayOES(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, interleaved, gl.STATIC_DRAW);
    let index: WebGLBuffer | undefined;
    let indexType: number = gl.UNSIGNED_SHORT;
    if (mesh.indices) {
      index = gl.createBuffer() ?? undefined;
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, index ?? null);
      if (vertices > 65535) {
        if (!gl.getExtension("OES_element_index_uint")) throw new Error("Too many vertices for this WebGL context");
        indexType = gl.UNSIGNED_INT;
        gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(mesh.indices), gl.STATIC_DRAW);
      } else gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(mesh.indices), gl.STATIC_DRAW);
    }
    if (vao) {
      for (const [name,size,offset] of [["aPosition",3,0],["aNormal",3,12],["aUv",2,24]] as const) {
        const location = surfaces.attribute(name);
        if (location < 0) continue;
        gl.enableVertexAttribArray(location);
        gl.vertexAttribPointer(location,size,gl.FLOAT,false,32,offset);
      }
      vertexArrays?.bindVertexArrayOES(null);
    }

    const material = materialFor(mesh.material);
    if (material.texture) textureFor(material.texture);
    const state: IronDrawable = {
      position: zero, rotation: zero, scale: one, visible: true, opacity: 1,
      remove() {
        if (!drawables.delete(record)) return;
        gl.deleteBuffer(buffer);
        if (index) gl.deleteBuffer(index);
        if (vao) vertexArrays?.deleteVertexArrayOES(vao);
      },
    };
    const record = { state, buffer, index, vao, material, indexType, count: mesh.indices?.length ?? vertices, motion: mesh.motion };
    drawables.add(record);
    return state;
  }

  function addStatic(meshes: readonly IronMesh[]) {
    const groups = new Map<IronMaterial, IronMesh[]>();
    const dynamic: IronDrawable[] = [];
    const statics: IronDrawable[] = [];
    for (const mesh of meshes) {
      if (mesh.motion) {
        dynamic.push(add(mesh));
        continue;
      }
      const material = materialFor(mesh.material);
      if (!groups.has(material)) groups.set(material, []);
      groups.get(material)?.push(mesh);
    }
    for (const [material, group] of groups) {
      let positions: number[] = [];
      let normals: number[] = [];
      let uv: number[] = [];
      let indices: number[] = [];
      function flush() {
        if (!positions.length) return;
        statics.push(add({ positions, normals, uv, indices, material }));
        positions = [];
        normals = [];
        uv = [];
        indices = [];
      }
      for (const mesh of group) {
        const count = mesh.positions.length / 3;
        if (positions.length / 3 + count > 61000) flush();
        if (count > 61000) {
          statics.push(add(mesh));
          continue;
        }
        const offset = positions.length / 3;
        for (const value of mesh.positions) positions.push(value);
        for (const value of withNormals(mesh)) normals.push(value);
        if (mesh.uv) for (const value of mesh.uv) uv.push(value);
        else for (let i = 0; i < count * 2; i++) uv.push(0);
        if (mesh.indices) for (const index of mesh.indices) indices.push(index + offset);
        else for (let i = 0; i < count; i++) indices.push(i + offset);
      }
      flush();
    }
    return [...statics, ...dynamic];
  }

  function addParticles(spec: IronParticles = {}) {
    const buffer = gl.createBuffer();
    if (!buffer) throw new Error("WebGL particle buffer allocation failed");
    const count = spec.count ?? 180;
    const seeds = new Float32Array(count * 4);
    for (let index = 0; index < seeds.length; index++) seeds[index] = random(index);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, seeds, gl.STATIC_DRAW);
    const state: ParticleEmitter = {
      visible: true, origin: spec.origin ?? zero, startTime: 0,
      remove() {
        if (emitters.delete(record)) gl.deleteBuffer(buffer);
      },
    };
    const record = { state, spec, buffer, count };
    emitters.add(record);
    return state;
  }

  function vector(program: Program, name: string, value: Vec3) {
    gl.uniform3f(program.uniform(name), ...value);
  }

  function scalar(program: Program, name: string, value: number) {
    gl.uniform1f(program.uniform(name), value);
  }

  const enabled = new Set<number>();
  function attribute(program: Program, name: string, size: number, stride: number, offset: number) {
    const index = program.attribute(name);
    if (index < 0) return;
    gl.enableVertexAttribArray(index);
    enabled.add(index);
    gl.vertexAttribPointer(index, size, gl.FLOAT, false, stride, offset);
  }
  function resetAttributes() {
    for (const index of enabled) gl.disableVertexAttribArray(index);
    enabled.clear();
  }

  const swingMatrices = new Map<NonNullable<IronMesh["motion"]>,Float32Array>();

  function draw({ state, material, buffer, index, vao, count, indexType, motion }: DrawRecord, seconds: number) {
    const transform = model(state.position, state.rotation, state.scale);
    let swing = motion ? swingMatrices.get(motion) : undefined;
    if (motion && !swing) {
      swing = swingModel(motion,seconds);
      swingMatrices.set(motion,swing);
    }
    gl.uniformMatrix4fv(surfaces.uniform("uModel"), false, swing ? transform === identity ? swing : multiply(transform,swing) : transform);
    vector(surfaces,"uNormalScale",state.scale === one ? one : [1/(state.scale[0]**2 || 1),1/(state.scale[1]**2 || 1),1/(state.scale[2]**2 || 1)]);
    vector(surfaces,"uColor",material.color);
    scalar(surfaces,"uOpacity",(material.opacity ?? 1) * state.opacity);
    scalar(surfaces,"uKind",kinds[material.kind ?? "plain"]);
    scalar(surfaces,"uRoughness",material.roughness ?? .7);
    scalar(surfaces,"uMetalness",material.metalness ?? 0);
    const emission = material.emissive;
    vector(surfaces,"uEmissive",typeof emission === "number" ? [emission,emission,emission] : emission ?? zero);
    scalar(surfaces,"uUseTexture",material.texture ? 1 : 0);
    if (gym) vector(surfaces,"uGymTile",gymMaterialTiles[material.kind ?? "plain"]);
    gl.bindTexture(gl.TEXTURE_2D,material.texture ? textureFor(material.texture) : white);
    if (vao) vertexArrays?.bindVertexArrayOES(vao);
    else {
      if (vertexArrays) vertexArrays.bindVertexArrayOES(null);
      gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
      attribute(surfaces,"aPosition",3,32,0);
      attribute(surfaces,"aNormal",3,32,12);
      attribute(surfaces,"aUv",2,32,24);
      if (index) gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,index);
    }
    if (index) gl.drawElements(gl.TRIANGLES,count,indexType,0);
    else gl.drawArrays(gl.TRIANGLES,0,count);
  }

  return {
    add,
    addStatic,
    addParticles,
    setContacts,
    programStatus,
    resize(width: number, height: number, { density = 1, maxPixels = 620000 } = {}) {
      if (!(width > 0 && height > 0)) return;
      const scale = Math.min(density,Math.sqrt(maxPixels/(width*height)));
      const w = Math.max(1,Math.round(width * scale));
      const h = Math.max(1,Math.round(height * scale));
      if (canvas.width !== w) canvas.width = w;
      if (canvas.height !== h) canvas.height = h;
    },
    render(camera: IronCamera, seconds = 0, options: RenderOptions = {}) {
      if (disposed || gl.isContextLost()) return false;
      const background = options.background ?? [.025,.023,.021];
      const fog = options.fog ?? [.16,.13,.101];
      const projectionView = multiply(ironPerspective(camera.fov ?? 62,canvas.width/canvas.height),ironLookAt(camera.eye,camera.target,camera.roll));
      gl.viewport(0,0,canvas.width,canvas.height);
      gl.clearColor(...background,1);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.useProgram(surfaces.program);
      swingMatrices.clear();
      gl.uniformMatrix4fv(surfaces.uniform("uProjectionView"),false,projectionView);
      vector(surfaces,"uCamera",camera.eye);
      vector(surfaces,"uFog",fog);
      vector(surfaces,"uLightPosition",options.lightPosition ?? [2.6,5.8,2.5]);
      vector(surfaces,"uLightColor",options.lightColor ?? [1.18,1.025,.86]);
      scalar(surfaces,"uAmbient",options.ambient ?? .41);
      scalar(surfaces,"uFogDensity",options.density ?? .0025);
      if (gym) {
        gl.activeTexture(gl.TEXTURE1);
        gl.bindTexture(gl.TEXTURE_2D,gymAtlas);
        gl.uniform1i(surfaces.uniform("uGymMaterials"),1);
        gl.activeTexture(gl.TEXTURE2);
        gl.bindTexture(gl.TEXTURE_2D,contactMap ?? white);
        gl.uniform1i(surfaces.uniform("uContacts"),2);
        gl.uniform4f(surfaces.uniform("uContactBounds"),...gymContactBounds);
        scalar(surfaces,"uHasContacts",contactMap ? 1 : 0);
        for (let index = 0; index < 4; index++) {
          const lamp = options.lights?.[index];
          gl.uniform4f(surfaces.uniform(`uFixtures[${index}]`),...(lamp?.position ?? zero),lamp ? 1/(lamp.range*lamp.range) : 0);
          vector(surfaces,`uFixtureColor[${index}]`,lamp?.color ?? zero);
        }
      }
      gl.activeTexture(gl.TEXTURE0);
      gl.uniform1i(surfaces.uniform("uTexture"),0);
      const translucent: DrawRecord[] = [];
      const roomShell: DrawRecord[] = [];
      for (const record of drawables) {
        if (!record.state.visible) continue;
        if (record.material.texture || (record.material.opacity ?? 1) * record.state.opacity < .999) translucent.push(record);
        else if (gym && (record.material.kind === "concrete" || record.material.kind === "floor" || record.material.kind === "paint" || record.material.kind === "rubber")) roomShell.push(record);
        else draw(record,seconds);
      }
      for (const record of roomShell) draw(record,seconds);
      gl.enable(gl.BLEND);
      gl.depthMask(false);
      function distance(record: DrawRecord) {
        const position = record.state.position;
        return (position[0]-camera.eye[0])**2+(position[1]-camera.eye[1])**2+(position[2]-camera.eye[2])**2;
      }
      translucent.sort((a,b)=>distance(b)-distance(a));
      for (const record of translucent) draw(record,seconds);
      vertexArrays?.bindVertexArrayOES(null);
      resetAttributes();
      gl.useProgram(particles.program);
      gl.uniformMatrix4fv(particles.uniform("uProjectionView"),false,projectionView);
      for (const {state,spec,buffer,count} of emitters) {
        const time = seconds - state.startTime;
        const lifetime = spec.lifetime ?? 1.5;
        if (!state.visible || time < 0 || (spec.style === "burst" && time > lifetime)) continue;
        vector(particles,"uOrigin",state.origin);
        vector(particles,"uSpread",spec.spread ?? [5,3,8]);
        vector(particles,"uColor",spec.color ?? [.99,.89,.72]);
        scalar(particles,"uSeconds",time);
        scalar(particles,"uImpulse",spec.impulse ?? 2.6);
        scalar(particles,"uLifetime",lifetime);
        scalar(particles,"uParticleSize",spec.size ?? .04);
        scalar(particles,"uPixelHeight",canvas.height);
        scalar(particles,"uBurst",spec.style === "burst" ? 1 : 0);
        scalar(particles,"uSizeVariation",spec.sizeVariation ?? 0);
        scalar(particles,"uBrightnessVariation",spec.brightnessVariation ?? 0);
        gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
        attribute(particles,"aSeed",3,16,0);
        attribute(particles,"aSize",1,16,12);
        gl.drawArrays(gl.POINTS,0,count);
      }
      resetAttributes();
      gl.depthMask(true);
      gl.disable(gl.BLEND);
      return true;
    },
    dispose() {
      disposed = true;
      for (const record of drawables) record.state.remove();
      for (const record of emitters) record.state.remove();
      for (const texture of sourceTextures.values()) gl.deleteTexture(texture);
      sourceTextures.clear();
      gl.deleteTexture(white);
      gl.deleteProgram(surfaces.program);
      gl.deleteProgram(particles.program);
    },
  };
}

export type IronRenderer = NonNullable<ReturnType<typeof createIronRenderer>>;

export function ironPlane(width: number, height: number, material: IronMesh["material"]): IronMesh {
  const x = width / 2;
  const y = height / 2;
  return {
    positions: [-x,-y,0,x,-y,0,x,y,0,-x,y,0],
    normals: [0,0,1,0,0,1,0,0,1,0,0,1],
    uv: [0,0,1,0,1,1,0,1],
    indices: [0,1,2,0,2,3],
    material,
  };
}

export function ironBox(width: number, height: number, depth: number, material: IronMesh["material"]): IronMesh {
  const x = width / 2;
  const y = height / 2;
  const z = depth / 2;
  const faces = [
    [[-x,-y,z],[x,-y,z],[x,y,z],[-x,y,z],[0,0,1]],
    [[x,-y,-z],[-x,-y,-z],[-x,y,-z],[x,y,-z],[0,0,-1]],
    [[x,-y,z],[x,-y,-z],[x,y,-z],[x,y,z],[1,0,0]],
    [[-x,-y,-z],[-x,-y,z],[-x,y,z],[-x,y,-z],[-1,0,0]],
    [[-x,y,z],[x,y,z],[x,y,-z],[-x,y,-z],[0,1,0]],
    [[-x,-y,-z],[x,-y,-z],[x,-y,z],[-x,-y,z],[0,-1,0]],
  ];
  const positions: number[] = [];
  const normals: number[] = [];
  const uv: number[] = [];
  const indices: number[] = [];
  for (const [index,face] of faces.entries()) {
    const start = index * 4;
    positions.push(...face.slice(0,4).flat());
    for (let i = 0; i < 4; i++) normals.push(...face[4]);
    uv.push(0,0,1,0,1,1,0,1);
    indices.push(start,start+1,start+2,start,start+2,start+3);
  }
  return { positions,normals,uv,indices,material };
}

export function ironSphere(radius: number, material: IronMesh["material"], slices = 16, rings = 10): IronMesh {
  const positions: number[] = [];
  const normals: number[] = [];
  const uv: number[] = [];
  const indices: number[] = [];
  for (let row = 0; row <= rings; row++) {
    const latitude = Math.PI * row / rings;
    for (let col = 0; col <= slices; col++) {
      const longitude = Math.PI * 2 * col / slices;
      const normal: Vec3 = [Math.sin(latitude)*Math.cos(longitude),Math.cos(latitude),Math.sin(latitude)*Math.sin(longitude)];
      positions.push(normal[0]*radius,normal[1]*radius,normal[2]*radius);
      normals.push(...normal);
      uv.push(col/slices,1-row/rings);
      if (col === slices || row === rings) continue;
      const a = row * (slices + 1) + col;
      const b = a + slices + 1;
      indices.push(a,a+1,b,b,a+1,b+1);
    }
  }
  return { positions,normals,uv,indices,material };
}

export function ironCylinder(radius: number, height: number, material: IronMesh["material"], segments = 16): IronMesh {
  const positions: number[] = [];
  const normals: number[] = [];
  const uv: number[] = [];
  const indices: number[] = [];
  const half = height / 2;
  for (let i = 0; i <= segments; i++) {
    const theta = 2 * Math.PI * i / segments;
    const x = Math.cos(theta);
    const z = Math.sin(theta);
    positions.push(x*radius,-half,z*radius,x*radius,half,z*radius);
    normals.push(x,0,z,x,0,z);
    uv.push(i/segments,0,i/segments,1);
    if (i < segments) indices.push(2*i,2*i+1,2*i+2,2*i+2,2*i+1,2*i+3);
  }
  for (const sign of [1,-1]) {
    const start = positions.length / 3;
    positions.push(0,sign*half,0);
    normals.push(0,sign,0);
    uv.push(.5,.5);
    for (let i = 0; i <= segments; i++) {
      const theta = 2 * Math.PI * i / segments * sign;
      const x = Math.cos(theta);
      const z = Math.sin(theta);
      positions.push(x*radius,sign*half,z*radius);
      normals.push(0,sign,0);
      uv.push(.5+x*.5,.5+z*.5);
      if (i < segments) indices.push(start,start+i+2,start+i+1);
    }
  }
  return { positions,normals,uv,indices,material };
}
