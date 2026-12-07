import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { CARGO, cargoContent, auditCargo, solidRuns } from "./cargo-plan.js?v=8b05f4f";

// Three original halls on the south cargo run.
// 鼓倉, 鹽庭, and 索廠 open north off the south street. The salt court sits
// between the drum vault and the spine; the rope works stays east of the
// copper-lane south door. Footprints come from cargo-plan.js. Eaves, pans,
// and vaults stay above the 3.92m opening and are not given colliders.

const BASE_Y = 0.04;
const OPEN = CARGO.open;
const EAVE = 4.04;

export function addCargoYards(group, colliders) {
  const { colliders: boxes, walls } = cargoContent();
  const problems = auditCargo(colliders);
  for (const problem of problems) console.warn(problem);

  const mats = createMaterials();
  const built = [
    ["salt-court", "salt", dressSalt],
    ["drum-vault", "drum", dressDrum],
    ["rope-works", "rope", dressRope],
  ];
  const root = new THREE.Group();
  root.name = "cargo-yards";

  for (const [name, key, dress] of built) {
    const b = createBuilder(root, name);
    for (const box of boxes) {
      if (!box.mesh.startsWith(key)) continue;
      colliders.push({ minX: box.minX, maxX: box.maxX, minZ: box.minZ, maxZ: box.maxZ });
      if (box.shape === "cyl") addCylinder(b, mats[box.mesh], box.x, box.y0, box.z, box.r, box.r, box.h);
      else addBox(b, mats[box.mesh] || mats[`${key}Wood`], box);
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

function dressSalt(b, mats) {
  const box = CARGO.salt;
  const door = CARGO.saltDoor;
  const u = (door.a + door.c) / 2;
  layFloor(b, mats.saltFloor, box, "n");
  addDoorTrim(b, mats.saltTrim, "x", box.z1 - CARGO.t / 2, door.a, door.c, OPEN);
  addHood(b, mats.saltTrim, "n", box.z1 + CARGO.plinthOut, door.a - 0.35, door.c + 0.35, EAVE, 1.55);
  addSaltPans(b, mats.saltPan, mats.saltRim, box);
  addSaltScreen(b, mats.saltTrim, box);
  addPrism(b, mats.saltTrim, u, EAVE - 0.22, box.z1 + 0.72, 0.08, 0.55, 0.08);
  hangLamp(b, mats.saltGlow, mats.saltTrim, u, 4.15, -43.6);
  hangLamp(b, mats.saltGlow, mats.saltTrim, u, 4.15, -47.4);
}

function dressDrum(b, mats) {
  const box = CARGO.drum;
  const door = CARGO.drumDoor;
  layFloor(b, mats.drumFloor, box, "n");
  addDoorTrim(b, mats.drumLime, "x", box.z1 - CARGO.t / 2, door.a, door.c, OPEN);
  addHood(b, mats.drumRib, "n", box.z1 + CARGO.plinthOut, door.a - 0.2, door.c + 0.2, EAVE, 1.25);
  addDrumVaults(b, mats.drumVault, mats.drumRib, mats.drumLime, box);
  addCourse(b, mats.drumRib, box, door, 2.15);
  hangLamp(b, mats.drumGlow, mats.drumRib, -25.55, 4.2, -43.2);
  hangLamp(b, mats.drumGlow, mats.drumRib, -25.55, 4.2, -46.6);
}

function dressRope(b, mats) {
  const box = CARGO.rope;
  const door = CARGO.ropeDoor;
  layFloor(b, mats.ropeFloor, box, "n");
  addDoorTrim(b, mats.ropePitch, "x", box.z1 - CARGO.t / 2, door.a, door.c, OPEN);
  addHood(b, mats.ropeTie, "n", box.z1 + CARGO.plinthOut, door.a - 0.25, door.c + 0.25, EAVE, 1.35);
  addSawtooth(b, mats.ropeSlope, mats.ropeGlass, mats.ropeTie, box);
  addRopeMullions(b, mats.ropePitch, box, door);
  for (const [x, z] of [
    [26.7, -44.15],
    [26.55, -46.85],
  ]) {
    for (const y of [0.55, 0.95, 1.35]) addRing(b, mats.ropeTie, x, y, z, 0.42, 0.045);
  }
  hangLamp(b, mats.ropeGlow, mats.ropePitch, 22.45, 4.05, -42.8);
  hangLamp(b, mats.ropeGlow, mats.ropePitch, 22.45, 4.05, -45.6);
}

function addSaltPans(b, pan, rim, box) {
  const pans = [
    { xOut: 0.42, zSouth: 0.12, zNorth: 1.2, y: box.h, bed: 0.16, lip: 0.22 },
    { xOut: -0.28, zSouth: -0.55, zNorth: 0.28, y: box.h + 0.78, bed: 0.14, lip: 0.2 },
    { xOut: -1.05, zSouth: -1.25, zNorth: -0.62, y: box.h + 1.52, bed: 0.12, lip: 0.18 },
  ];
  for (const step of pans) {
    const x0 = box.x0 - step.xOut;
    const x1 = box.x1 + step.xOut;
    const z0 = box.z0 - step.zSouth;
    const z1 = box.z1 + step.zNorth;
    addPrism(b, pan, (x0 + x1) / 2, step.y, (z0 + z1) / 2, x1 - x0, step.bed, z1 - z0);
    addPrism(b, rim, (x0 + x1) / 2, step.y + step.bed, z0, x1 - x0, step.lip, 0.1);
    addPrism(b, rim, (x0 + x1) / 2, step.y + step.bed, z1, x1 - x0, step.lip, 0.1);
    addPrism(b, rim, x0, step.y + step.bed, (z0 + z1) / 2, 0.1, step.lip, z1 - z0);
    addPrism(b, rim, x1, step.y + step.bed, (z0 + z1) / 2, 0.1, step.lip, z1 - z0);
  }
}

function addSaltScreen(b, mat, box) {
  const y0 = 2.55;
  const h = 1.55;
  for (const x of [box.x0 - 0.08, box.x1 + 0.08]) {
    for (let z = box.z0 + 1.1; z < box.z1 - 0.4; z += 0.72) {
      addPrism(b, mat, x, y0, z, 0.05, h, 0.08);
    }
  }
}

function addDrumVaults(b, vault, rib, lime, box) {
  const bays = 4;
  const x0 = box.x0 - 0.2;
  const x1 = box.x1 + 0.2;
  const gap = 0.22;
  const bayW = (x1 - x0 - gap * (bays - 1)) / bays;
  const z0 = box.z0 - 0.25;
  const z1 = box.z1 + 0.95;
  const rise = 1.42;
  for (let i = 0; i < bays; i += 1) {
    const a = x0 + i * (bayW + gap);
    const c = a + bayW;
    addBarrel(b, vault, a, c, z0, z1, box.h, rise);
    addTympanum(b, lime, a + 0.08, c - 0.08, z1 - 0.02, box.h + 0.02, rise - 0.08);
    if (i < bays - 1) addBarrel(b, rib, c, c + gap, z0, z1, box.h - 0.02, rise + 0.12);
  }
  addRing(b, rib, (box.x0 + box.x1) / 2, box.h + rise * 0.55, z1 + 0.02, 0.55, 0.06);
}

function addBarrel(b, mat, x0, x1, z0, z1, ySpring, rise) {
  const steps = 8;
  for (let i = 0; i < steps; i += 1) {
    const t0 = i / steps;
    const t1 = (i + 1) / steps;
    const xa = x0 + (x1 - x0) * t0;
    const xb = x0 + (x1 - x0) * t1;
    const ya = ySpring + Math.sin(Math.PI * t0) * rise;
    const yb = ySpring + Math.sin(Math.PI * t1) * rise;
    addWedgeX(b, mat, xa, ya, xb, yb, z0, z1, 0.12);
  }
}

function addTympanum(b, mat, x0, x1, z, ySpring, rise) {
  const shape = new THREE.Shape();
  const steps = 8;
  shape.moveTo(x0, ySpring);
  for (let i = 0; i <= steps; i += 1) {
    const t = i / steps;
    shape.lineTo(x0 + (x1 - x0) * t, ySpring + Math.sin(Math.PI * t) * rise);
  }
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.1, bevelEnabled: false, curveSegments: 1 });
  geo.translate(0, BASE_Y, z);
  geo.computeVertexNormals();
  b.add(mat, geo, true);
}

function addCourse(b, mat, box, door, y) {
  const h = 0.12;
  const south = box.z0 - 0.04;
  const north = box.z1 + 0.04;
  addPrism(b, mat, (box.x0 + box.x1) / 2, y, south, box.x1 - box.x0, h, 0.08);
  addPrism(b, mat, (box.x0 + door.a) / 2 - 0.05, y, north, Math.max(0.2, door.a - box.x0 - 0.1), h, 0.08);
  addPrism(b, mat, (door.c + box.x1) / 2 + 0.05, y, north, Math.max(0.2, box.x1 - door.c - 0.1), h, 0.08);
  addPrism(b, mat, box.x0 - 0.04, y, (box.z0 + box.z1) / 2, 0.08, h, box.z1 - box.z0);
  addPrism(b, mat, box.x1 + 0.04, y, (box.z0 + box.z1) / 2, 0.08, h, box.z1 - box.z0);
}

function addSawtooth(b, slope, glass, tie, box) {
  const teeth = 4;
  const zNorth = box.z1 + 0.55;
  const zSouth = box.z0 - 0.2;
  const step = (zNorth - zSouth) / teeth;
  const yLow = box.h;
  const yHigh = box.h + 1.48;
  const x0 = box.x0 - 0.4;
  const x1 = box.x1 + 0.35;
  for (let i = 0; i < teeth; i += 1) {
    const zN = zNorth - i * step;
    const zS = zN - step;
    addWedgeZ(b, slope, x0, x1, zN, yHigh, zS, yLow, 0.12);
    addPrism(b, glass, (x0 + x1) / 2, yLow, zN - 0.04, x1 - x0 - 0.4, yHigh - yLow, 0.06, { cast: false });
    addPrism(b, tie, (x0 + x1) / 2, yHigh - 0.08, zN, x1 - x0, 0.1, 0.12);
  }
}

function addRopeMullions(b, mat, box, door) {
  const y = 0.55;
  const h = box.h - 0.7;
  for (const x of [box.x0 + 1.15, box.x0 + 2.7, box.x1 - 2.7, box.x1 - 1.15]) {
    addPrism(b, mat, x, y, box.z0 - 0.05, 0.1, h, 0.1);
    addPrism(b, mat, x, y, box.z1 + 0.05, 0.1, h, 0.1);
  }
  for (const z of [box.z0 + 2.2, (box.z0 + box.z1) / 2, box.z1 - 2.2]) {
    addPrism(b, mat, box.x0 - 0.05, y, z, 0.1, h, 0.1);
    addPrism(b, mat, box.x1 + 0.05, y, z, 0.1, h, 0.1);
  }
  addPrism(b, mat, (box.x0 + door.a) / 2, y, box.z1 + 0.05, Math.max(0.3, door.a - box.x0 - 0.4), 0.12, 0.1);
  addPrism(b, mat, (door.c + box.x1) / 2, y, box.z1 + 0.05, Math.max(0.3, box.x1 - door.c - 0.4), 0.12, 0.1);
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
  const yTop = wall.h;
  const levels = new Set([0, yTop]);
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
    const gw = w.c - w.a - 0.06;
    const gh = w.y1 - w.y0 - 0.06;
    if (gw > 0.05 && gh > 0.05) {
      put(b, glass, wall.axis, wall.fixed, (w.a + w.c) / 2, w.y0 + 0.03, gw, gh, 0.04, false);
    }
    if (trim) addFrame(b, trim, wall.axis, wall.fixed, w.a, w.c, w.y0, w.y1, wall.t);
  }
}

