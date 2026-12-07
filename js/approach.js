import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { APPROACH, approachContent, auditApproach, solidRuns } from "./approach-plan.js?v=approach1";

// Three original yards along the drive north to the gold marker.
// Reed gallery opens south off the north cross street. Brine house and
// lantern court open toward the north stub, clear of the beacon plazas.
// Footprints come from approach-plan.js. Eaves, vaults, and lintels stay
// above the opening (3.92m) and are not given colliders.

const BASE_Y = 0.04;
const OPEN = APPROACH.open;

export function addApproachYards(group, colliders) {
  const { colliders: boxes, walls } = approachContent();
  const problems = auditApproach(boxes);
  for (const problem of problems) console.warn(problem);

  const mats = createMaterials();
  const built = [
    ["reed-gallery", "reed"],
    ["brine-house", "brine"],
    ["lantern-court", "lamp"],
  ];
  for (const [name, key] of built) {
    const b = createBuilder(group, name);
    for (const box of boxes) {
      if (!box.mesh.startsWith(key)) continue;
      colliders.push({ minX: box.minX, maxX: box.maxX, minZ: box.minZ, maxZ: box.maxZ });
      if (box.shape === "cyl") addCylinder(b, mats[box.mesh], box.x, box.y0, box.z, box.r, box.r, box.h);
      else addBox(b, mats[box.mesh], box);
    }
    for (const wall of walls) {
      if (wall.building !== key) continue;
      addUpperWall(b, mats[`${key}Wall`], mats[`${key}Glass`], mats[`${key}Trim`], wall);
    }
    if (key === "reed") dressReed(b, mats);
    else if (key === "brine") dressBrine(b, mats);
    else dressLamp(b, mats);
    commit(b);
  }
}

function dressReed(b, mats) {
  const box = APPROACH.reed;
  const door = APPROACH.reedDoor;
  const cx = (box.x0 + box.x1) / 2;
  const cz = (box.z0 + box.z1) / 2;
  layFloor(b, mats.reedFloor, box, "s");
  addCeiling(b, mats.reedDark, box, box.h - 0.28);
  addVault(b, mats.reedThatch, cx, box.h - 0.02, cz, box.x1 - box.x0 + 1.0, box.z1 - box.z0, 1.16);
  addHood(b, mats.reedTrim, "s", box.z0 - APPROACH.plinthOut, door.a - 0.45, door.c + 0.45, OPEN - 0.02, 1.18);
  addDoorTrim(b, mats.reedTrim, "x", box.z0 + APPROACH.t / 2, door.a, door.c, OPEN);
  addFlue(b, mats.reedTrim, mats.reedDark, 24.15, box.h + 1.05, 56.55);
  addFlue(b, mats.reedTrim, mats.reedDark, 24.85, box.h + 0.95, 58.35);
  for (const z of [55.6, 57.5, 59.2]) {
    addPrism(b, mats.reedGold, box.x0 + 1.15, 2.15, z, 0.05, 1.7, 0.55, { cast: true });
  }
  hangLamp(b, mats, 20.25, 4.05, 55.4);
  hangLamp(b, mats, 20.25, 4.05, 58.3);
}

function dressBrine(b, mats) {
  const box = APPROACH.brine;
  const door = APPROACH.brineDoor;
  layFloor(b, mats.brineFloor, box, "e");
  addCeiling(b, mats.brineDark, box, box.h - 0.34);
  addButterfly(b, mats, box);
  addHood(b, mats.brineTrim, "e", box.x1 + APPROACH.plinthOut, door.a - 0.16, door.c + 0.16, OPEN - 0.02, 0.5);
  addDoorTrim(b, mats.brineTrim, "z", box.x1 - APPROACH.t / 2, door.a, door.c, OPEN);
  bandCourse(b, mats.brineTrim, box, door, "e", 2.42, 0.12);
  for (const [x, z, r] of [
    [-24.6, 55.35, 0.7],
    [-22.55, 56.85, 0.66],
    [-24.15, 58.05, 0.62],
  ]) {
    addCylinder(b, mats.brineSalt, x, 0.78, z, r * 0.72, r * 0.72, 0.08);
    addRing(b, mats.brineTrim, x, 0.86, z, r * 0.78, 0.045);
  }
  addPrism(b, mats.brineTrim, -23.4, 2.15, 56.7, 0.08, 0.08, 3.4, { cast: true });
  hangLamp(b, mats, -21.2, 3.95, 61.2);
  hangLamp(b, mats, -24.8, 3.95, 61.2);
}

