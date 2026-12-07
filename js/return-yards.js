import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { RETURN, returnContent, auditReturn, solidRuns } from "./return-plan.js?v=cffeb0d";

// Four original halls on the drive home from the east way-beacon.
// 扇廊 opens south off the east junction. 折棚 opens west onto the east
// avenue. 舟棚 and 鱗軒 flank the spawn cross street, clear of the plaza.
// Footprints come from return-plan.js. Eaves stay above the 3.92m opening
// and are not given colliders.

const BASE_Y = 0.04;
const OPEN = RETURN.open;
const EAVE = 4.08;

export function addReturnYards(group, colliders) {
  const { colliders: boxes, walls } = returnContent();
  const problems = auditReturn(colliders);
  for (const problem of problems) console.warn(problem);

  const mats = createMaterials();
  const built = [
    ["fan-gallery", "fan", dressFan],
    ["fold-shed", "fold", dressFold],
    ["hull-shed", "hull", dressHull],
    ["scale-porch", "scale", dressScale],
  ];
  const root = new THREE.Group();
  root.name = "return-yards";

  for (const [name, key, dress] of built) {
    const b = createBuilder(root, name);
    for (const box of boxes) {
      if (!box.mesh.startsWith(key)) continue;
      colliders.push({ minX: box.minX, maxX: box.maxX, minZ: box.minZ, maxZ: box.maxZ });
      addBox(b, mats[box.mesh] || mats[`${key}Wood`], box);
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

function dressFan(b, mats) {
  const box = RETURN.fan;
  const door = RETURN.fanDoor;
  layFloor(b, mats.fanFloor, box, "s");
  addDoorTrim(b, mats.fanTrim, "x", box.z0 + RETURN.t / 2, door.a, door.c, OPEN);
  addHood(b, mats.fanTrim, "s", box.z0 - RETURN.plinthOut, door.a - 0.2, door.c + 0.2, EAVE, 1.35);
  addFans(b, mats, box);
  addPrism(b, mats.fanTrim, (box.x0 + box.x1) / 2, box.h + 0.02, (box.z0 + box.z1) / 2, box.x1 - box.x0 - 0.4, 0.1, 0.16);
  hangLamp(b, mats.fanGlow, mats.fanTrim, 36.3, 4.35, 56.4);
  hangLamp(b, mats.fanGlow, mats.fanTrim, 36.3, 4.35, 59.6);
}

function dressFold(b, mats) {
  const box = RETURN.fold;
  const door = RETURN.foldDoor;
  layFloor(b, mats.foldFloor, box, "w");
  addDoorTrim(b, mats.foldTrim, "z", box.x0 + RETURN.t / 2, door.a, door.c, OPEN);
  addHood(b, mats.foldTrim, "w", box.x0 - RETURN.plinthOut, door.a - 0.15, door.c + 0.15, EAVE, 1.15);
  addFoldedRoof(b, mats.foldRoof, mats.foldCrease, box);
  bandFold(b, mats.foldTrim, box, door, 2.05, 0.1);
  hangLamp(b, mats.foldGlow, mats.foldTrim, 48.6, 4.15, 35.5);
  hangLamp(b, mats.foldGlow, mats.foldTrim, 50.4, 4.15, 35.5);
}

function dressHull(b, mats) {
  const box = RETURN.hull;
  const door = RETURN.hullDoor;
  layFloor(b, mats.hullFloor, box, "s");
  addDoorTrim(b, mats.hullKeel, "x", box.z0 + RETURN.t / 2, door.a, door.c, OPEN);
  addHood(b, mats.hullKeel, "s", box.z0 - RETURN.plinthOut, door.a - 0.2, door.c + 0.2, EAVE, 1.2);
  addHullRoof(b, mats.hullRoof, box);
  addPrism(
    b,
    mats.hullKeel,
    (box.x0 + box.x1) / 2,
    box.h + 2.42,
    (box.z0 + box.z1) / 2 + 0.15,
    box.x1 - box.x0 - 0.8,
    0.16,
    0.22
  );
  for (const z of [9.4, 12.2, 14.8]) {
    addRib(b, mats.hullKeel, box.x0 + 1.1, box.x1 - 1.1, z, box.h + 0.15, 1.7);
  }
  hangLamp(b, mats.hullGlow, mats.hullKeel, 53.3, 4.2, 10.4);
  hangLamp(b, mats.hullGlow, mats.hullKeel, 53.3, 4.2, 13.6);
}

function dressScale(b, mats) {
  const box = RETURN.scale;
  const door = RETURN.scaleDoor;
  layFloor(b, mats.scaleFloor, box, "n");
  addDoorTrim(b, mats.scaleFrame, "x", box.z1 - RETURN.t / 2, door.a, door.c, OPEN);
  addHood(b, mats.scaleFrame, "n", box.z1 + RETURN.plinthOut, door.a - 0.25, door.c + 0.25, EAVE, 1.25);
  addFrameGrid(b, mats.scaleFrame, box, door);
  addScaleRoof(b, mats.scaleRoof, box);
  hangLamp(b, mats.scaleGlow, mats.scaleFrame, -55.2, 4.05, -13.4);
  hangLamp(b, mats.scaleGlow, mats.scaleFrame, -55.2, 4.05, -15.6);
}

function addFans(b, mats, box) {
  const pivotZ = box.z0 + 0.85;
  const y = box.h + 0.42;
  const radius = 3.05;
  for (const x of [33.1, 35.35, 37.5, 39.7]) {
    addFan(b, mats.fanPaper, x, y, pivotZ, radius, 0.11, 0);
    addFanRibs(b, mats.fanTrim, x, y, pivotZ, radius - 0.15, 0.11);
  }
  const northZ = box.z1 - 0.7;
  for (const x of [34.2, 38.6]) {
    addFan(b, mats.fanPaper, x, y + 0.08, northZ, 2.15, -0.08, Math.PI);
  }
}

function addFan(b, mat, x, y, z, radius, tilt, spin) {
  const spread = Math.PI * 0.78;
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.absarc(0, 0, radius, -spread / 2, spread / 2, false);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.06, bevelEnabled: false, curveSegments: 8 });
  geo.rotateX(Math.PI / 2 + tilt);
  geo.rotateY(spin);
  geo.translate(x, BASE_Y + y, z);
  geo.computeVertexNormals();
  b.add(mat, geo, true);
}

function addFanRibs(b, mat, x, y, z, radius, tilt) {
  const spread = Math.PI * 0.72;
  for (let i = 0; i < 5; i += 1) {
    const ang = -spread / 2 + (spread * i) / 4;
    const geo = new THREE.BoxGeometry(0.04, radius, 0.02);
    geo.translate(0, radius / 2, 0.04);
    geo.rotateZ(ang);
    geo.rotateX(Math.PI / 2 + tilt);
    geo.translate(x, BASE_Y + y, z);
    b.add(mat, geo, true);
  }
}

function addFoldedRoof(b, roof, crease, box) {
  const x0 = box.x0 - 1.5;
  const x1 = box.x1 + 0.4;
  const z0 = box.z0 - 0.22;
  const z1 = box.z1 + 0.32;
  const stops = [0, 0.2, 0.38, 0.58, 0.78, 1];
  const heights = [4.32, 5.72, 4.42, 6.22, 4.5, 5.48];
  for (let i = 0; i < stops.length - 1; i += 1) {
    const xa = x0 + (x1 - x0) * stops[i];
    const xb = x0 + (x1 - x0) * stops[i + 1];
    addWedgeX(b, roof, xa, heights[i], xb, heights[i + 1], z0, z1, 0.14);
    if (i % 2 === 1) {
      const y = Math.min(heights[i], heights[i + 1]);
      addPrism(b, crease, xb, y - 0.02, (z0 + z1) / 2, 0.1, 0.08, z1 - z0);
    }
  }
}

function addHullRoof(b, mat, box) {
  const z0 = box.z0 - 1.05;
  const z1 = box.z1 + 0.35;
  const x0 = box.x0 - 0.12;
  const x1 = box.x1 + 0.12;
  const rise = 2.48;
  const steps = 12;
  for (let i = 0; i < steps; i += 1) {
    const t0 = i / steps;
    const t1 = (i + 1) / steps;
    const za = z0 + (z1 - z0) * t0;
    const zb = z0 + (z1 - z0) * t1;
    const ya = box.h + Math.sin(Math.PI * t0) * rise;
    const yb = box.h + Math.sin(Math.PI * t1) * rise;
    addWedgeZ(b, mat, x0, x1, za, ya, zb, yb, 0.16);
  }
}

function addRib(b, mat, x0, x1, z, y0, rise) {
  const steps = 6;
  for (let i = 0; i < steps; i += 1) {
    const t0 = i / steps;
    const t1 = (i + 1) / steps;
    const xa = x0 + (x1 - x0) * t0;
    const xb = x0 + (x1 - x0) * t1;
    const ya = y0 + Math.sin(Math.PI * t0) * rise;
    const yb = y0 + Math.sin(Math.PI * t1) * rise;
    addWedgeX(b, mat, xa, ya, xb, yb, z - 0.045, z + 0.045, 0.06);
  }
}

function addScaleRoof(b, mat, box) {
  const cols = 8;
  const rows = 5;
  const xPad = 0.45;
  const usable = box.x1 - box.x0 - xPad * 2;
  for (let row = 0; row < rows; row += 1) {
    const z = box.z0 + 1.15 + row * ((box.z1 - box.z0 - 1.6) / (rows - 1));
    const lift = Math.sin((row / (rows - 1)) * Math.PI) * 1.15;
    const y = box.h + 0.15 + lift;
    const shift = row % 2 === 0 ? 0 : usable / cols / 2;
    for (let col = 0; col < cols; col += 1) {
      const x = box.x0 + xPad + shift + ((col + 0.5) / cols) * usable;
      if (x < box.x0 + 0.2 || x > box.x1 - 0.2) continue;
      addScale(b, mat, x, y, z, 0.72);
    }
  }
  const porchZ = box.z1 + 0.95;
  for (const x of [-56.2, -54.3, -52.4]) {
    addScale(b, mat, x, EAVE + 0.22, porchZ, 0.78);
  }
}

function addScale(b, mat, x, y, z, radius) {
  const geo = new THREE.SphereGeometry(radius, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.45);
  geo.scale(1, 0.38, 1.15);
  geo.translate(x, BASE_Y + y, z);
  geo.computeVertexNormals();
  b.add(mat, geo, true);
}

function addFrameGrid(b, mat, box, door) {
  const y0 = 0.5;
  const h = box.h - 0.7;
  const posts = [-56.4, -54.5, -52.2, -50.4, -48.2, -46.7];
  for (const x of posts) {
    if (x > door.a + 0.2 && x < door.c - 0.2) continue;
    addPrism(b, mat, x, y0, box.z1 + 0.08, 0.1, h, 0.08);
    addPrism(b, mat, x, y0, box.z0 - 0.08, 0.1, h, 0.08);
  }
  const rail = (z, y, height) => {
    addPrism(b, mat, (box.x0 + door.a) / 2, y, z, Math.max(0.2, door.a - box.x0 - 0.2), height, 0.07);
    addPrism(b, mat, (door.c + box.x1) / 2, y, z, Math.max(0.2, box.x1 - door.c - 0.2), height, 0.07);
  };
  rail(box.z1 + 0.08, 2.15, 0.08);
  addPrism(b, mat, (box.x0 + box.x1) / 2, box.h - 0.18, box.z1 + 0.08, box.x1 - box.x0 - 0.2, 0.1, 0.08);
  addPrism(b, mat, box.x0 - 0.06, y0, (box.z0 + box.z1) / 2, 0.08, h, box.z1 - box.z0 - 0.4);
  addPrism(b, mat, box.x1 + 0.06, y0, (box.z0 + box.z1) / 2, 0.08, h, box.z1 - box.z0 - 0.4);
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
  const depth = RETURN.t + 0.08;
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

function bandFold(b, mat, box, door, y, h) {
  addPrism(b, mat, (box.x0 + box.x1) / 2, y, box.z0 - 0.05, box.x1 - box.x0, h, 0.06);
  addPrism(b, mat, (box.x0 + box.x1) / 2, y, box.z1 + 0.05, box.x1 - box.x0, h, 0.06);
  addPrism(b, mat, box.x1 + 0.05, y, (box.z0 + box.z1) / 2, 0.06, h, box.z1 - box.z0);
  const west = box.x0 - 0.05;
  addPrism(b, mat, west, y, (box.z0 + door.a) / 2, 0.06, h, Math.max(0.2, door.a - box.z0 - 0.15));
  addPrism(b, mat, west, y, (door.c + box.z1) / 2, 0.06, h, Math.max(0.2, box.z1 - door.c - 0.15));
}

function layFloor(b, mat, box, openFace) {
  const inset = RETURN.t * 0.55;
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

function addSphere(b, mat, x, y, z, radius) {
  const geo = new THREE.SphereGeometry(radius, 12, 8);
  geo.translate(x, BASE_Y + y, z);
  b.add(mat, geo, true);
}

function createMaterials() {
  const indigo = paintIndigo();
  const paper = paintPaper();
  const straw = paintStraw();
  const verd = paintVerdigris();
  const lime = paintLime();
  const amber = paintAmber();
  const stone = paintStone();

  const fanWall = pbr(0xffffff, indigo, 0.9, 0.03, 1.3);
  const fanPlinth = pbr(0xc4b7a4, stone, 0.92, 0.04, 0.8);
  const fanTrim = pbr(0xa33b32, null, 0.55, 0.16, 0.7);
  const fanPaper = pbr(0xfff6e4, paper, 0.78, 0.02, 1.1);
  const fanFloor = pbr(0xc4a36a, stone, 0.86, 0.04, 1.15);
  const fanWood = pbr(0x8d5a3c, null, 0.78, 0.05, 0.8);
  const fanCounter = fanWood;
  const fanChest = pbr(0x6e3a32, null, 0.7, 0.08, 0.7);
  const fanGlass = glass(0xc9d4e4, 0x1a2740);
  const fanGlow = glow(0xffe0b0, 0xff9a3a);

  const foldWall = pbr(0xb7aea2, stone, 0.9, 0.04, 1.15);
  const foldPlinth = pbr(0x4a453f, stone, 0.92, 0.05, 0.75);
  const foldTrim = pbr(0x2e2924, null, 0.5, 0.22, 0.8);
  const foldRoof = pbr(0xfff1c4, straw, 0.72, 0.06, 1.05, { flatShading: true });
  const foldCrease = pbr(0x3a3428, null, 0.6, 0.12, 0.6);
  const foldFloor = pbr(0x6a5c4c, stone, 0.9, 0.04, 1.2);
  const foldWood = pbr(0x5c4636, null, 0.8, 0.05, 0.75);
  const foldRack = foldWood;
  const foldGlass = glass(0xf0e2b8, 0x3a3018);
  const foldGlow = glow(0xfff0c8, 0xffb040);

  const hullWall = pbr(0xffffff, verd, 0.72, 0.18, 1.2);
  const hullPlinth = pbr(0x24302c, stone, 0.9, 0.06, 0.75);
  const hullRoof = pbr(0x3a2418, null, 0.84, 0.08, 1, { flatShading: true });
  const hullKeel = pbr(0x8e3b32, null, 0.48, 0.28, 0.7);
  const hullFloor = pbr(0xd7c4a4, stone, 0.88, 0.04, 1.15);
  const hullWood = pbr(0xa07848, null, 0.76, 0.05, 0.8);
  const hullCradle = hullWood;
  const hullChest = pbr(0x2c4a44, verd, 0.7, 0.12, 0.7);
  const hullGlass = glass(0xb7ddd4, 0x14302a);
  const hullGlow = glow(0xd8fff2, 0x3ec8a8);

  const scaleWall = pbr(0xfffaf2, lime, 0.9, 0.02, 1.25);
  const scalePlinth = pbr(0x2c2826, stone, 0.92, 0.05, 0.75);
  const scaleFrame = pbr(0x2a2624, null, 0.62, 0.12, 0.7);
  const scaleRoof = pbr(0xffffff, amber, 0.42, 0.28, 0.85);
  const scaleFloor = pbr(0x6d5344, stone, 0.9, 0.04, 1.1);
  const scaleWood = pbr(0xc47a32, amber, 0.55, 0.16, 0.7);
  const scaleCrate = scaleWood;
  const scaleGlass = glass(0xf6e2c4, 0x4a3010);
  const scaleGlow = glow(0xffe2b8, 0xff8a2a);

  return {
    fanWall, fanPlinth, fanTrim, fanPaper, fanFloor, fanWood, fanCounter, fanChest, fanGlass, fanGlow,
    foldWall, foldPlinth, foldTrim, foldRoof, foldCrease, foldFloor, foldWood, foldRack, foldGlass, foldGlow,
    hullWall, hullPlinth, hullRoof, hullKeel, hullFloor, hullWood, hullCradle, hullChest, hullGlass, hullGlow,
    scaleWall, scalePlinth, scaleFrame, scaleRoof, scaleFloor, scaleWood, scaleCrate, scaleGlass, scaleGlow,
  };
}

function glass(color, emissive) {
  const mat = new THREE.MeshStandardMaterial({
    color,
    roughness: 0.08,
    metalness: 0.12,
    transparent: true,
    opacity: 0.4,
    emissive,
    emissiveIntensity: 0.24,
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
    emissiveIntensity: 1.45,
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
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

function paintIndigo() {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#243656";
  ctx.fillRect(0, 0, size, size);
  for (let y = 0; y < size; y += 28) {
    ctx.fillStyle = y % 56 === 0 ? "#1b2944" : "#2c4064";
    ctx.fillRect(0, y, size, 26);
    ctx.fillStyle = "rgba(196, 168, 120, 0.18)";
    ctx.fillRect(0, y + 25, size, 2);
  }
  return canvasTexture(canvas);
}

function paintPaper() {
  const size = 128;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#f4ead4";
  ctx.fillRect(0, 0, size, size);
  ctx.strokeStyle = "rgba(163, 59, 50, 0.35)";
  ctx.lineWidth = 1;
  for (let i = -size; i < size * 2; i += 14) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + size, size);
    ctx.stroke();
  }
  return canvasTexture(canvas);
}

function paintStraw() {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#e7c56a";
  ctx.fillRect(0, 0, size, size);
  for (let y = 0; y < size; y += 8) {
    ctx.fillStyle = y % 16 === 0 ? "#f3dc8e" : "#d7b256";
    ctx.fillRect(0, y, size, 7);
  }
  ctx.strokeStyle = "rgba(58, 48, 28, 0.28)";
  ctx.lineWidth = 2;
  for (let x = 12; x < size; x += 36) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x - 6, size);
    ctx.stroke();
  }
  return canvasTexture(canvas);
}

function paintVerdigris() {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#3f7c72";
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 80; i += 1) {
    const x = (i * 47) % size;
    const y = (i * 29) % size;
    ctx.fillStyle = i % 2 === 0 ? "rgba(186, 214, 196, 0.18)" : "rgba(24, 58, 52, 0.22)";
    ctx.beginPath();
    ctx.ellipse(x, y, 18, 8, i, 0, Math.PI * 2);
    ctx.fill();
  }
  return canvasTexture(canvas);
}

function paintLime() {
  const size = 128;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#f7f1e6";
  ctx.fillRect(0, 0, size, size);
  ctx.strokeStyle = "rgba(90, 80, 70, 0.15)";
  ctx.strokeRect(6, 6, size - 12, size - 12);
  ctx.fillStyle = "rgba(210, 196, 170, 0.35)";
  ctx.fillRect(0, size - 8, size, 8);
  return canvasTexture(canvas);
}

function paintAmber() {
  const size = 128;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  const grd = ctx.createRadialGradient(40, 36, 8, 64, 70, 80);
  grd.addColorStop(0, "#f0b15a");
  grd.addColorStop(1, "#a85a22");
  ctx.fillStyle = grd;
  ctx.fillRect(0, 0, size, size);
  ctx.strokeStyle = "rgba(90, 40, 12, 0.45)";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(64, 78, 46, Math.PI * 1.05, Math.PI * 1.95);
  ctx.stroke();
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
  for (let i = 0; i < 240; i += 1) {
    const shade = 150 + ((i * 17) % 40);
    ctx.fillStyle = `rgba(${shade},${shade - 8},${shade - 16},0.35)`;
    ctx.fillRect((i * 13) % size, (i * 29) % size, 2, 2);
  }
  return canvasTexture(canvas);
}
