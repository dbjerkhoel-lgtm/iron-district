export type IronVec2 = readonly [number, number];
export type IronVec3 = readonly [number, number, number];

export type IronMaterial = {
  color: IronVec3;
  roughness?: number;
  metalness?: number;
  kind?: "concrete" | "metal" | "bag" | "floor" | "net" | "emissive" | "canvas" | "rubber" | "paint" | "leather";
  texture?: string;
  emissive?: IronVec3;
  opacity?: number;
  doubleSided?: boolean;
  repeat?: IronVec2;
};

export type IronMeshMotion = {
  kind: "swing";
  pivot: IronVec3;
  axis: IronVec3;
  amplitude: number;
  speed: number;
  phase: number;
};

export type IronMesh = {
  name: string;
  positions: readonly number[];
  normals: readonly number[];
  uv: readonly number[];
  indices: readonly number[];
  material: IronMaterial;
  motion?: IronMeshMotion;
  castShadow?: boolean;
  receiveShadow?: boolean;
};

type Geometry = {
  positions: number[];
  normals: number[];
  uv: number[];
  indices: number[];
};

const v3 = {
  add: (a: IronVec3, b: IronVec3): IronVec3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]],
  sub: (a: IronVec3, b: IronVec3): IronVec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
  scale: (a: IronVec3, n: number): IronVec3 => [a[0] * n, a[1] * n, a[2] * n],
  cross: (a: IronVec3, b: IronVec3): IronVec3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  length: (a: IronVec3) => Math.hypot(a[0], a[1], a[2]),
  normalize(a: IronVec3): IronVec3 {
    const n = v3.length(a) || 1;
    return [a[0] / n, a[1] / n, a[2] / n];
  },
};

export const ironRoomMaterials = {
  floor: { color: [0.205, 0.19, 0.165], roughness: 0.94, metalness: 0.02, kind: "floor", repeat: [5, 8] },
  floorWear: { color: [0.28, 0.245, 0.2], roughness: 0.99, kind: "floor" },
  wall: { color: [0.205, 0.19, 0.168], roughness: 0.97, kind: "concrete", repeat: [4, 2] },
  wallWarm: { color: [0.29, 0.235, 0.185], roughness: 0.96, kind: "concrete" },
  steel: { color: [0.19, 0.205, 0.21], roughness: 0.56, metalness: 0.72, kind: "metal" },
  wornSteel: { color: [0.26, 0.225, 0.19], roughness: 0.68, metalness: 0.58, kind: "metal" },
  redSteel: { color: [0.68, 0.075, 0.045], roughness: 0.62, metalness: 0.42, kind: "metal" },
  rope: { color: [0.19, 0.16, 0.13], roughness: 0.78, metalness: 0.05, kind: "metal" },
  ropeRed: { color: [0.74, 0.055, 0.032], roughness: 0.72, metalness: 0.04, kind: "metal" },
  mat: { color: [0.11, 0.125, 0.13], roughness: 0.83, metalness: 0.01, kind: "floor" },
  bag: { color: [0.105, 0.115, 0.12], roughness: 0.72, metalness: 0.02, kind: "bag" },
  net: { color: [0.24, 0.225, 0.195], roughness: 0.62, metalness: 0.58, kind: "net", doubleSided: true },
  light: { color: [1, 0.68, 0.34], emissive: [1, 0.42, 0.12], roughness: 0.2, kind: "emissive" },
  lightCool: { color: [0.82, 0.86, 0.82], emissive: [0.7, 0.76, 0.7], roughness: 0.18, kind: "emissive" },
  lightShaft: { color: [0.94, 0.72, 0.46], emissive: [0.035, 0.02, 0.008], opacity: 0.018, doubleSided: true, kind: "emissive" },
  poster: { color: [0.82, 0.77, 0.67], roughness: 0.82, kind: "concrete", texture: "/og.png" },
  canvas: { color: [0.22, 0.19, 0.155], roughness: 0.9, metalness: 0, kind: "canvas", repeat: [4, 4] },
  rubber: { color: [0.075, 0.082, 0.08], roughness: 0.93, metalness: 0, kind: "rubber" },
  paint: { color: [0.32, 0.055, 0.035], roughness: 0.82, metalness: 0.05, kind: "paint" },
  leather: { color: [0.105, 0.075, 0.055], roughness: 0.73, metalness: 0, kind: "leather" },
  redLeather: { color: [0.48, 0.035, 0.022], roughness: 0.76, metalness: 0, kind: "leather" },
} as const satisfies Record<string, IronMaterial>;

function emptyGeometry(): Geometry {
  return { positions: [], normals: [], uv: [], indices: [] };
}

function quad(g: Geometry, a: IronVec3, b: IronVec3, c: IronVec3, d: IronVec3, normal: IronVec3) {
  const offset = g.positions.length / 3;
  g.positions.push(...a, ...b, ...c, ...d);
  for (let i = 0; i < 4; i += 1) g.normals.push(...normal);
  g.uv.push(0, 0, 1, 0, 1, 1, 0, 1);
  g.indices.push(offset, offset + 1, offset + 2, offset, offset + 2, offset + 3);
}

