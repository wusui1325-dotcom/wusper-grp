import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { NORTH, northContent, auditNorth, solidRuns } from "./north-plan.js?v=cffeb0d";

// Two original galleries on the empty north-street frontage of the first block.
// 硯軒 is an indigo porch under one shallow barrel. 漆廊 is a lacquer gallery
// under a butterfly roof. Both open north onto the street. Footprints come
// from north-plan.js. Roofs, fins, lunettes, and hoods stay above the 3.92m
// opening and are not given colliders.

const BASE_Y = 0.04;
const OPEN = NORTH.open;
const EAVE = 4.06;

export function addNorthYards(group, colliders) {
  const { colliders: boxes, walls } = northContent();
  const problems = auditNorth(colliders);
  for (const problem of problems) console.warn(problem);

  const mats = createMaterials();
  const built = [
    ["ink-porch", "ink", dressInk],
    ["lacquer-gallery", "lacquer", dressLacquer],
  ];
  const root = new THREE.Group();
  root.name = "north-yards";

  for (const [name, key, dress] of built) {
    const b = createBuilder(root, name);
    for (const box of boxes) {
      if (!box.mesh.startsWith(key)) continue;
      colliders.push({ minX: box.minX, maxX: box.maxX, minZ: box.minZ, maxZ: box.maxZ });
      addBox(b, mats[box.mesh] || mats[`${key}Trim`], box);
    }
    for (const wall of walls) {
      if (wall.building !== key) continue;
      addUpperWall(b, mats[`${key}Wall`], mats[`${key}Glass`], mats[`${key}Trim`], wall);
    }
    dress(b, mats);
    commit(b);
  }

  group.add(root);
}

function dressInk(b, mats) {
  const box = NORTH.ink;
  const door = NORTH.inkDoor;
  const u = (door.a + door.c) / 2;
  layFloor(b, mats.inkFloor, box);
  addDoorTrim(b, mats.inkTrim, "x", box.z1 - NORTH.t / 2, door.a, door.c, OPEN);
  addHood(b, mats.inkTrim, box.z1 + NORTH.plinthOut, door.a - 0.12, door.c + 0.12, EAVE, 1.05);
  addArch(b, mats.inkVault, box.x0 - 0.06, box.x1 + 0.06, box.z0 + 0.08, box.z1 - 0.06, box.h, 1.18, 0.16);
  addLunette(b, mats.inkTrim, box.x0 + 0.08, box.x1 - 0.08, box.z1 - 0.02, box.h - 0.02, 1.05, 0.1);
  addCourse(b, mats.inkTrim, box, door, 3.28);
  addOculus(b, mats.inkGlass, mats.inkTrim, box.x0 - 0.04, 2.42, 35.35);
  addOculus(b, mats.inkGlass, mats.inkTrim, box.x0 - 0.04, 2.42, 37.2);
  addPaperPanel(b, mats.inkPaper, u, box.z0 + NORTH.t + 0.06);
  hangBrushes(b, mats.inkTrim, 8.26, 36.45);
  hangLamp(b, mats.inkGlow, mats.inkTrim, u, 4.22, 36.15);
  hangLamp(b, mats.inkGlow, mats.inkTrim, u, 4.22, 37.55);
}

function dressLacquer(b, mats) {
  const box = NORTH.lacquer;
  const door = NORTH.lacquerDoor;
  const u = (door.a + door.c) / 2;
  layFloor(b, mats.lacquerFloor, box);
  addRunner(b, mats.lacquerTrim, u, box);
  addDoorTrim(b, mats.lacquerTrim, "x", box.z1 - NORTH.t / 2, door.a, door.c, OPEN);
  addHood(b, mats.lacquerTrim, box.z1 + NORTH.plinthOut, door.a - 0.08, door.c + 0.08, EAVE, 0.92);
  addButterfly(b, mats.lacquerRoof, mats.lacquerTrim, box);
  addFins(b, mats.lacquerFin, box, door);
  addCourse(b, mats.lacquerTrim, box, door, 2.15);
  addBackStripes(b, mats.lacquerTrim, box);
  stackTrays(b, mats.lacquerTray, 14.8, 36.4);
  stackTrays(b, mats.lacquerTray, 18.7, 36.4);
  hangLamp(b, mats.lacquerGlow, mats.lacquerTrim, u, 4.12, 36.2);
  hangLamp(b, mats.lacquerGlow, mats.lacquerTrim, u, 4.12, 37.45);
}