function dressLamp(b, mats) {
  const box = APPROACH.lamp;
  const door = APPROACH.lampDoor;
  layFloor(b, mats.lampFloor, box, "w");
  addCeiling(b, mats.lampDark, box, box.h - 0.24);
  addFlatRoof(b, mats.lampRoof, mats.lampIron, box);
  addHood(b, mats.lampIron, "w", box.x0 - APPROACH.plinthOut, door.a - 0.16, door.c + 0.16, OPEN - 0.02, 0.5);
  addDoorTrim(b, mats.lampIron, "z", box.x0 + APPROACH.t / 2, door.a, door.c, OPEN);
  addPilasters(b, mats.lampIron, box, door);
  const y = box.h + 0.16;
  addLanternHouse(b, mats, 19.05, 64.15, y, 0.95);
  addLanternHouse(b, mats, 22.35, 65.7, y, 1.12);
  addLanternHouse(b, mats, 24.15, 63.85, y, 0.82);
  for (const x of [18.7, 21.1, 23.4]) hangLamp(b, mats, x, 4.15, 65.15);
}

function addUpperWall(b, mat, glass, trim, wall) {
  if (wall.rounds) {
    addRoundWall(b, mat, glass, trim, wall);
    return;
  }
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
    const y0 = ys[i];
    const y1 = ys[i + 1];
    if (y1 - y0 < 0.03) continue;
    const mid = (y0 + y1) / 2;
    const open = holes.filter((w) => mid > w.y0 + 0.001 && mid < w.y1 - 0.001);
    for (const [s0, s1] of solidRuns(a, c, open.map((w) => [w.a, w.c]))) {
      put(b, mat, wall.axis, wall.fixed, (s0 + s1) / 2, y0, s1 - s0, y1 - y0, wall.t, true);
    }
  }
  for (const w of holes) {
    const gw = w.c - w.a - 0.06;
    const gh = w.y1 - w.y0 - 0.06;
    if (gw > 0.05 && gh > 0.08) {
      put(b, glass, wall.axis, wall.fixed, (w.a + w.c) / 2, w.y0 + 0.03, gw, gh, 0.04, false);
    }
    if (trim) addFrame(b, trim, wall, w.a, w.c, w.y0, w.y1);
  }
}

function addRoundWall(b, mat, glass, trim, wall) {
  const len = wall.u1 - wall.u0;
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.lineTo(len, 0);
  shape.lineTo(len, wall.h);
  shape.lineTo(0, wall.h);
  shape.closePath();
  for (const hole of wall.rounds) {
    const path = new THREE.Path();
    path.absarc(hole.u - wall.u0, hole.y, hole.r, 0, Math.PI * 2, true);
    shape.holes.push(path);
  }
  const geo = new THREE.ExtrudeGeometry(shape, { depth: wall.t, bevelEnabled: false, curveSegments: 14 });
  geo.translate(0, 0, -wall.t / 2);
  if (wall.axis === "z") {
    geo.scale(-1, 1, 1);
    geo.rotateY(Math.PI / 2);
    geo.translate(wall.fixed, BASE_Y, wall.u0);
  } else {
    geo.translate(wall.u0, BASE_Y, wall.fixed);
  }
  geo.computeVertexNormals();
  projectPlanUv(geo, 1.15);
  b.add(mat, geo, true);
  for (const hole of wall.rounds) {
    const glassGeo = new THREE.CircleGeometry(hole.r - 0.05, 18);
    const ringGeo = new THREE.TorusGeometry(hole.r + 0.01, 0.06, 8, 22);
    if (wall.axis === "z") {
      glassGeo.rotateY(Math.PI / 2);
      ringGeo.rotateY(Math.PI / 2);
    }
    glassGeo.translate(wall.axis === "z" ? wall.fixed : hole.u, BASE_Y + hole.y, wall.axis === "z" ? hole.u : wall.fixed);
    ringGeo.translate(wall.axis === "z" ? wall.fixed : hole.u, BASE_Y + hole.y, wall.axis === "z" ? hole.u : wall.fixed);
    b.add(glass, glassGeo, false);
    b.add(trim, ringGeo, true);
  }
}