function boxGeometry(center: IronVec3, size: IronVec3): Geometry {
  const [cx, cy, cz] = center;
  const [x, y, z] = size.map(n => n / 2) as [number, number, number];
  const g = emptyGeometry();
  quad(g, [cx - x, cy - y, cz + z], [cx + x, cy - y, cz + z], [cx + x, cy + y, cz + z], [cx - x, cy + y, cz + z], [0, 0, 1]);
  quad(g, [cx + x, cy - y, cz - z], [cx - x, cy - y, cz - z], [cx - x, cy + y, cz - z], [cx + x, cy + y, cz - z], [0, 0, -1]);
  quad(g, [cx + x, cy - y, cz + z], [cx + x, cy - y, cz - z], [cx + x, cy + y, cz - z], [cx + x, cy + y, cz + z], [1, 0, 0]);
  quad(g, [cx - x, cy - y, cz - z], [cx - x, cy - y, cz + z], [cx - x, cy + y, cz + z], [cx - x, cy + y, cz - z], [-1, 0, 0]);
  quad(g, [cx - x, cy + y, cz + z], [cx + x, cy + y, cz + z], [cx + x, cy + y, cz - z], [cx - x, cy + y, cz - z], [0, 1, 0]);
  quad(g, [cx - x, cy - y, cz - z], [cx + x, cy - y, cz - z], [cx + x, cy - y, cz + z], [cx - x, cy - y, cz + z], [0, -1, 0]);
  return g;
}

function shaftFrustumGeometry(
  top: IronVec3,
  bottomY: number,
  topSize: IronVec2,
  bottomSize: IronVec2,
): Geometry {
  const [x, , z] = top;
  const [tx, tz] = topSize.map(value => value / 2) as [number, number];
  const [bx, bz] = bottomSize.map(value => value / 2) as [number, number];
  const a: IronVec3 = [x - tx, top[1], z - tz];
  const b: IronVec3 = [x + tx, top[1], z - tz];
  const c: IronVec3 = [x + tx, top[1], z + tz];
  const d: IronVec3 = [x - tx, top[1], z + tz];
  const e: IronVec3 = [x - bx, bottomY, z - bz];
  const f: IronVec3 = [x + bx, bottomY, z - bz];
  const h: IronVec3 = [x + bx, bottomY, z + bz];
  const i: IronVec3 = [x - bx, bottomY, z + bz];
  const geometry = emptyGeometry();
  quad(geometry, a, b, f, e, v3.normalize(v3.cross(v3.sub(b, a), v3.sub(e, a))));
  quad(geometry, b, c, h, f, v3.normalize(v3.cross(v3.sub(c, b), v3.sub(f, b))));
  quad(geometry, c, d, i, h, v3.normalize(v3.cross(v3.sub(d, c), v3.sub(h, c))));
  quad(geometry, d, a, e, i, v3.normalize(v3.cross(v3.sub(a, d), v3.sub(i, d))));
  return geometry;
}

function beamGeometry(start: IronVec3, end: IronVec3, width: number, depth = width): Geometry {
  const axis = v3.normalize(v3.sub(end, start));
  const ref: IronVec3 = Math.abs(axis[1]) < 0.92 ? [0, 1, 0] : [1, 0, 0];
  const side = v3.scale(v3.normalize(v3.cross(ref, axis)), width / 2);
  const up = v3.scale(v3.normalize(v3.cross(axis, side)), depth / 2);
  const p = [
    v3.add(v3.add(start, side), up), v3.add(v3.sub(start, side), up), v3.sub(v3.sub(start, side), up), v3.add(v3.sub(start, up), side),
    v3.add(v3.add(end, side), up), v3.add(v3.sub(end, side), up), v3.sub(v3.sub(end, side), up), v3.add(v3.sub(end, up), side),
  ];
  const g = emptyGeometry();
  quad(g, p[0], p[4], p[5], p[1], v3.normalize(up));
  quad(g, p[3], p[2], p[6], p[7], v3.scale(v3.normalize(up), -1));
  quad(g, p[0], p[3], p[7], p[4], v3.normalize(side));
  quad(g, p[1], p[5], p[6], p[2], v3.scale(v3.normalize(side), -1));
  quad(g, p[4], p[7], p[6], p[5], axis);
  quad(g, p[0], p[1], p[2], p[3], v3.scale(axis, -1));
  return g;
}

function chainLinkPanel(from: IronVec3, to: IronVec3, base: number, top: number): Geometry {
  const panelWidth = Math.hypot(to[0]-from[0],to[2]-from[2]);
  const axis: IronVec3 = [(to[0]-from[0])/panelWidth,0,(to[2]-from[2])/panelWidth];
  const outward: IronVec3 = [-axis[2],0,axis[0]];
  const panelHeight = top-base;
  const spacing = .22;
  const wires: Geometry[] = [];
  for (const slope of [-1,1]) {
    const offsetDepth = slope*.009;
    for (let column = -Math.ceil(panelHeight/spacing); column <= Math.ceil((panelWidth+panelHeight)/spacing); column++) {
      const origin = column*spacing;
      const left = -origin/slope;
      const right = (panelWidth-origin)/slope;
      const low = Math.max(0,Math.min(left,right));
      const high = Math.min(panelHeight,Math.max(left,right));
      if (high-low < .035) continue;
      const wirePoint = (height: number): IronVec3 => [
        from[0]+axis[0]*(origin+slope*height)+outward[0]*offsetDepth,
        base+height,
        from[2]+axis[2]*(origin+slope*height)+outward[2]*offsetDepth,
      ];
      wires.push(beamGeometry(wirePoint(low),wirePoint(high),.013,.013));
    }
  }
  return mergeGeometry(wires);
}