function addArch(b, mat, x0, x1, z0, z1, ySpring, rise, thick) {
  const shape = new THREE.Shape();
  const steps = 14;
  shape.moveTo(x0, ySpring);
  for (let i = 0; i <= steps; i += 1) {
    const t = i / steps;
    shape.lineTo(x0 + (x1 - x0) * t, ySpring + Math.sin(Math.PI * t) * rise);
  }
  for (let i = steps; i >= 0; i -= 1) {
    const t = i / steps;
    shape.lineTo(x0 + (x1 - x0) * t, ySpring + Math.sin(Math.PI * t) * rise - thick);
  }
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, { depth: z1 - z0, bevelEnabled: false, curveSegments: 1 });
  geo.translate(0, BASE_Y, z0);
  geo.computeVertexNormals();
  b.add(mat, geo, true);
}

function addLunette(b, mat, x0, x1, z, ySpring, rise, depth) {
  const shape = new THREE.Shape();
  const steps = 14;
  shape.moveTo(x0, ySpring);
  for (let i = 0; i <= steps; i += 1) {
    const t = i / steps;
    shape.lineTo(x0 + (x1 - x0) * t, ySpring + Math.sin(Math.PI * t) * rise);
  }
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 1 });
  geo.translate(0, BASE_Y, z - depth);
  geo.computeVertexNormals();
  b.add(mat, geo, true);
}

function addButterfly(b, roof, edge, box) {
  const yHigh = box.h + 0.78;
  const yLow = box.h + 0.16;
  const z0 = box.z0 + 0.08;
  const z1 = box.z1 + 0.22;
  const mid = (box.x0 + box.x1) / 2;
  addWedgeX(b, roof, box.x0 + 0.04, yHigh, mid, yLow, z0, z1, 0.12);
  addWedgeX(b, roof, mid, yLow, box.x1 - 0.04, yHigh, z0, z1, 0.12);
  addPrism(b, edge, mid, yLow - 0.02, (z0 + z1) / 2, 0.16, 0.08, z1 - z0);
  addPrism(b, edge, box.x0 + 0.08, yHigh - 0.04, (z0 + z1) / 2, 0.1, 0.12, z1 - z0);
  addPrism(b, edge, box.x1 - 0.08, yHigh - 0.04, (z0 + z1) / 2, 0.1, 0.12, z1 - z0);
  addPrism(b, edge, mid, yLow + 0.02, z1, box.x1 - box.x0 - 0.3, 0.06, 0.08);
}

function addFins(b, mat, box, door) {
  const y0 = 1.7;
  const h = box.h - y0 - 0.15;
  const z = box.z1 + 0.1;
  const piers = [
    [box.x0 + 0.18, door.a - 0.16],
    [door.c + 0.16, box.x1 - 0.18],
  ];
  for (const [a, c] of piers) {
    const span = c - a;
    if (span < 0.2) continue;
    for (let i = 0; i < 3; i += 1) {
      const x = a + ((i + 0.5) * span) / 3;
      addPrism(b, mat, x, y0, z, 0.06, h, 0.1);
    }
  }
}

function addOculus(b, glass, trim, x, y, z) {
  const disc = new THREE.CylinderGeometry(0.22, 0.22, 0.04, 18);
  disc.rotateZ(Math.PI / 2);
  disc.translate(x, BASE_Y + y, z);
  b.add(glass, disc, false);
  const ring = new THREE.TorusGeometry(0.24, 0.045, 8, 20);
  ring.rotateY(Math.PI / 2);
  ring.translate(x - 0.02, BASE_Y + y, z);
  b.add(trim, ring, true);
}

function addPaperPanel(b, mat, x, z) {
  addPrism(b, mat, x, 1.85, z, 2.35, 1.55, 0.04, { cast: false });
}

function hangBrushes(b, mat, x, z) {
  addPrism(b, mat, x, 2.55, z, 0.08, 0.06, 1.7);
  for (const dz of [-0.7, -0.35, 0, 0.35, 0.7]) {
    addPrism(b, mat, x, 1.2, z + dz, 0.035, 1.35, 0.035, { cast: false });
  }
}