function addFrame(b, mat, wall, a, c, y0, y1) {
  const bar = 0.06;
  const depth = wall.t;
  put(b, mat, wall.axis, wall.fixed, a, y0, bar, y1 - y0, depth, true);
  put(b, mat, wall.axis, wall.fixed, c, y0, bar, y1 - y0, depth, true);
  put(b, mat, wall.axis, wall.fixed, (a + c) / 2, y1 - bar, c - a, bar, depth, true);
  put(b, mat, wall.axis, wall.fixed, (a + c) / 2, y0, c - a, bar, depth, true);
}

function addDoorTrim(b, mat, axis, fixed, a, c, head) {
  const jw = 0.14;
  const depth = APPROACH.t + 0.06;
  put(b, mat, axis, fixed, a - jw * 0.55, 0, jw, head, depth, true);
  put(b, mat, axis, fixed, c + jw * 0.55, 0, jw, head, depth, true);
  put(b, mat, axis, fixed, (a + c) / 2, head - 0.02, c - a + jw * 1.4, 0.18, depth, true);
}

function addVault(b, mat, x, y0, z, length, span, rise) {
  const shape = new THREE.Shape();
  shape.moveTo(-span / 2, 0);
  shape.quadraticCurveTo(0, rise * 2, span / 2, 0);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, { depth: length, bevelEnabled: false, curveSegments: 8 });
  geo.translate(0, 0, -length / 2);
  geo.rotateY(Math.PI / 2);
  geo.translate(x, BASE_Y + y0, z);
  geo.computeVertexNormals();
  projectPlanUv(geo, 1.2);
  b.add(mat, geo, true);
}

function addButterfly(b, mats, box) {
  const mid = (box.x0 + box.x1) / 2;
  const yLow = box.h + 0.18;
  const yHigh = box.h + 1.22;
  const west = box.x0 - 1.02;
  const east = box.x1 + 0.4;
  const south = box.z0 - 0.32;
  const north = box.z1 + 0.72;
  const thick = 0.14;
  addSlope(b, mats.brineRoof, west, mid + 0.05, south, north, yHigh, yLow, thick);
  addSlope(b, mats.brineRoof, mid - 0.05, east, south, north, yLow, yHigh, thick);
  const yWest = slopeAt(box.x0, west, yHigh, mid, yLow) - thick;
  const yEast = slopeAt(box.x1, mid, yLow, east, yHigh) - thick;
  const yValley = yLow - thick;
  addCheek(b, mats.brineWall, box.x0, mid, box.z0 + APPROACH.t / 2, box.h, yWest, yValley, APPROACH.t);
  addCheek(b, mats.brineWall, mid, box.x1, box.z0 + APPROACH.t / 2, box.h, yValley, yEast, APPROACH.t);
  addCheek(b, mats.brineWall, box.x0, mid, box.z1 - APPROACH.t / 2, box.h, yWest, yValley, APPROACH.t);
  addCheek(b, mats.brineWall, mid, box.x1, box.z1 - APPROACH.t / 2, box.h, yValley, yEast, APPROACH.t);
  addPrism(b, mats.brineTrim, box.x0, box.h, (box.z0 + box.z1) / 2, 0.12, Math.max(0.08, yWest - box.h - 0.02), box.z1 - box.z0);
  addPrism(b, mats.brineTrim, box.x1, box.h, (box.z0 + box.z1) / 2, 0.12, Math.max(0.08, yEast - box.h - 0.02), box.z1 - box.z0);
  addPrism(b, mats.brineDark, mid, yLow - 0.02, (south + north) / 2, 0.28, 0.08, north - south);
}