function cylinderGeometry(start: IronVec3, end: IronVec3, radius: number, segments = 12): Geometry {
  const axis = v3.normalize(v3.sub(end, start));
  const ref: IronVec3 = Math.abs(axis[1]) < 0.92 ? [0, 1, 0] : [1, 0, 0];
  const tangent = v3.normalize(v3.cross(ref, axis));
  const bitangent = v3.normalize(v3.cross(axis, tangent));
  const g = emptyGeometry();
  for (let i = 0; i < segments; i += 1) {
    const a = i / segments * Math.PI * 2;
    const b = (i + 1) / segments * Math.PI * 2;
    const ra = v3.add(v3.scale(tangent, Math.cos(a)), v3.scale(bitangent, Math.sin(a)));
    const rb = v3.add(v3.scale(tangent, Math.cos(b)), v3.scale(bitangent, Math.sin(b)));
    quad(g, v3.add(start, v3.scale(ra, radius)), v3.add(end, v3.scale(ra, radius)), v3.add(end, v3.scale(rb, radius)), v3.add(start, v3.scale(rb, radius)), v3.normalize(v3.add(ra, rb)));
  }
  const startCenter = g.positions.length / 3;
  g.positions.push(...start); g.normals.push(...v3.scale(axis, -1)); g.uv.push(0.5, 0.5);
  const endCenter = g.positions.length / 3;
  g.positions.push(...end); g.normals.push(...axis); g.uv.push(0.5, 0.5);
  for (let i = 0; i < segments; i += 1) {
    const a = i / segments * Math.PI * 2;
    const b = (i + 1) / segments * Math.PI * 2;
    const ra = v3.add(v3.scale(tangent, Math.cos(a)), v3.scale(bitangent, Math.sin(a)));
    const rb = v3.add(v3.scale(tangent, Math.cos(b)), v3.scale(bitangent, Math.sin(b)));
    const sa = g.positions.length / 3;
    g.positions.push(...v3.add(start, v3.scale(ra, radius)), ...v3.add(start, v3.scale(rb, radius)));
    g.normals.push(...v3.scale(axis, -1), ...v3.scale(axis, -1)); g.uv.push(0, 0, 1, 0); g.indices.push(startCenter, sa + 1, sa);
    const ea = g.positions.length / 3;
    g.positions.push(...v3.add(end, v3.scale(ra, radius)), ...v3.add(end, v3.scale(rb, radius)));
    g.normals.push(...axis, ...axis); g.uv.push(0, 0, 1, 0); g.indices.push(endCenter, ea, ea + 1);
  }
  return g;
}

function latheGeometry(
  center: IronVec3,
  profile: readonly (readonly [height: number, radius: number])[],
  segments = 18,
): Geometry {
  const g = emptyGeometry();
  for (let row = 0; row < profile.length; row += 1) {
    const [height, radius] = profile[row];
    const previous = profile[Math.max(0, row - 1)];
    const next = profile[Math.min(profile.length - 1, row + 1)];
    const slope = (next[1] - previous[1]) / Math.max(0.001, next[0] - previous[0]);
    for (let segment = 0; segment <= segments; segment += 1) {
      const angle = segment / segments * Math.PI * 2;
      const x = Math.cos(angle);
      const z = Math.sin(angle);
      const normal = v3.normalize([x, -slope, z]);
      g.positions.push(center[0] + x * radius, center[1] + height, center[2] + z * radius);
      g.normals.push(...normal);
      g.uv.push(segment / segments, row / Math.max(1, profile.length - 1));
      if (row === profile.length - 1 || segment === segments) continue;
      const a = row * (segments + 1) + segment;
      const b = a + segments + 1;
      g.indices.push(a, a + 1, b, b, a + 1, b + 1);
    }
  }
  return g;
}

function chainLinkGeometry(
  center: IronVec3,
  planeNormal: IronVec3,
  halfWidth = 0.052,
  halfHeight = 0.09,
  tube = 0.014,
  segments = 10,
  tubeSegments = 4,
): Geometry {
  const g = emptyGeometry();
  const normal = v3.normalize(planeNormal);
  const vertical: IronVec3 = [0, 1, 0];
  const horizontal = v3.normalize(v3.cross(vertical, normal));
  for (let segment = 0; segment <= segments; segment += 1) {
    const angle = segment / segments * Math.PI * 2;
    const outward = v3.normalize(v3.add(v3.scale(horizontal, Math.cos(angle)), v3.scale(vertical, Math.sin(angle))));
    const curve = v3.add(center, v3.add(v3.scale(horizontal, Math.cos(angle) * halfWidth), v3.scale(vertical, Math.sin(angle) * halfHeight)));
    for (let side = 0; side <= tubeSegments; side += 1) {
      const sideAngle = side / tubeSegments * Math.PI * 2;
      const radial = v3.normalize(v3.add(v3.scale(outward, Math.cos(sideAngle)), v3.scale(normal, Math.sin(sideAngle))));
      const point = v3.add(curve, v3.scale(radial, tube));
      g.positions.push(...point);
      g.normals.push(...radial);
      g.uv.push(segment / segments, side / tubeSegments);
      if (segment === segments || side === tubeSegments) continue;
      const a = segment * (tubeSegments + 1) + side;
      const b = a + tubeSegments + 1;
      g.indices.push(a, b, a + 1, a + 1, b, b + 1);
    }
  }
  return g;
}