function addBackStripes(b, mat, box) {
  const z = box.z0 + NORTH.t + 0.05;
  const x = (box.x0 + box.x1) / 2;
  for (const y of [1.85, 2.35, 2.85]) {
    addPrism(b, mat, x, y, z, box.x1 - box.x0 - 1.5, 0.06, 0.04, { cast: false });
  }
}

function stackTrays(b, mat, x, z) {
  for (const [y, w] of [
    [0.74, 0.42],
    [0.86, 0.36],
    [0.96, 0.3],
  ]) {
    addPrism(b, mat, x, y, z, w, 0.06, 0.62, { cast: false });
  }
}

function addCourse(b, mat, box, door, y) {
  const h = 0.08;
  addPrism(b, mat, (box.x0 + box.x1) / 2, y, box.z0 - 0.02, box.x1 - box.x0, h, 0.06);
  addPrism(b, mat, (box.x0 + door.a) / 2, y, box.z1 + 0.02, Math.max(0.2, door.a - box.x0 - 0.08), h, 0.06);
  addPrism(b, mat, (door.c + box.x1) / 2, y, box.z1 + 0.02, Math.max(0.2, box.x1 - door.c - 0.08), h, 0.06);
  addPrism(b, mat, box.x0 - 0.02, y, (box.z0 + box.z1) / 2, 0.06, h, box.z1 - box.z0);
  addPrism(b, mat, box.x1 + 0.02, y, (box.z0 + box.z1) / 2, 0.06, h, box.z1 - box.z0);
}

function addUpperWall(b, mat, glass, trim, wall) {
  for (const [a, c] of solidRuns(wall.u0, wall.u1, wall.gaps)) {
    const holes = wall.windows
      .map((w) => ({
        a: Math.max(a, w.a),
        c: Math.min(c, w.c),
        y0: w.y0,
        y1: Math.min(wall.h, w.y1),
      }))
      .filter((w) => w.c - w.a > 0.05 && w.y1 - w.y0 > 0.08);
    if (holes.length === 0) {
      put(b, mat, wall.axis, wall.fixed, (a + c) / 2, 0, c - a, wall.h, wall.t, true);
    } else {
      fillWindowed(b, mat, glass, trim, wall, a, c, holes);
    }
  }
  for (const [a, c] of wall.gaps) {
    const lintel = wall.h - OPEN;
    if (lintel > 0.05 && c - a > 0.08) {
      put(b, mat, wall.axis, wall.fixed, (a + c) / 2, OPEN, c - a, lintel, wall.t, true);
    }
  }
}

function fillWindowed(b, mat, glass, trim, wall, a, c, holes) {
  const levels = new Set([0, wall.h]);
  for (const w of holes) {
    levels.add(w.y0);
    levels.add(w.y1);
  }
  const ys = [...levels].sort((p, q) => p - q);
  for (let i = 0; i < ys.length - 1; i += 1) {
    const ya = ys[i];
    const yb = ys[i + 1];
    if (yb - ya < 0.03) continue;
    const mid = (ya + yb) / 2;
    const open = holes.filter((w) => mid > w.y0 + 0.001 && mid < w.y1 - 0.001);
    for (const [s0, s1] of solidRuns(a, c, open.map((w) => [w.a, w.c]))) {
      put(b, mat, wall.axis, wall.fixed, (s0 + s1) / 2, ya, s1 - s0, yb - ya, wall.t, true);
    }
  }
  if (!glass) return;
  for (const w of holes) {
    const gw = w.c - w.a - 0.05;
    const gh = w.y1 - w.y0 - 0.05;
    if (gw > 0.05 && gh > 0.05) {
      put(b, glass, wall.axis, wall.fixed, (w.a + w.c) / 2, w.y0 + 0.025, gw, gh, 0.04, false);
    }
    if (trim) addFrame(b, trim, wall.axis, wall.fixed, w.a, w.c, w.y0, w.y1, wall.t);
  }
}

function addFrame(b, mat, axis, fixed, a, c, y0, y1, t) {
  const bar = 0.055;
  const depth = t + 0.04;
  put(b, mat, axis, fixed, a, y0, bar, y1 - y0, depth, true);
  put(b, mat, axis, fixed, c, y0, bar, y1 - y0, depth, true);
  put(b, mat, axis, fixed, (a + c) / 2, y1 - bar, c - a, bar, depth, true);
  put(b, mat, axis, fixed, (a + c) / 2, y0, c - a, bar, depth, true);
}