function slopeAt(x, x0, y0, x1, y1) {
  const t = (x - x0) / (x1 - x0);
  return y0 + (y1 - y0) * t;
}

function addSlope(b, mat, x0, x1, z0, z1, y0, y1, thick) {
  const yAt = (x) => slopeAt(x, x0, y0, x1, y1);
  const top = [
    [x0, yAt(x0), z0],
    [x1, yAt(x1), z0],
    [x1, yAt(x1), z1],
    [x0, yAt(x0), z1],
  ];
  const bot = top.map(([x, y, z]) => [x, y - thick, z]);
  b.add(mat, slabGeometry(bot, top), true);
}

function addCheek(b, mat, x0, x1, z, yBase, y0, y1, thick) {
  const half = thick / 2;
  const zb = z - half;
  const zf = z + half;
  const p = [
    [x0, yBase, zb],
    [x1, yBase, zb],
    [x1, y1, zb],
    [x0, y0, zb],
    [x0, yBase, zf],
    [x1, yBase, zf],
    [x1, y1, zf],
    [x0, y0, zf],
  ];
  b.add(mat, boxFromCorners(p), true);
}

function addFlatRoof(b, mat, edge, box) {
  const overN = 1.05;
  const overS = 0.2;
  const overE = 1.05;
  const overW = 0.38;
  const y = box.h;
  addPrism(
    b,
    mat,
    (box.x0 - overW + box.x1 + overE) / 2,
    y,
    (box.z0 - overS + box.z1 + overN) / 2,
    box.x1 - box.x0 + overW + overE,
    0.16,
    box.z1 - box.z0 + overS + overN
  );
  addPrism(b, edge, (box.x0 + box.x1) / 2, y + 0.16, box.z1 + overN - 0.08, box.x1 - box.x0 + overW + overE, 0.08, 0.14);
  addPrism(b, edge, box.x1 + overE - 0.08, y + 0.16, (box.z0 + box.z1) / 2, 0.14, 0.08, box.z1 - box.z0 + overS + overN);
}

function addLanternHouse(b, mats, x, z, y, scale) {
  const w = 0.92 * scale;
  addPrism(b, mats.lampIron, x, y, z, w, 0.72 * scale, w);
  addPrism(b, mats.lampGlow, x, y + 0.18 * scale, z, w + 0.06, 0.22 * scale, 0.1);
  addPrism(b, mats.lampGlow, x, y + 0.18 * scale, z, 0.1, 0.22 * scale, w + 0.06);
  addPrism(b, mats.lampRoof, x, y + 0.72 * scale, z, w + 0.28, 0.08, w + 0.28);
  const cap = new THREE.ConeGeometry(w * 0.62, 0.42 * scale, 4);
  cap.rotateY(Math.PI / 4);
  cap.translate(x, BASE_Y + y + 0.72 * scale + 0.21 * scale, z);
  cap.computeVertexNormals();
  b.add(mats.lampIron, cap, true);
}

function addPilasters(b, mat, box, door) {
  const proud = 0.07;
  const y0 = 0.5;
  const h = box.h - 0.7;
  for (const x of [18.2, 20.5, 22.75, 24.85]) {
    addPrism(b, mat, x, y0, box.z0 - proud, 0.14, h, 0.08);
    addPrism(b, mat, x, y0, box.z1 + proud, 0.14, h, 0.08);
  }
  addPrism(b, mat, box.x1 + proud, y0, 64.2, 0.08, h, 0.16);
  addPrism(b, mat, box.x1 + proud, y0, 66.2, 0.08, h, 0.16);
  addPrism(b, mat, box.x0 - proud, y0, (door.c + box.z1) / 2, 0.08, h, 0.16);
}

function bandCourse(b, mat, box, door, openFace, y, h) {
  const depth = 0.08;
  bandX(b, mat, box.z0 - depth, box.x0 + 0.15, box.x1 - 0.15, y, h, depth);
  bandX(b, mat, box.z1 + depth, box.x0 + 0.15, box.x1 - 0.15, y, h, depth);
  if (openFace === "e") {
    bandZ(b, mat, box.x1 + depth, box.z0 + 0.15, door.a - 0.08, y, h, depth);
    bandZ(b, mat, box.x1 + depth, door.c + 0.08, box.z1 - 0.15, y, h, depth);
    bandZ(b, mat, box.x0 - depth, box.z0 + 0.15, box.z1 - 0.15, y, h, depth);
  }
}