function chainRunGeometry(start: IronVec3, end: IronVec3): Geometry {
  const distance = v3.length(v3.sub(end, start));
  const links = Math.max(2, Math.ceil(distance / 0.14));
  const parts: Geometry[] = [];
  for (let index = 0; index < links; index += 1) {
    const amount = (index + 0.5) / links;
    const center = v3.add(start, v3.scale(v3.sub(end, start), amount));
    parts.push(chainLinkGeometry(center, index % 2 ? [1, 0, 0] : [0, 0, 1]));
  }
  return mergeGeometry(parts);
}

function heavyBagGeometry(x: number, z: number, bottom: number, top: number, radius: number): Geometry {
  const height = top - bottom;
  const parts: Geometry[] = [
    latheGeometry([x, bottom, z], [
      [0, radius * 0.58], [height * 0.045, radius * 0.88], [height * 0.11, radius],
      [height * 0.82, radius], [height * 0.92, radius * 0.93], [height, radius * 0.62],
    ], 20),
    cylinderGeometry([x, bottom + height * 0.11, z], [x, bottom + height * 0.14, z], radius * 1.012, 20),
    cylinderGeometry([x, bottom + height * 0.84, z], [x, bottom + height * 0.87, z], radius * 1.012, 20),
  ];
  for (const angle of [0, Math.PI / 2, Math.PI, Math.PI * 1.5]) {
    const seamX = x + Math.cos(angle) * radius * 1.006;
    const seamZ = z + Math.sin(angle) * radius * 1.006;
    parts.push(beamGeometry([seamX, bottom + height * 0.15, seamZ], [seamX, bottom + height * 0.83, seamZ], 0.016, 0.011));
  }
  for (const offset of [-0.27, 0.27]) {
    parts.push(beamGeometry([x + offset, top - 0.05, z], [x + offset * 0.62, top + 0.47, z], 0.075, 0.035));
  }
  return mergeGeometry(parts);
}

function mergeGeometry(items: Geometry[]): Geometry {
  const merged = emptyGeometry();
  for (const item of items) {
    const offset = merged.positions.length / 3;
    merged.positions.push(...item.positions); merged.normals.push(...item.normals); merged.uv.push(...item.uv);
    merged.indices.push(...item.indices.map(index => index + offset));
  }
  return merged;
}