function addDoorTrim(b, mat, axis, fixed, a, c, head) {
  const jw = 0.12;
  const depth = NORTH.t + 0.06;
  put(b, mat, axis, fixed, a - jw * 0.45, 0, jw, head, depth, true);
  put(b, mat, axis, fixed, c + jw * 0.45, 0, jw, head, depth, true);
  put(b, mat, axis, fixed, (a + c) / 2, head - 0.02, c - a + jw, 0.14, depth, true);
}

function addHood(b, mat, outer, u0, u1, y, depth) {
  const u = (u0 + u1) / 2;
  addPrism(b, mat, u, y, outer + depth / 2 - 0.06, u1 - u0, 0.08, depth);
}

function layFloor(b, mat, box) {
  const inset = NORTH.t * 0.45;
  const x0 = box.x0 + inset;
  const x1 = box.x1 - inset;
  const z0 = box.z0 + inset;
  const z1 = box.z1 - 0.04;
  addPrism(b, mat, (x0 + x1) / 2, 0.02, (z0 + z1) / 2, x1 - x0, 0.04, z1 - z0, { cast: false });
}

function addRunner(b, mat, x, box) {
  addPrism(b, mat, x, 0.045, (box.z0 + box.z1) / 2, 0.28, 0.02, box.z1 - box.z0 - 0.7, { cast: false });
}

function hangLamp(b, glow, hook, x, y, z) {
  addPrism(b, hook, x, y + 0.16, z, 0.03, 0.34, 0.03, { cast: false });
  addSphere(b, glow, x, y, z, 0.14);
  addPrism(b, hook, x, y + 0.04, z, 0.2, 0.035, 0.2, { cast: false });
}

function addWedgeX(b, mat, x0, y0, x1, y1, z0, z1, thick) {
  const p = [
    [x0, y0 - thick, z0],
    [x1, y1 - thick, z0],
    [x1, y1, z0],
    [x0, y0, z0],
    [x0, y0 - thick, z1],
    [x1, y1 - thick, z1],
    [x1, y1, z1],
    [x0, y0, z1],
  ];
  b.add(mat, boxFromCorners(p), true);
}