function layFloor(b, mat, box, openFace) {
  const inset = APPROACH.t * 0.65;
  const x0 = openFace === "w" ? box.x0 + 0.06 : box.x0 + inset;
  const x1 = openFace === "e" ? box.x1 - 0.06 : box.x1 - inset;
  const z0 = openFace === "s" ? box.z0 + 0.06 : box.z0 + inset;
  const z1 = openFace === "n" ? box.z1 - 0.06 : box.z1 - inset;
  addPrism(b, mat, (x0 + x1) / 2, 0.02, (z0 + z1) / 2, x1 - x0, 0.04, z1 - z0, { cast: false });
}

function addCeiling(b, mat, box, y) {
  const x0 = box.x0 + APPROACH.t + 0.04;
  const x1 = box.x1 - APPROACH.t - 0.04;
  const z0 = box.z0 + APPROACH.t + 0.04;
  const z1 = box.z1 - APPROACH.t - 0.04;
  addPrism(b, mat, (x0 + x1) / 2, y, (z0 + z1) / 2, x1 - x0, 0.08, z1 - z0, { cast: false });
}

function addFlue(b, body, cap, x, y, z) {
  addPrism(b, body, x, y, z, 0.55, 0.85, 0.55);
  addPrism(b, cap, x, y + 0.85, z, 0.74, 0.08, 0.74);
}

function hangLamp(b, mats, x, y, z) {
  addPrism(b, mats.hang, x, y + 0.16, z, 0.025, 0.42, 0.025, { cast: false });
  addSphere(b, mats.lampGlow, x, y, z, 0.14);
  addPrism(b, mats.hang, x, y + 0.02, z, 0.2, 0.04, 0.2, { cast: false });
}

function addHood(b, mat, face, outer, u0, u1, y, depth) {
  const u = (u0 + u1) / 2;
  const w = u1 - u0;
  const thick = 0.1;
  if (face === "n") addPrism(b, mat, u, y, outer + depth / 2 - 0.12, w, thick, depth);
  else if (face === "s") addPrism(b, mat, u, y, outer - depth / 2 + 0.12, w, thick, depth);
  else if (face === "e") addPrism(b, mat, outer + depth / 2 - 0.12, y, u, depth, thick, w);
  else addPrism(b, mat, outer - depth / 2 + 0.12, y, u, depth, thick, w);
}

function bandX(b, mat, z, x0, x1, y, h, depth) {
  if (x1 - x0 < 0.08) return;
  addPrism(b, mat, (x0 + x1) / 2, y, z, x1 - x0, h, depth);
}