function buildIronRoomMeshes(): IronMesh[] {
  const batches = new Map<keyof typeof ironRoomMaterials, Geometry[]>();
  const moving: IronMesh[] = [];
  const add = (material: keyof typeof ironRoomMaterials, geometry: Geometry) => {
    const batch = batches.get(material) ?? [];
    batch.push(geometry);
    batches.set(material, batch);
  };

  // Concrete shell, with a second training bay behind the first-person position.
  add("floor", boxGeometry([0, -0.14, -1], [16.4, 0.28, 22.5]));
  add("wall", boxGeometry([0, 3.15, -12.15], [16.4, 6.5, 0.3]));
  add("wall", boxGeometry([-8.15, 3.15, -1], [0.3, 6.5, 22.5]));
  add("wall", boxGeometry([8.15, 3.15, -1], [0.3, 6.5, 22.5]));
  add("wall", boxGeometry([0, 6.45, -1], [16.4, 0.24, 22.5]));
  add("wallWarm", boxGeometry([0, 1.15, -11.96], [16, 2.3, 0.08]));
  add("floor", boxGeometry([0, -0.14, 13.25], [16.4, 0.28, 6]));
  add("wall", boxGeometry([0, 6.45, 13.25], [16.4, 0.24, 6]));
  add("wall", boxGeometry([0, 3.15, 16.1], [16.4, 6.5, 0.3]));
  add("wallWarm", boxGeometry([0, 1.15, 15.92], [16, 2.3, 0.08]));
  for (const side of [-1, 1]) {
    add("wall", boxGeometry([side * 8.15, 3.15, 13.25], [0.3, 6.5, 6]));
    add("wallWarm", boxGeometry([side * 7.96, 1.15, 12.62], [0.08, 2.3, 6.6]));
    add("redSteel", boxGeometry([side * 7.89, 2.35, 12.62], [0.11, 0.085, 6.6]));
    for (const z of [10, 13.2, 15.4]) {
      add("wornSteel", boxGeometry([side * 7.75, 3.02, z], [0.36, 6.05, 0.47]));
    }
    add("mat", boxGeometry([side * 4.2, 0.04, 13.15], [5.85, 0.08, 4.25]));
    add("steel", boxGeometry([side * 6.72, 0.58, 13.3], [1.4, 1.16, 3.25]));
    add("wallWarm", boxGeometry([side * 6.72, 1.19, 13.3], [1.45, 0.12, 3.26]));
  }
  add("wornSteel", boxGeometry([0, 5.72, 12.9], [15.6, 0.28, 0.38]));
  add("steel", boxGeometry([0, 1.82, 15.84], [3.55, 3.64, 0.18]));
  add("redSteel", boxGeometry([0, 3.66, 15.74], [3.65, 0.13, 0.13]));
  for (const x of [-0.95, 0.95]) {
    add("wornSteel", boxGeometry([x, 1.82, 15.69], [0.13, 3.63, 0.16]));
    add("steel", boxGeometry([x, 2.52, 15.62], [0.38, 0.64, 0.1]));
    add("lightCool", boxGeometry([x, 2.52, 15.55], [0.30, 0.50, 0.035]));
  }

  // Worn slabs and irregular repaired seams distinguish the concrete walking surface.
  for (let row = 0; row < 5; row += 1) {
    for (let column = 0; column < 4; column += 1) {
      const inset = ((row * 3 + column * 5) % 4) * 0.025;
      add("floorWear", boxGeometry([-6.15 + column * 4.1, 0.008, 7.4 - row * 4.35], [3.96 - inset, 0.018, 4.18 - inset]));
    }
  }
  const cracks: readonly (readonly [IronVec3, IronVec3])[] = [
    [[-1.2, 0.024, 8], [-0.7, 0.024, 3.2]], [[-0.7, 0.024, 3.2], [-1.5, 0.024, -1.5]],
    [[-1.5, 0.024, -1.5], [-0.2, 0.024, -6.7]], [[5.4, 0.024, 6.4], [4.9, 0.024, 1.7]],
    [[-6.2, 0.024, -2], [-5.3, 0.024, -7.5]],
  ];
  cracks.forEach(([a, b]) => add("steel", beamGeometry(a, b, 0.025, 0.012)));

  // Columns, crossbeams, and triangular trusses create a real deep industrial volume.
  for (const x of [-7.65, 7.65]) {
    for (const z of [-11, -6, -1, 4, 9]) add("wornSteel", boxGeometry([x, 3.05, z], [0.34, 6.1, 0.42]));
  }
  for (const z of [-10.5, -6, -1.5, 3, 7.5]) {
    add("steel", boxGeometry([0, 5.72, z], [15.6, 0.26, 0.34]));
    add("steel", beamGeometry([-7.5, 5.56, z], [0, 6.28, z], 0.12, 0.18));
    add("steel", beamGeometry([0, 6.28, z], [7.5, 5.56, z], 0.12, 0.18));
  }
  add("redSteel", boxGeometry([-7.7, 3.05, -1], [0.38, 6.1, 0.46]));
  add("redSteel", boxGeometry([7.7, 3.05, -6], [0.38, 6.1, 0.46]));

  // Left entrance-side bay: mounted strike pads, ball shelf, and a projecting pull-up rig.
  // These functional objects break the previously blank side wall without narrowing the title aisle.
  add("paint", boxGeometry([-7.94, 2.42, 4.95], [0.07, 3.45, 5.65]));
  for (const [index, z] of [2.8, 4.15, 5.5, 6.85].entries()) {
    add(index % 2 ? "leather" : "redLeather", boxGeometry([-7.78, 2.4, z], [0.28, 1.46, 0.72]));
    add("wornSteel", boxGeometry([-7.91, 2.4, z], [0.1, 1.64, 0.86]));
    add("canvas", boxGeometry([-7.61, 2.4, z], [0.035, 1.06, 0.54]));
  }
  add("steel", boxGeometry([-7.55, 0.58, 4.82], [0.82, 0.12, 4.72]));
  add("steel", beamGeometry([-7.86, 0.52, 2.5], [-7.32, 0.08, 2.5], 0.08));
  add("steel", beamGeometry([-7.86, 0.52, 7.14], [-7.32, 0.08, 7.14], 0.08));
  for (const [index, z] of [3.05, 4.2, 5.35, 6.5].entries()) {
    const radius = 0.29 + index % 2 * 0.035;
    add("rubber", latheGeometry([-7.44, 0.7 - radius, z], [
      [0, 0.035], [radius * 0.25, radius * 0.72], [radius, radius],
      [radius * 1.75, radius * 0.72], [radius * 2, 0.035],
    ], 12));
  }
  for (const z of [7.55, 9.05]) {
    add("steel", beamGeometry([-7.86, 1.02, z], [-7.86, 4.55, z], 0.115, 0.14));
    add("steel", beamGeometry([-7.82, 4.48, z], [-6.42, 4.48, z], 0.105, 0.13));
  }
  add("wornSteel", cylinderGeometry([-6.42, 4.48, 7.55], [-6.42, 4.48, 9.05], 0.065, 10));
  for (const z of [7.82, 8.1, 8.38, 8.66, 8.94]) add("wornSteel", cylinderGeometry([-7.72, 3.75, z], [-6.68, 3.75, z], 0.035, 8));

  // Opposite wall uses a different vocabulary: plate storage, bar rails, and projecting dip handles.
  add("paint", boxGeometry([7.94, 2.25, 5.55], [0.07, 3.25, 5.9]));
  for (const z of [3.25, 5.1, 6.95]) {
    add("steel", boxGeometry([7.82, 2.2, z], [0.2, 3.42, 0.16]));
    for (const y of [1.15, 2.18]) {
      add("steel", cylinderGeometry([7.78, y, z], [6.88, y, z], 0.045, 8));
      add("rubber", cylinderGeometry([6.95, y, z], [7.08, y, z], y < 1.5 ? 0.37 : 0.29, 14));
      add("rubber", cylinderGeometry([7.11, y, z], [7.21, y, z], y < 1.5 ? 0.34 : 0.26, 14));
    }
  }
  for (const z of [8.0, 9.0]) {
    add("steel", beamGeometry([7.84, 1.34, z], [6.48, 1.34, z], 0.095, 0.12));
    add("rubber", cylinderGeometry([6.5, 1.34, z], [6.18, 1.34, z], 0.065, 10));
    add("steel", beamGeometry([7.82, 1.34, z], [7.82, 2.25, z], 0.1, 0.12));
  }
  add("steel", beamGeometry([7.82, 2.25, 8], [7.82, 2.25, 9], 0.1, 0.12));

  // Boxing ring on the right midground, leaving a navigable central sightline.
  add("steel", boxGeometry([3.85, 0.23, -5.1], [6.45, 0.46, 6.2]));
  add("canvas", boxGeometry([3.85, 0.51, -5.1], [6.05, 0.12, 5.8]));
  add("canvas", boxGeometry([3.85, 0.29, -1.96], [6.28, 0.42, 0.1]));
  add("canvas", boxGeometry([3.85, 0.29, -8.24], [6.28, 0.42, 0.1]));
  add("canvas", boxGeometry([0.61, 0.29, -5.1], [0.1, 0.42, 6.18]));
  add("canvas", boxGeometry([7.09, 0.29, -5.1], [0.1, 0.42, 6.18]));
  add("paint", boxGeometry([3.85, 0.39, -1.89], [4.1, 0.075, 0.035]));
  const corners: readonly IronVec3[] = [[0.65, 0.52, -2.15], [7.05, 0.52, -2.15], [7.05, 0.52, -8.05], [0.65, 0.52, -8.05]];
  corners.forEach(([x, , z]) => {
    add("steel", cylinderGeometry([x, 0.42, z], [x, 3.65, z], 0.115, 10));
    add("redLeather", cylinderGeometry([x, 2.14, z], [x, 3.08, z], 0.19, 12));
  });
  const sides: readonly (readonly [IronVec3, IronVec3])[] = [[corners[0], corners[1]], [corners[1], corners[2]], [corners[2], corners[3]], [corners[3], corners[0]]];
  for (const height of [1.35, 2.03, 2.7]) {
    sides.forEach(([a, b], side) => {
      add(height === 2.7 || side === 0 ? "ropeRed" : "rope", cylinderGeometry([a[0], height, a[2]], [b[0], height, b[2]], 0.038, 8));
      const coverEnd = v3.add(a, v3.scale(v3.sub(b, a), 0.075));
      add("redLeather", cylinderGeometry([a[0], height, a[2]], [coverEnd[0], height, coverEnd[2]], 0.073, 8));
    });
  }
  sides.forEach(([a, b], side) => {
    for (const amount of [0.34, 0.67]) {
      const point = v3.add(a, v3.scale(v3.sub(b, a), amount));
      add(side === 0 ? "redLeather" : "rope", beamGeometry([point[0], 1.3, point[2]], [point[0], 2.75, point[2]], 0.055, 0.026));
    }
  });
  add("steel", boxGeometry([3.85, 0.48, -1.88], [2.3, 0.16, 0.28]));
  add("steel", boxGeometry([3.85, 0.28, -1.62], [1.5, 0.14, 0.6]));

  // Heavy bags frame the view at multiple depths. Bodies stay separate for subtle pivot motion.
  const bags = [
    { x: -2.53, z: 2.75, top: 4.66, length: 2.42, radius: 0.58, phase: 0.1, amplitude: 0.035 },
    { x: 2.84, z: 2.25, top: 4.78, length: 2.55, radius: 0.61, phase: 2.2, amplitude: 0.028 },
    { x: -2.8, z: -2.9, top: 4.72, length: 2.45, radius: 0.58, phase: 4.1, amplitude: 0.022 },
    { x: -3.55, z: -8.25, top: 4.62, length: 2.2, radius: 0.53, phase: 1.35, amplitude: 0.018 },
  ];
  bags.forEach((bag, index) => {
    const pivot: IronVec3 = [bag.x, 5.55, bag.z];
    moving.push({
      name: `bag-${index + 1}`,
      ...heavyBagGeometry(bag.x, bag.z, bag.top - bag.length, bag.top, bag.radius),
      material: ironRoomMaterials.leather,
      motion: { kind: "swing", pivot, axis: [0, 0, 1], amplitude: bag.amplitude, speed: 0.58 + index * 0.07, phase: bag.phase },
      castShadow: true,
      receiveShadow: true,
    });
    for (const offset of [-0.17, 0.17]) {
      add("wornSteel", chainRunGeometry([bag.x + offset, bag.top + 0.42, bag.z], [bag.x + offset * 1.2, 5.56, bag.z + offset * 0.32]));
    }
    add("steel", boxGeometry([bag.x, 5.62, bag.z], [0.7, 0.12, 0.7]));
  });

  // Chain-link training enclosure recedes along the left wall with a rigid perimeter frame.
  const fenceX = -7.84;
  for (const z of [-9.6, -6.4, -3.2, 0]) add("wornSteel", cylinderGeometry([fenceX, 0.08, z], [fenceX, 4.65, z], 0.065, 8));
  add("wornSteel", cylinderGeometry([fenceX, 0.18, -9.6], [fenceX, 0.18, 0], 0.07, 8));
  add("wornSteel", cylinderGeometry([fenceX, 4.62, -9.6], [fenceX, 4.62, 0], 0.07, 8));
  for (const z of [-9.6,-6.4,-3.2]) {
    add("net",chainLinkPanel([fenceX+.016,0,z],[fenceX+.016,0,z+3.2],.22,4.58));
  }

  // A full octagonal MMA cage dresses the rear-left bay for credible 360-degree exploration.
  const cageCenter: IronVec3 = [-4.15, 0, 12.85];
  const cagePoints: IronVec3[] = [];
  for (let index = 0; index < 8; index += 1) {
    const angle = Math.PI / 8 + index * Math.PI / 4;
    cagePoints.push([cageCenter[0] + Math.cos(angle) * 3.02, 0, cageCenter[2] + Math.sin(angle) * 2.7]);
  }
  cagePoints.forEach((point, index) => {
    const next = cagePoints[(index + 1) % cagePoints.length];
    add("steel", cylinderGeometry([point[0], 0.08, point[2]], [point[0], 4.48, point[2]], 0.085, 8));
    add("rubber", cylinderGeometry([point[0], 0.1, point[2]], [point[0], 1.18, point[2]], 0.15, 10));
    add("wornSteel", cylinderGeometry([point[0], 0.18, point[2]], [next[0], 0.18, next[2]], 0.062, 8));
    add("wornSteel", cylinderGeometry([point[0], 4.42, point[2]], [next[0], 4.42, next[2]], 0.062, 8));
    add("net",chainLinkPanel(point,next,.24,4.36));
  });
  add("rubber", boxGeometry([cageCenter[0], 0.055, cageCenter[2]], [5.55, 0.07, 4.65]));

  // Physical, framed rear-wall campaign poster. The texture is optional in the renderer.
  add("steel", boxGeometry([-2.35, 3.36, -11.91], [2.72, 3.25, 0.14]));
  add("poster", boxGeometry([-2.35, 3.36, -11.82], [2.42, 2.94, 0.045]));
  add("redSteel", boxGeometry([-0.82, 3.36, -11.84], [0.12, 3.32, 0.08]));

  // Two wall-mounted speed-bag stations make the rear elevation read as training equipment.
  for (const x of [1.75, 6.15]) {
    add("steel", beamGeometry([x, 3.8, 15.82], [x, 3.8, 14.88], 0.08, 0.1));
    add("steel", beamGeometry([x - 0.42, 3.8, 15.75], [x + 0.42, 3.8, 15.75], 0.07, 0.1));
    add("wallWarm", cylinderGeometry([x, 3.72, 15.18], [x, 3.82, 15.18], 0.54, 18));
    add("wornSteel", cylinderGeometry([x, 3.54, 15.18], [x, 3.74, 15.18], 0.045, 8));
    add("leather", latheGeometry([x, 2.64, 15.18], [
      [0, 0.08], [0.08, 0.19], [0.28, 0.28], [0.52, 0.22], [0.68, 0.075], [0.74, 0.045],
    ], 16));
    add("leather", cylinderGeometry([x, 2.9, 15.18], [x, 2.94, 15.18], 0.285, 16));
  }

  // Rear-right strength bay: open rack, padded bench, barbell and compact plate tree.
  const rackCenter: IronVec3 = [4.25, 0, 11.55];
  for (const x of [2.9, 5.6]) {
    for (const z of [10.55, 12.5]) add("steel", boxGeometry([x, 1.73, z], [0.13, 3.46, 0.16]));
    add("steel", beamGeometry([x, 3.42, 10.55], [x, 3.42, 12.5], 0.12, 0.14));
  }
  add("steel", beamGeometry([2.9, 3.42, 10.55], [5.6, 3.42, 10.55], 0.12, 0.14));
  add("steel", beamGeometry([2.9, 3.42, 12.5], [5.6, 3.42, 12.5], 0.12, 0.14));
  add("paint", boxGeometry([2.84, 2.46, 10.55], [0.18, 0.12, 0.24]));
  add("paint", boxGeometry([5.66, 2.46, 10.55], [0.18, 0.12, 0.24]));
  add("steel", cylinderGeometry([2.38, 2.58, 10.55], [6.12, 2.58, 10.55], 0.038, 10));
  for (const x of [2.46, 2.58, 5.92, 6.04]) add("rubber", cylinderGeometry([x - 0.045, 2.58, 10.55], [x + 0.045, 2.58, 10.55], Math.abs(x - rackCenter[0]) > 1.7 ? 0.29 : 0.24, 14));
  add("leather", boxGeometry([rackCenter[0], 0.64, 11.6], [0.72, 0.18, 2.05]));
  add("steel", beamGeometry([rackCenter[0] - 0.26, 0.55, 10.85], [rackCenter[0] - 0.45, 0.12, 10.62], 0.09));
  add("steel", beamGeometry([rackCenter[0] + 0.26, 0.55, 10.85], [rackCenter[0] + 0.45, 0.12, 10.62], 0.09));
  add("steel", beamGeometry([rackCenter[0] - 0.26, 0.55, 12.35], [rackCenter[0] - 0.45, 0.12, 12.58], 0.09));
  add("steel", beamGeometry([rackCenter[0] + 0.26, 0.55, 12.35], [rackCenter[0] + 0.45, 0.12, 12.58], 0.09));

  const plateTree: IronVec3 = [6.85, 0, 13.55];
  add("steel", cylinderGeometry([plateTree[0], 0.08, plateTree[2]], [plateTree[0], 2.15, plateTree[2]], 0.06, 10));
  add("steel", beamGeometry([6.32, 0.08, 13.05], [7.38, 0.08, 14.05], 0.11));
  add("steel", beamGeometry([7.38, 0.08, 13.05], [6.32, 0.08, 14.05], 0.11));
  for (const y of [0.58, 1.16, 1.72]) {
    add("steel", cylinderGeometry([6.35, y, plateTree[2]], [7.35, y, plateTree[2]], 0.035, 8));
    for (const x of [6.46, 6.58, 7.12, 7.24]) {
      const radius = y < 0.8 ? 0.34 : y < 1.4 ? 0.28 : 0.22;
      add("rubber", cylinderGeometry([x - 0.035, y, plateTree[2]], [x + 0.035, y, plateTree[2]], radius, 14));
    }
  }

  // Working equipment silhouette in the left midground.
  add("steel", boxGeometry([-5.2, 0.72, 1.05], [2.55, 0.14, 0.62]));
  add("steel", boxGeometry([-6.12, 1.45, 1.05], [0.12, 1.55, 0.62]));
  add("steel", boxGeometry([-4.28, 1.45, 1.05], [0.12, 1.55, 0.62]));
  for (let tier = 0; tier < 3; tier += 1) {
    for (let item = 0; item < 4; item += 1) {
      const x = -6 + item * 0.55;
      const y = 0.86 + tier * 0.32;
      add("wornSteel", cylinderGeometry([x - 0.17, y, 1], [x + 0.17, y, 1], 0.12, 10));
    }
  }

  // Pendant fixtures and translucent shaft volumes give the dark ceiling readable scale.
  const fixtures: readonly IronVec3[] = [[-3.7, 5.15, 5.6], [2.2, 5.18, 3], [-2.2, 5.16, -2.4], [4.3, 5.18, -7.3], [-4.1, 4.85, 12.6], [4.1, 4.85, 12.6]];
  fixtures.forEach(([x, y, z], index) => {
    add("steel", cylinderGeometry([x, y, z], [x, 6.18, z], 0.035, 8));
    add("steel", cylinderGeometry([x, y - 0.16, z], [x, y + 0.02, z], 0.34, 12));
    add(index % 2 ? "light" : "lightCool", cylinderGeometry([x, y - 0.19, z], [x, y - 0.15, z], 0.29, 12));
    add("lightShaft", shaftFrustumGeometry([x, y - 0.19, z], 0.08, [0.42, 0.42], [2.35, 3.15]));
  });

  const staticMeshes: IronMesh[] = [];
  for (const [material, geometries] of batches) {
    const emissive = material === "light" || material === "lightCool" || material === "lightShaft";
    staticMeshes.push({
      name: `batch-${material}`,
      ...mergeGeometry(geometries),
      material: ironRoomMaterials[material],
      castShadow: !emissive,
      receiveShadow: !emissive,
    });
  }
  return [...staticMeshes, ...moving];
}