function boxFromCorners(p) {
  const faces = [
    [4, 5, 6],
    [4, 6, 7],
    [0, 2, 1],
    [0, 3, 2],
    [0, 1, 5],
    [0, 5, 4],
    [3, 6, 2],
    [3, 7, 6],
    [0, 4, 7],
    [0, 7, 3],
    [1, 2, 6],
    [1, 6, 5],
  ];
  const positions = [];
  for (const face of faces) {
    for (const index of face) positions.push(p[index][0], BASE_Y + p[index][1], p[index][2]);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.computeVertexNormals();
  const uv = new Float32Array(positions.length / 3 * 2);
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  return geo;
}

function put(b, mat, axis, fixed, u, y0, len, h, thick, cast) {
  if (len < 0.02 || h < 0.02 || thick < 0.02) return;
  if (axis === "x") addPrism(b, mat, u, y0, fixed, len, h, thick, { cast });
  else addPrism(b, mat, fixed, y0, u, thick, h, len, { cast });
}

function addBox(b, mat, box) {
  addPrism(
    b,
    mat,
    (box.minX + box.maxX) / 2,
    box.y0,
    (box.minZ + box.maxZ) / 2,
    box.maxX - box.minX,
    box.h,
    box.maxZ - box.minZ
  );
}

function addPrism(b, mat, x, y0, z, w, h, d, opt = {}) {
  if (w <= 0.001 || h <= 0.001 || d <= 0.001) return;
  const tile = opt.tile ?? mat.userData.tile ?? 1;
  const geo = new THREE.BoxGeometry(w, h, d);
  scaleBoxUv(geo, w, h, d, tile);
  geo.translate(x, BASE_Y + y0 + h / 2, z);
  b.add(mat, geo, opt.cast !== false);
}

function scaleBoxUv(geo, w, h, d, tile) {
  const uv = geo.attributes.uv;
  if (!uv || uv.count !== 24) return;
  const dimsU = [d, d, w, w, w, w];
  const dimsV = [h, h, h, h, d, d];
  for (let face = 0; face < 6; face += 1) {
    const du = dimsU[face] / tile;
    const dv = dimsV[face] / tile;
    const base = face * 4;
    uv.setXY(base, 0, dv);
    uv.setXY(base + 1, du, dv);
    uv.setXY(base + 2, 0, 0);
    uv.setXY(base + 3, du, 0);
  }
  uv.needsUpdate = true;
}

function addSphere(b, mat, x, y, z, radius) {
  const geo = new THREE.SphereGeometry(radius, 12, 8);
  geo.translate(x, BASE_Y + y, z);
  b.add(mat, geo, true);
}

function createBuilder(group, name) {
  return {
    group,
    name,
    parts: new Map(),
    add(mat, geo, cast = true) {
      const key = `${mat.uuid}:${cast ? 1 : 0}`;
      let bucket = this.parts.get(key);
      if (!bucket) {
        bucket = { mat, cast, geos: [] };
        this.parts.set(key, bucket);
      }
      bucket.geos.push(geo);
    },
  };
}

function commit(b) {
  for (const bucket of b.parts.values()) {
    const geos = bucket.geos.map((geo) => standardize(geo));
    let merged = null;
    try {
      merged = geos.length === 1 ? geos[0] : mergeGeometries(geos, false);
    } catch {
      merged = null;
    }
    const list = merged ? [merged] : geos;
    if (merged && geos.length > 1) geos.forEach((geo) => geo.dispose());
    for (const geo of list) {
      geo.computeBoundingSphere();
      const mesh = new THREE.Mesh(geo, bucket.mat);
      mesh.name = b.name;
      mesh.castShadow = bucket.cast;
      mesh.receiveShadow = true;
      b.group.add(mesh);
    }
  }
  b.parts.clear();
}

function standardize(geo) {
  const keep = new Set(["position", "normal", "uv"]);
  for (const name of Object.keys(geo.attributes)) {
    if (!keep.has(name)) geo.deleteAttribute(name);
  }
  if (!geo.getAttribute("normal")) geo.computeVertexNormals();
  if (!geo.getAttribute("uv")) {
    const count = geo.getAttribute("position").count;
    geo.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array(count * 2), 2));
  }
  if (!geo.getIndex()) {
    const count = geo.getAttribute("position").count;
    const idx = new Uint32Array(count);
    for (let i = 0; i < count; i += 1) idx[i] = i;
    geo.setIndex(new THREE.BufferAttribute(idx, 1));
  }
  return geo;
}

function createMaterials() {
  const indigo = paintIndigo();
  const urushi = paintUrushi();
  const slip = paintSlip();
  const slate = paintSlate();
  const paper = paintPaper();

  const inkWall = pbr(0xffffff, indigo, 0.86, 0.04, 1.15);
  const inkPlinth = pbr(0x1c2433, slate, 0.9, 0.06, 0.7);
  const inkTrim = pbr(0xe7dcc6, null, 0.55, 0.08, 0.6);
  const inkVault = pbr(0xffffff, slip, 0.78, 0.04, 1.1);
  const inkFloor = pbr(0xd2c2a2, paper, 0.9, 0.03, 1.05);
  const inkStone = pbr(0x3e4a5c, slate, 0.72, 0.12, 0.55);
  const inkPaper = pbr(0xf3efe4, paper, 0.84, 0.02, 0.8);
  const inkGlass = glass(0xd5e4f2, 0x1a3358);
  const inkGlow = glow(0xfff4e0, 0xffd7a2);

  const lacquerWall = pbr(0xffffff, urushi, 0.32, 0.42, 1.05);
  const lacquerPlinth = pbr(0x140e0c, null, 0.45, 0.35, 0.6);
  const lacquerTrim = pbr(0xc47b32, null, 0.38, 0.48, 0.5);
  const lacquerRoof = pbr(0x7a1c24, null, 0.34, 0.48, 0.8);
  const lacquerFloor = pbr(0x1a1210, slate, 0.55, 0.22, 0.9);
  const lacquerBench = pbr(0x3a1614, urushi, 0.4, 0.28, 0.55);
  const lacquerTray = pbr(0x8e1c22, null, 0.3, 0.46, 0.4);
  const lacquerFin = pbr(0xd0893c, null, 0.34, 0.5, 0.4);
  const lacquerGlass = glass(0xf0d2a8, 0x6a3010);
  const lacquerGlow = glow(0xffe0b0, 0xff9a3a);

  return {
    inkWall,
    inkPlinth,
    inkTrim,
    inkVault,
    inkFloor,
    inkStone,
    inkPaper,
    inkGlass,
    inkGlow,
    lacquerWall,
    lacquerPlinth,
    lacquerTrim,
    lacquerRoof,
    lacquerFloor,
    lacquerBench,
    lacquerTray,
    lacquerFin,
    lacquerGlass,
    lacquerGlow,
  };
}