function addFrame(b, mat, axis, fixed, a, c, y0, y1, t) {
  const bar = 0.06;
  const depth = t + 0.04;
  put(b, mat, axis, fixed, a, y0, bar, y1 - y0, depth, true);
  put(b, mat, axis, fixed, c, y0, bar, y1 - y0, depth, true);
  put(b, mat, axis, fixed, (a + c) / 2, y1 - bar, c - a, bar, depth, true);
  put(b, mat, axis, fixed, (a + c) / 2, y0, c - a, bar, depth, true);
}

function addDoorTrim(b, mat, axis, fixed, a, c, head) {
  const jw = 0.14;
  const depth = CARGO.t + 0.08;
  put(b, mat, axis, fixed, a - jw * 0.55, 0, jw, head, depth, true);
  put(b, mat, axis, fixed, c + jw * 0.55, 0, jw, head, depth, true);
  put(b, mat, axis, fixed, (a + c) / 2, head - 0.02, c - a + jw * 1.4, 0.16, depth, true);
}

function addHood(b, mat, face, outer, u0, u1, y, depth) {
  const u = (u0 + u1) / 2;
  const w = u1 - u0;
  const thick = 0.1;
  if (face === "n") addPrism(b, mat, u, y, outer + depth / 2 - 0.08, w, thick, depth);
  else if (face === "s") addPrism(b, mat, u, y, outer - depth / 2 + 0.08, w, thick, depth);
  else if (face === "e") addPrism(b, mat, outer + depth / 2 - 0.08, y, u, depth, thick, w);
  else addPrism(b, mat, outer - depth / 2 + 0.08, y, u, depth, thick, w);
}