export const ironRoomMeshes: readonly IronMesh[] = buildIronRoomMeshes();

export type IronRoomContact = {
  x: number;
  z: number;
  rx: number;
  rz: number;
  angle?: number;
  strength?: number;
};

const cagePostContacts: IronRoomContact[] = Array.from({ length: 8 }, (_, index) => {
  const angle = Math.PI / 8 + index * Math.PI / 4;
  return { x: -4.15 + Math.cos(angle) * 3.02, z: 12.85 + Math.sin(angle) * 2.7, rx: 0.2, rz: 0.2, strength: 0.8 };
});

export const ironRoomContacts: readonly IronRoomContact[] = [
  { x: 3.85, z: -5.1, rx: 3.3, rz: 3.18, strength: 0.95 },
  { x: 0.65, z: -2.15, rx: 0.28, rz: 0.28, strength: 1 },
  { x: 7.05, z: -2.15, rx: 0.28, rz: 0.28, strength: 1 },
  { x: 7.05, z: -8.05, rx: 0.28, rz: 0.28, strength: 1 },
  { x: 0.65, z: -8.05, rx: 0.28, rz: 0.28, strength: 1 },
  { x: -2.53, z: 2.75, rx: 0.7, rz: 0.7, strength: 0.48 },
  { x: 2.84, z: 2.25, rx: 0.72, rz: 0.72, strength: 0.48 },
  { x: -2.8, z: -2.9, rx: 0.7, rz: 0.7, strength: 0.44 },
  { x: -3.55, z: -8.25, rx: 0.65, rz: 0.65, strength: 0.42 },
  { x: -5.2, z: 1.05, rx: 1.4, rz: 0.5, strength: 0.72 },
  ...cagePostContacts,
  { x: -4.15, z: 12.85, rx: 3.05, rz: 2.72, strength: 0.54 },
  { x: 1.75, z: 15.18, rx: 0.62, rz: 0.62, strength: 0.52 },
  { x: 6.15, z: 15.18, rx: 0.62, rz: 0.62, strength: 0.52 },
  { x: 4.25, z: 11.55, rx: 1.55, rz: 1.18, strength: 0.84 },
  { x: 4.25, z: 11.6, rx: 0.52, rz: 1.12, strength: 0.68 },
  { x: 6.85, z: 13.55, rx: 0.68, rz: 0.68, strength: 0.76 },
  { x: -6.72, z: 13.3, rx: 0.82, rz: 1.72, strength: 0.66 },
  { x: 6.72, z: 13.3, rx: 0.82, rz: 1.72, strength: 0.66 },
];

export const ironGymScene = {
  bounds: { min: [-8.3, -0.3, -12.4] as IronVec3, max: [8.3, 6.6, 16.3] as IronVec3 },
  camera: { position: [0, 1.7, 8] as IronVec3, target: [0, 1.55, -4] as IronVec3, fov: 67, near: 0.08, far: 42 },
  mobileCamera: { position: [-0.15, 1.68, 8.45] as IronVec3, target: [0.15, 1.58, -4.45] as IronVec3, fov: 72 },
  poster: { position: [-2.35, 3.36, -11.78] as IronVec3, size: [2.42, 2.94] as IronVec2 },
  ring: { center: [3.85, 0.52, -5.1] as IronVec3, size: [6.45, 6.2] as IronVec2 },
  navigation: {
    start: [0, 1.7, 8] as IronVec3,
    min: [-2.1, 1.55, 3] as IronVec3,
    max: [1.2, 1.82, 8.8] as IronVec3,
  },
} as const;