function glass(color, emissive) {
  const mat = new THREE.MeshStandardMaterial({
    color,
    roughness: 0.08,
    metalness: 0.12,
    transparent: true,
    opacity: 0.55,
    emissive,
    emissiveIntensity: 0.28,
    side: THREE.DoubleSide,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  mat.userData.tile = 1;
  return mat;
}

function glow(color, emissive) {
  const mat = new THREE.MeshStandardMaterial({
    color,
    emissive,
    emissiveIntensity: 1.35,
    roughness: 0.32,
    metalness: 0.06,
    side: THREE.DoubleSide,
  });
  mat.userData.tile = 1;
  return mat;
}

function pbr(color, map, roughness, metalness, tile, extra) {
  const mat = new THREE.MeshStandardMaterial({
    color,
    roughness,
    metalness,
    dithering: true,
    side: THREE.DoubleSide,
    shadowSide: THREE.FrontSide,
    ...(map ? { map } : {}),
    ...extra,
  });
  mat.userData.tile = tile;
  return mat;
}

function canvasTexture(canvas) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

function paintIndigo() {
  const size = 128;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#243656";
  ctx.fillRect(0, 0, size, size);
  for (let y = 0; y < size; y += 1) {
    const n = Math.sin((y * Math.PI * 6) / size) * 10;
    ctx.fillStyle = `rgba(${36 + n},${58 + n * 0.4},${92 + n * 0.2},0.55)`;
    ctx.fillRect(0, y, size, 1);
  }
  for (let i = 0; i < 18; i += 1) {
    ctx.strokeStyle = "rgba(232, 224, 206, 0.08)";
    ctx.beginPath();
    ctx.moveTo(0, (i * 19) % size);
    ctx.lineTo(size, (i * 19 + 7) % size);
    ctx.stroke();
  }
  return canvasTexture(canvas);
}

function paintUrushi() {
  const size = 128;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#4a1218";
  ctx.fillRect(0, 0, size, size);
  for (let y = 0; y < size; y += 3) {
    const shift = Math.sin(y * 0.17) * 8;
    ctx.fillStyle = y % 2 === 0 ? "rgba(120, 28, 34, 0.35)" : "rgba(20, 6, 8, 0.28)";
    ctx.fillRect(0, y, size, 2);
    ctx.fillStyle = "rgba(255, 196, 140, 0.05)";
    ctx.fillRect(shift, y, 18, 1);
  }
  return canvasTexture(canvas);
}

function paintSlip() {
  const size = 128;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#d5dde6";
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 40; i += 1) {
    ctx.fillStyle = i % 2 === 0 ? "rgba(255,255,255,0.35)" : "rgba(70, 90, 110, 0.15)";
    ctx.beginPath();
    ctx.ellipse((i * 29) % size, (i * 17) % size, 18, 5, i * 0.4, 0, Math.PI * 2);
    ctx.fill();
  }
  return canvasTexture(canvas);
}

function paintSlate() {
  const size = 128;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#8d97a3";
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 160; i += 1) {
    const shade = 90 + ((i * 13) % 40);
    ctx.fillStyle = `rgba(${shade},${shade + 4},${shade + 10},0.35)`;
    ctx.fillRect((i * 17) % size, (i * 29) % size, 2, 2);
  }
  return canvasTexture(canvas);
}

function paintPaper() {
  const size = 128;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#e6d7bd";
  ctx.fillRect(0, 0, size, size);
  ctx.strokeStyle = "rgba(120, 96, 64, 0.18)";
  for (let y = 4; y < size; y += 7) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(size, y + Math.sin(y) * 1.5);
    ctx.stroke();
  }
  return canvasTexture(canvas);
}