function layFloor(b, mat, box, openFace) {
  const inset = CARGO.t * 0.55;
  const x0 = openFace === "w" ? box.x0 + 0.08 : box.x0 + inset;
  const x1 = openFace === "e" ? box.x1 - 0.08 : box.x1 - inset;
  const z0 = openFace === "s" ? box.z0 + 0.08 : box.z0 + inset;
  const z1 = openFace === "n" ? box.z1 - 0.08 : box.z1 - inset;
  addPrism(b, mat, (x0 + x1) / 2, 0.02, (z0 + z1) / 2, x1 - x0, 0.045, z1 - z0, { cast: false });
}

function hangLamp(b, glow, hook, x, y, z) {
  addPrism(b, hook, x, y + 0.18, z, 0.03, 0.4, 0.03, { cast: false });
  addSphere(b, glow, x, y, z, 0.16);
  addPrism(b, hook, x, y + 0.05, z, 0.22, 0.04, 0.22, { cast: false });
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

function addWedgeZ(b, mat, x0, x1, z0, y0, z1, y1, thick) {
  const p = [
    [x0, y0 - thick, z0],
    [x1, y0 - thick, z0],
    [x1, y0, z0],
    [x0, y0, z0],
    [x0, y1 - thick, z1],
    [x1, y1 - thick, z1],
    [x1, y1, z1],
    [x0, y1, z1],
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
  projectPlanUv(geo, 1.25);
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

function projectPlanUv(geo, tile) {
  const pos = geo.attributes.position;
  if (!geo.getAttribute("uv")) {
    geo.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array(pos.count * 2), 2));
  }
  const uv = geo.attributes.uv;
  for (let i = 0; i < pos.count; i += 1) {
    uv.setXY(i, pos.getX(i) / tile, pos.getY(i) / tile + pos.getZ(i) / tile);
  }
  uv.needsUpdate = true;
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

function addCylinder(b, mat, x, y0, z, radiusTop, radiusBottom, height) {
  const geo = new THREE.CylinderGeometry(radiusTop, radiusBottom, height, 16);
  geo.translate(x, BASE_Y + y0 + height / 2, z);
  b.add(mat, geo, true);
}

function addSphere(b, mat, x, y, z, radius) {
  const geo = new THREE.SphereGeometry(radius, 12, 8);
  geo.translate(x, BASE_Y + y, z);
  b.add(mat, geo, true);
}

function addRing(b, mat, x, y, z, radius, tube) {
  const geo = new THREE.TorusGeometry(radius, tube, 8, 18);
  geo.rotateX(Math.PI / 2);
  geo.translate(x, BASE_Y + y, z);
  b.add(mat, geo, true);
}

function createMaterials() {
  const crust = paintCrust();
  const oxblood = paintOxblood();
  const linen = paintLinen();
  const pitch = paintPitch();
  const lime = paintLimewash();
  const stone = paintStone();

  const saltWall = pbr(0xfffaf3, crust, 0.9, 0.02, 1.2);
  const saltPlinth = pbr(0x3a3532, stone, 0.92, 0.04, 0.75);
  const saltTrim = pbr(0x2c2826, pitch, 0.62, 0.12, 0.7);
  const saltPan = pbr(0xf7f1e8, crust, 0.84, 0.03, 1.1);
  const saltRim = pbr(0xe7b7b0, null, 0.55, 0.08, 0.6);
  const saltFloor = pbr(0xc8b49a, stone, 0.9, 0.04, 1.15);
  const saltWood = pbr(0x6e543c, null, 0.78, 0.05, 0.75);
  const saltCake = pbr(0xfff8f2, crust, 0.72, 0.02, 0.7);
  const saltTrough = saltWood;
  const saltGlass = glass(0xf3eee6, 0x6a5a48);
  const saltGlow = glow(0xf4f7ff, 0xc9d6ea);

  const drumWall = pbr(0xffffff, oxblood, 0.84, 0.04, 1.15);
  const drumPlinth = pbr(0x241816, stone, 0.92, 0.05, 0.75);
  const drumVault = pbr(0xfff7ee, lime, 0.8, 0.03, 1.2);
  const drumRib = pbr(0x1c1614, null, 0.55, 0.16, 0.65);
  const drumLime = pbr(0xf3f6ef, lime, 0.78, 0.03, 0.9);
  const drumFloor = pbr(0x5c4038, stone, 0.9, 0.04, 1.1);
  const drumWood = pbr(0x8a5a3c, null, 0.76, 0.06, 0.75);
  const drumStack = pbr(0xd7c4a2, stone, 0.7, 0.08, 0.8);
  const drumCradle = drumWood;
  const drumGlass = glass(0xf0d0c8, 0x4a2018);
  const drumGlow = glow(0xffe2c4, 0xff9a4a);

  const ropeWall = pbr(0xfff6ea, linen, 0.88, 0.03, 1.15);
  const ropePlinth = pbr(0x2a241c, pitch, 0.9, 0.06, 0.75);
  const ropePitch = pbr(0x241e18, pitch, 0.58, 0.14, 0.7);
  const ropeSlope = pbr(0xf3e6d0, linen, 0.82, 0.04, 1.05);
  const ropeTie = pbr(0xc23a2e, null, 0.48, 0.12, 0.6);
  const ropeFloor = pbr(0xb08960, stone, 0.88, 0.04, 1.1);
  const ropeWood = pbr(0x6a4a32, null, 0.78, 0.05, 0.75);
  const ropePost = ropePitch;
  const ropeCoil = pbr(0xd8b56a, linen, 0.7, 0.06, 0.7);
  const ropeGlass = glass(0xf7edd8, 0x6a4018);
  const ropeGlow = glow(0xfff0d0, 0xffb050);

  return {
    saltWall, saltPlinth, saltTrim, saltPan, saltRim, saltFloor, saltWood, saltCake, saltTrough, saltGlass, saltGlow,
    drumWall, drumPlinth, drumVault, drumRib, drumLime, drumFloor, drumWood, drumStack, drumCradle, drumGlass, drumGlow,
    ropeWall, ropePlinth, ropePitch, ropeSlope, ropeTie, ropeFloor, ropeWood, ropePost, ropeCoil, ropeGlass, ropeGlow,
  };
}

function glass(color, emissive) {
  const mat = new THREE.MeshStandardMaterial({
    color,
    roughness: 0.08,
    metalness: 0.1,
    transparent: true,
    opacity: 0.42,
    emissive,
    emissiveIntensity: 0.22,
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
    emissiveIntensity: 1.4,
    roughness: 0.35,
    metalness: 0.05,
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

function paintCrust() {
  const size = 128;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#f6f1e8";
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 180; i += 1) {
    const x = (i * 37) % size;
    const y = (i * 19) % size;
    ctx.fillStyle = i % 3 === 0 ? "rgba(255,255,255,0.7)" : "rgba(214,176,170,0.35)";
    ctx.fillRect(x, y, i % 5 === 0 ? 3 : 1, i % 5 === 0 ? 2 : 1);
  }
  return canvasTexture(canvas);
}

function paintOxblood() {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#6a2a30";
  ctx.fillRect(0, 0, size, size);
  const brickH = 18;
  const brickW = 42;
  for (let row = 0; row < size / brickH; row += 1) {
    const y = row * brickH;
    const shift = row % 2 === 0 ? 0 : brickW / 2;
    ctx.fillStyle = row % 3 === 0 ? "#7a343c" : "#5c242a";
    ctx.fillRect(0, y, size, brickH - 2);
    ctx.fillStyle = "#3a1618";
    for (let x = -brickW; x < size + brickW; x += brickW) {
      ctx.fillRect(x + shift, y, 2, brickH);
    }
  }
  return canvasTexture(canvas);
}

function paintLinen() {
  const size = 128;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#efe2cc";
  ctx.fillRect(0, 0, size, size);
  ctx.strokeStyle = "rgba(120, 86, 48, 0.28)";
  ctx.lineWidth = 1;
  for (let y = 0; y < size; y += 4) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(size, y + 1);
    ctx.stroke();
  }
  ctx.strokeStyle = "rgba(90, 60, 30, 0.18)";
  for (let x = 6; x < size; x += 11) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + 2, size);
    ctx.stroke();
  }
  return canvasTexture(canvas);
}

function paintPitch() {
  const size = 128;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#241c16";
  ctx.fillRect(0, 0, size, size);
  ctx.strokeStyle = "rgba(90, 70, 48, 0.45)";
  ctx.lineWidth = 2;
  for (let i = 0; i < 8; i += 1) {
    ctx.beginPath();
    ctx.moveTo(0, 8 + i * 16);
    ctx.bezierCurveTo(40, 4 + i * 16, 80, 18 + i * 16, 128, 6 + i * 16);
    ctx.stroke();
  }
  return canvasTexture(canvas);
}

function paintLimewash() {
  const size = 128;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#e7efe4";
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 40; i += 1) {
    ctx.fillStyle = i % 2 === 0 ? "rgba(255,255,255,0.35)" : "rgba(90,110,90,0.18)";
    ctx.beginPath();
    ctx.ellipse((i * 23) % size, (i * 17) % size, 16, 6, i, 0, Math.PI * 2);
    ctx.fill();
  }
  return canvasTexture(canvas);
}

function paintStone() {
  const size = 128;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#b7aea2";
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 200; i += 1) {
    const shade = 140 + ((i * 17) % 50);
    ctx.fillStyle = `rgba(${shade},${shade - 8},${shade - 16},0.35)`;
    ctx.fillRect((i * 13) % size, (i * 29) % size, 2, 2);
  }
  return canvasTexture(canvas);
}