function bandZ(b, mat, x, z0, z1, y, h, depth) {
  if (z1 - z0 < 0.08) return;
  addPrism(b, mat, x, y, (z0 + z1) / 2, depth, h, z1 - z0);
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

function slabGeometry(bot, top) {
  if (!top) return new THREE.BufferGeometry();
  return boxFromCorners([...bot, ...top]);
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
  projectPlanUv(geo, 1.3);
  return geo;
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
  const dimsV = [h, h, d, d, h, h];
  const s = 1 / tile;
  for (let f = 0; f < 6; f += 1) {
    for (let i = 0; i < 4; i += 1) {
      const idx = f * 4 + i;
      uv.setXY(idx, uv.getX(idx) * dimsU[f] * s, uv.getY(idx) * dimsV[f] * s);
    }
  }
  uv.needsUpdate = true;
}

function addCylinder(b, mat, x, y0, z, radiusTop, radiusBottom, height) {
  const geo = new THREE.CylinderGeometry(radiusTop, radiusBottom, height, 18);
  geo.translate(x, BASE_Y + y0 + height / 2, z);
  b.add(mat, geo, true);
}

function addRing(b, mat, x, y, z, radius, tube) {
  const geo = new THREE.TorusGeometry(radius, tube, 8, 20);
  geo.rotateX(Math.PI / 2);
  geo.translate(x, BASE_Y + y, z);
  b.add(mat, geo, true);
}

function addSphere(b, mat, x, y, z, radius) {
  const geo = new THREE.SphereGeometry(radius, 14, 10);
  geo.translate(x, BASE_Y + y, z);
  b.add(mat, geo, false);
}

function createMaterials() {
  const reedMap = paintReed();
  const thatchMap = paintThatch();
  const plumMap = paintPlum();
  const boneMap = paintBone();
  const saltMap = paintSalt();
  const stoneMap = paintStone();

  const reedWall = pbr(0xffffff, reedMap, 0.9, 0.02, 1.2);
  const reedDark = pbr(0x6d7a5c, reedMap, 0.92, 0.02, 1.2);
  const reedFloor = pbr(0xc6bea4, saltMap, 0.94, 0.02, 1.4);
  const reedThatch = pbr(0xffffff, thatchMap, 0.95, 0.02, 1.1);
  const reedTrim = pbr(0x6a4630, null, 0.72, 0.06, 0.7);
  const reedWood = pbr(0xc4a27a, null, 0.78, 0.04, 0.8);
  const reedGold = pbr(0xd7c48a, null, 0.8, 0.03, 1);
  const reedPlinth = pbr(0x2c2926, stoneMap, 0.94, 0.04, 0.8);
  const reedPost = reedTrim;
  const reedBundle = reedGold;
  const reedGlass = glass(0xc5d2b4, 0x1c2a18);

  const brineWall = pbr(0xffffff, plumMap, 0.9, 0.03, 1.15);
  const brineDark = pbr(0x4a3038, plumMap, 0.92, 0.04, 1.15);
  const brineRoof = pbr(0x2a2228, null, 0.88, 0.08, 1, { flatShading: true });
  const brineTrim = pbr(0x3a2a24, null, 0.55, 0.28, 1);
  const brineWood = pbr(0x8a6248, null, 0.8, 0.04, 0.8);
  const brineFloor = pbr(0xfff6e8, saltMap, 0.72, 0.04, 1.3);
  const brinePlinth = pbr(0x241c1e, stoneMap, 0.94, 0.05, 0.8);
  const brinePost = brineTrim;
  const brineVat = pbr(0x1c3a38, null, 0.38, 0.22, 0.7);
  const brineSalt = pbr(0xf3ead4, saltMap, 0.45, 0.08, 0.5);
  const brineGlass = glass(0xd8c4c8, 0x2a161c);

  const lampWall = pbr(0xffffff, boneMap, 0.88, 0.02, 1.35);
  const lampDark = pbr(0xcbbba6, boneMap, 0.9, 0.03, 1.35);
  const lampRoof = pbr(0xd5c4ae, boneMap, 0.84, 0.04, 1.2);
  const lampIron = pbr(0x7a3c2c, null, 0.48, 0.42, 1);
  const lampFloor = pbr(0x3e3a36, stoneMap, 0.9, 0.06, 1.1);
  const lampPlinth = pbr(0x2a2422, stoneMap, 0.94, 0.05, 0.8);
  const lampPost = lampIron;
  const lampStone = pbr(0x5c534c, stoneMap, 0.9, 0.05, 0.7);
  const lampWood = pbr(0xa88462, null, 0.76, 0.05, 0.75);
  const lampGlow = new THREE.MeshStandardMaterial({
    color: 0xffe2b8,
    emissive: 0xff9a3c,
    emissiveIntensity: 1.7,
    roughness: 0.4,
    metalness: 0.04,
    side: THREE.DoubleSide,
  });
  lampGlow.userData.tile = 1;
  const lampGlass = glass(0xf0d2a4, 0x4a2e16);

  const hang = pbr(0x8a6844, null, 0.46, 0.55, 1);

  return {
    reedWall,
    reedDark,
    reedFloor,
    reedThatch,
    reedTrim,
    reedWood,
    reedGold,
    reedPlinth,
    reedPost,
    reedBundle,
    reedGlass,
    brineWall,
    brineDark,
    brineRoof,
    brineTrim,
    brineWood,
    brineFloor,
    brinePlinth,
    brinePost,
    brineVat,
    brineSalt,
    brineGlass,
    lampWall,
    lampDark,
    lampRoof,
    lampIron,
    lampFloor,
    lampPlinth,
    lampPost,
    lampStone,
    lampWood,
    lampGlow,
    lampGlass,
    hang,
  };
}

function glass(color, emissive) {
  const mat = new THREE.MeshStandardMaterial({
    color,
    roughness: 0.08,
    metalness: 0.08,
    transparent: true,
    opacity: 0.38,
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

function paintReed() {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#b7c4a6";
  ctx.fillRect(0, 0, size, size);
  for (let y = 0; y < size; y += 7) {
    const n = (y / 7) % 3;
    ctx.fillStyle = n === 0 ? "#a3b292" : n === 1 ? "#c5d0b4" : "#97a888";
    ctx.fillRect(0, y, size, 6);
    ctx.fillStyle = "rgba(70, 84, 52, 0.28)";
    ctx.fillRect(0, y + 5, size, 1);
  }
  ctx.strokeStyle = "rgba(86, 62, 36, 0.55)";
  ctx.lineWidth = 3;
  for (let x = 18; x < size; x += 42) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + 2, size);
    ctx.stroke();
  }
  return canvasTexture(canvas);
}

function paintThatch() {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#3e4a34";
  ctx.fillRect(0, 0, size, size);
  for (let y = 0; y < size; y += 10) {
    ctx.fillStyle = y % 20 === 0 ? "#2c3624" : "#526344";
    ctx.fillRect(0, y, size, 8);
    for (let x = (y / 10) % 2 === 0 ? 0 : 8; x < size; x += 16) {
      ctx.fillStyle = "rgba(210, 196, 140, 0.08)";
      ctx.fillRect(x, y + 1, 2, 6);
    }
  }
  return canvasTexture(canvas);
}

function paintPlum() {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#7d4b58";
  ctx.fillRect(0, 0, size, size);
  const lift = 18;
  for (let y = 0; y < size; y += lift) {
    const n = Math.abs((y / lift) % 4);
    ctx.fillStyle = `rgb(${132 + n * 6},${78 + n * 3},${96 + n * 2})`;
    ctx.fillRect(0, y, size, lift - 2);
    ctx.fillStyle = "rgba(42, 22, 28, 0.35)";
    ctx.fillRect(0, y + lift - 2, size, 2);
  }
  return canvasTexture(canvas);
}

function paintBone() {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  const image = ctx.createImageData(size, size);
  const data = image.data;
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const n = Math.sin((x * Math.PI * 3) / size) * Math.sin((y * Math.PI * 2) / size) * 8;
      const i = (y * size + x) * 4;
      data[i] = 236 + n;
      data[i + 1] = 224 + n * 0.7;
      data[i + 2] = 204 + n * 0.4;
      data[i + 3] = 255;
    }
  }
  ctx.putImageData(image, 0, 0);
  ctx.strokeStyle = "rgba(150, 120, 90, 0.16)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(70, 160, 48, 0.2, 2.2);
  ctx.arc(190, 70, 36, 2.4, 5);
  ctx.stroke();
  return canvasTexture(canvas);
}

function paintSalt() {
  const size = 128;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#f4ecdc";
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 280; i += 1) {
    const shade = 210 + Math.floor(Math.random() * 40);
    ctx.fillStyle = `rgb(${shade},${shade - 8},${shade - 22})`;
    ctx.fillRect(Math.random() * size, Math.random() * size, 2, 2);
  }
  return canvasTexture(canvas);
}

function paintStone() {
  const size = 128;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#3a342f";
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 180; i += 1) {
    const shade = 40 + Math.floor(Math.random() * 30);
    ctx.fillStyle = `rgba(${shade},${shade - 2},${shade - 4},0.65)`;
    ctx.fillRect(Math.random() * size, Math.random() * size, 3, 2);
  }
  return canvasTexture(canvas);
}
