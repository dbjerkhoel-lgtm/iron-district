export type IronVec2 = readonly [number, number];
export type IronVec3 = readonly [number, number, number];

export type IronMaterial = {
  color: IronVec3;
  roughness?: number;
  metalness?: number;
  kind?: "concrete" | "metal" | "bag" | "floor" | "net" | "emissive";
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

  // Boxing ring on the right midground, leaving a navigable central sightline.
  add("steel", boxGeometry([3.85, 0.23, -5.1], [6.45, 0.46, 6.2]));
  add("mat", boxGeometry([3.85, 0.51, -5.1], [6.05, 0.12, 5.8]));
  const corners: readonly IronVec3[] = [[0.65, 0.52, -2.15], [7.05, 0.52, -2.15], [7.05, 0.52, -8.05], [0.65, 0.52, -8.05]];
  corners.forEach(([x, , z]) => {
    add("steel", cylinderGeometry([x, 0.42, z], [x, 3.65, z], 0.115, 10));
    add("redSteel", boxGeometry([x, 2.6, z], [0.34, 0.78, 0.34]));
  });
  const sides: readonly (readonly [IronVec3, IronVec3])[] = [[corners[0], corners[1]], [corners[1], corners[2]], [corners[2], corners[3]], [corners[3], corners[0]]];
  for (const height of [1.35, 2.03, 2.7]) {
    sides.forEach(([a, b], side) => add(height === 2.7 || side === 0 ? "ropeRed" : "rope", cylinderGeometry([a[0], height, a[2]], [b[0], height, b[2]], 0.038, 8)));
  }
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
      ...cylinderGeometry([bag.x, bag.top - bag.length, bag.z], [bag.x, bag.top, bag.z], bag.radius, 18),
      material: ironRoomMaterials.bag,
      motion: { kind: "swing", pivot, axis: [0, 0, 1], amplitude: bag.amplitude, speed: 0.58 + index * 0.07, phase: bag.phase },
      castShadow: true,
      receiveShadow: true,
    });
    for (const offset of [-0.22, 0.22]) add("wornSteel", cylinderGeometry([bag.x + offset, bag.top, bag.z], [bag.x + offset * 1.35, 5.56, bag.z + offset * 0.42], 0.022, 7));
    add("steel", boxGeometry([bag.x, 5.62, bag.z], [0.7, 0.12, 0.7]));
  });

  // Chain-link training enclosure recedes along the left wall with a rigid perimeter frame.
  const fenceX = -7.84;
  for (const z of [-9.6, -6.4, -3.2, 0]) add("wornSteel", cylinderGeometry([fenceX, 0.08, z], [fenceX, 4.65, z], 0.065, 8));
  add("wornSteel", cylinderGeometry([fenceX, 0.18, -9.6], [fenceX, 0.18, 0], 0.07, 8));
  add("wornSteel", cylinderGeometry([fenceX, 4.62, -9.6], [fenceX, 4.62, 0], 0.07, 8));
  for (let z = -9.45; z < 0; z += 0.42) {
    add("net", beamGeometry([fenceX + 0.015, 0.22, z], [fenceX + 0.015, 4.58, Math.min(0, z + 2.2)], 0.018));
    add("net", beamGeometry([fenceX + 0.02, 4.58, z], [fenceX + 0.02, 0.22, Math.min(0, z + 2.2)], 0.018));
  }

  // Physical, framed rear-wall campaign poster. The texture is optional in the renderer.
  add("steel", boxGeometry([-2.35, 3.36, -11.91], [2.72, 3.25, 0.14]));
  add("poster", boxGeometry([-2.35, 3.36, -11.82], [2.42, 2.94, 0.045]));
  add("redSteel", boxGeometry([-0.82, 3.36, -11.84], [0.12, 3.32, 0.08]));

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
