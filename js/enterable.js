import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { addApproachYards } from "./approach.js?v=f4b04d8";
import { addReturnYards } from "./return-yards.js?v=f4b04d8";
import { addCargoYards } from "./cargo-yards.js?v=f4b04d8";
import { addNorthYards } from "./north-yards.js?v=f4b04d8";

// Second roadside set. These are not solid footprints: each wall is its own
// {minX,maxX,minZ,maxZ} slab, and vehicle bays are left out of that list so
// resolveCollisions in game.js lets the car through. Collision is flat, so a
// lintel, hood, or loft must not grow a footprint or it would seal the bay.
// Openings are 3.92m — above the car roof (1.44m) and the chase camera (~3.4m).

const BASE_Y = 0.04;
const OPEN = 3.92;
const T = 0.72;
const PLINTH_H = 0.5;
const PLINTH_OUT = 0.045;

const DYE = { x0: -30.55, x1: -19.55, z0: -24.5, z1: -14.2, h: 5.1 };
const DYE_DOOR = { a: -27.7, c: -22.4 };

const LEDGER = { x0: -14.9, x1: -7.45, z0: -24.5, z1: -14.2, h: 4.74 };
const LEDGER_DOOR = { a: -13.375, c: -8.975 };

const COPPER = { x0: 7.4, x1: 12.25, z0: -24.5, z1: -13.4, h: 4.62 };
const COPPER_DOOR = { a: 8.125, c: 11.525 };

const SLAT = { x0: -30.55, x1: -21.6, z0: 11.75, z1: 21.75, h: 4.68 };
const SLAT_DOOR = { a: -28.475, c: -23.675 };

export function addEnterableBlock(group, colliders) {
  const before = colliders.length;
  const mats = createBlockMaterials();
  const buildings = [
    ["dye-hall", buildDyeHall],
    ["ledger-hall", buildLedgerHall],
    ["copper-lane", buildCopperLane],
    ["slat-nave", buildSlatNave],
  ];
  for (const [name, build] of buildings) {
    const b = createBuilder(group, colliders, name);
    build(b, mats);
    commit(b);
  }
  // North-approach yards sit beyond this block: reed gallery, brine house, lantern court.
  addApproachYards(group, colliders);
  // Return halls: fan gallery, folded shed, hull shed, and scale porch.
  addReturnYards(group, colliders);
  // South-cargo halls: salt court, drum vault, and rope works.
  addCargoYards(group, colliders);
  // North-street galleries inside this block: ink porch and lacquer gallery.
  addNorthYards(group, colliders);
  warnIfLanesOrRoadsBlocked(colliders.slice(before));
}

function buildDyeHall(b, mats) {
  const box = DYE;
  const door = { ...DYE_DOOR, openH: OPEN };
  shell(b, mats.ochre, mats.sand, box, [door], dyeWindows(box), mats);
  timberFrame(b, mats.timber, box, door);
  addDoorTrim(b, mats.timber, "x", box.z1 - T / 2, door.a, door.c, 0, OPEN, T);
  addHood(b, mats.timber, "n", box.z1 + PLINTH_OUT, door.a, door.c, OPEN - 0.02, 1.25);
  parkedLeaf(b, mats.wood, box, door);
  addRidge(b, mats.tile, (box.x0 + box.x1) / 2, box.h - 0.04, (box.z0 + box.z1) / 2, box.x1 - box.x0 + 1.35, box.z1 - box.z0 + 1.45, 1.72, "x");
  addFlue(b, mats.tile, mats.timber, -22.4, box.h + 0.7, -17.4);
  layFloor(b, mats.honey, box, true, false);
  addCeiling(b, mats.honeyDark, inner(box), box.h - 0.34, null);
  addBeams(b, mats.timber, inner(box), box.h - 0.56, "z", [-26.6, -24.2, -21.8]);
  loftAndVats(b, mats);
  hangCloth(b, mats);
  hangLamp(b, mats, -25.05, 4.15, -17.6);
  hangLamp(b, mats, -25.05, 4.15, -20.6);
  addMural(b, mats.mural, -25.05, box.z0 + T + 0.04);
}

function buildLedgerHall(b, mats) {
  const box = LEDGER;
  const door = { ...LEDGER_DOOR, openH: OPEN };
  shell(b, mats.lime, mats.sand, box, [door], ledgerWindows(box), mats);
  addGlazeBand(b, mats.glaze, box, door);
  addDoorTrim(b, mats.bronze, "x", box.z1 - T / 2, door.a, door.c, 0, OPEN, T);
  addHood(b, mats.bronze, "n", box.z1 + PLINTH_OUT, door.a - 0.15, door.c + 0.15, OPEN - 0.02, 0.95);
  addFlatRoof(b, mats.lime, mats.bronze, box);
  addParapetRing(b, mats.limeDeep, mats.bronze, box, box.h + 0.12, 0.46);
  addClerestory(b, mats, box);
  layFloor(b, mats.limeFloor, box, true, false);
  addCeiling(b, mats.limeDeep, inner(box), box.h - 0.22, { z0: -20.25, z1: -18.45 });
  ledgerInterior(b, mats, box);
  hangLamp(b, mats, -11.6, 3.95, -17.4);
  hangLamp(b, mats, -10.3, 3.95, -20.2);
  hangLamp(b, mats, -9.0, 3.95, -17.4);
}

function buildCopperLane(b, mats) {
  const box = COPPER;
  const north = { ...COPPER_DOOR, openH: OPEN };
  const south = { ...COPPER_DOOR, openH: OPEN };
  shell(b, mats.copper, mats.sand, box, [north], copperWindows(box), mats, { s: [south] });
  addDoorTrim(b, mats.copperDark, "x", box.z1 - T / 2, north.a, north.c, 0, OPEN, T);
  addDoorTrim(b, mats.copperDark, "x", box.z0 + T / 2, south.a, south.c, 0, OPEN, T);
  addHood(b, mats.copperDark, "n", box.z1 + PLINTH_OUT, north.a - 0.1, north.c + 0.1, OPEN - 0.02, 1.15);
  addHood(b, mats.copperDark, "s", box.z0 - PLINTH_OUT, south.a - 0.1, south.c + 0.1, OPEN - 0.02, 1.05);
  addRidge(b, mats.copperRoof, 9.82, box.h - 0.03, (box.z0 + box.z1) / 2, 5.05, box.z1 - box.z0 + 0.4, 0.78, "z");
  layFloor(b, mats.sandFloor, box, true, true);
  addRunner(b, mats.sandDark, north.a + 0.25, north.c - 0.25, box.z0 + 0.08, box.z1 - 0.04);
  addCeiling(b, mats.copperDark, inner(box), box.h - 0.2, null);
  copperStalls(b, mats, box);
  hangLamp(b, mats, 9.82, 3.85, -15.15);
  hangLamp(b, mats, 9.82, 3.85, -18.55);
  hangLamp(b, mats, 9.82, 3.85, -21.95);
}

function buildSlatNave(b, mats) {
  const box = SLAT;
  const south = { ...SLAT_DOOR, openH: OPEN };
  const north = { ...SLAT_DOOR, openH: OPEN };
  shell(b, mats.clay, mats.sand, box, [north], slatWindows(box), mats, { s: [south] });
  addDoorTrim(b, mats.char, "x", box.z0 + T / 2, south.a, south.c, 0, OPEN, T);
  addDoorTrim(b, mats.char, "x", box.z1 - T / 2, north.a, north.c, 0, OPEN, T);
  addHood(b, mats.char, "s", box.z0 - PLINTH_OUT, south.a - 0.2, south.c + 0.2, OPEN - 0.02, 1.05);
  addHood(b, mats.char, "n", box.z1 + PLINTH_OUT, north.a - 0.2, north.c + 0.2, OPEN - 0.02, 0.85);
  addSlatSkin(b, mats.char, box, south, north);
  addRingSlab(b, mats.clayDeep, box.x0 - 0.42, box.x1 + 0.42, box.z0 - 0.42, box.z1 + 0.42, box.h - 0.02, {
    x0: -27.25,
    x1: -24.85,
    z0: box.z0 + 1.7,
    z1: box.z1 - 1.7,
  });
  addMonitor(b, mats, box);
  layFloor(b, mats.honeyDark, box, true, true);
  addCeiling(b, mats.char, inner(box), box.h - 0.18, { x0: -27.25, x1: -24.85 });
  addBeams(b, mats.char, inner(box), box.h - 0.42, "x", [14.0, 16.8, 19.5]);
  slatInterior(b, mats, box);
  hangLamp(b, mats, -26.1, 3.85, 14.8);
  hangLamp(b, mats, -26.1, 3.85, 18.7);
}

function shell(b, wallMat, plinthMat, box, northDoors, windows, mats, extraDoors = {}) {
  const faces = [
    ["s", "x", box.z0 + T / 2, box.x0, box.x1, extraDoors.s || [], windows.s || []],
    ["n", "x", box.z1 - T / 2, box.x0, box.x1, northDoors, windows.n || []],
    ["w", "z", box.x0 + T / 2, box.z0, box.z1, extraDoors.w || [], windows.w || []],
    ["e", "z", box.x1 - T / 2, box.z0, box.z1, extraDoors.e || [], windows.e || []],
  ];
  for (const [face, axis, fixed, u0, u1, doors, wins] of faces) {
    addWall(b, {
      mat: wallMat,
      face,
      axis,
      fixed,
      u0,
      u1,
      h: box.h,
      t: T,
      doors,
      windows: wins,
      glass: mats.glass,
      trim: mats.trim,
      collide: false,
    });
    addWall(b, {
      mat: plinthMat,
      face,
      axis,
      fixed,
      u0,
      u1,
      h: PLINTH_H,
      t: T,
      doors,
      outset: PLINTH_OUT,
      collide: true,
    });
  }
}

function dyeWindows(box) {
  return {
    s: wins([-28.75, -25.85, -23.05, -20.35], 0.9, 1.58, 3.12),
    n: wins([-29.15], 0.72, 1.7, 3.05),
    w: wins([-21.7, -17.15], 0.82, 1.66, 3.16),
    e: wins([-21.7, -17.15], 0.82, 1.66, 3.16),
  };
}

function ledgerWindows(box) {
  return {
    s: wins([-13.2, -11.15, -9.1], 0.86, 1.55, 3.05),
    // Tall glazed bays beside the vehicle opening. The plinth footprint
    // still fills these, so the car is stopped by stone, not by the gap.
    n: [
      { a: box.x0 + 0.32, c: box.x0 + 1.15, y0: 0.7, y1: OPEN },
      { a: box.x1 - 1.15, c: box.x1 - 0.32, y0: 0.7, y1: OPEN },
    ],
    w: wins([-21.4, -16.9], 0.78, 1.6, 3.08),
    e: wins([-21.4, -16.9], 0.78, 1.6, 3.08),
  };
}

function copperWindows() {
  return {
    s: [],
    n: [],
    w: wins([-22.65, -20.15, -17.65, -15.15], 0.34, 1.5, 3.22),
    e: wins([-21.15, -16.35], 0.7, 2.15, 3.25),
  };
}

function slatWindows() {
  return {
    s: [],
    n: [],
    w: wins([14.7, 18.8], 0.92, 1.52, 2.92),
    e: wins([14.7, 18.8], 0.92, 1.52, 2.92),
  };
}

function wins(centers, w, y0, y1) {
  return centers.map((u) => ({ a: u - w / 2, c: u + w / 2, y0, y1 }));
}

function timberFrame(b, mat, box, door) {
  const posts = [
    [box.x0, box.z0],
    [box.x1, box.z0],
    [box.x0, box.z1],
    [box.x1, box.z1],
  ];
  for (const [x, z] of posts) {
    addPrism(b, mat, x, 0, z, 0.24, box.h, 0.24);
  }
  bandX(b, mat, box.z0 - PLINTH_OUT - 0.02, box.x0, box.x1, 3.38, 0.16, 0.1);
  bandX(b, mat, box.z0 - PLINTH_OUT - 0.02, box.x0, box.x1, 1.4, 0.12, 0.08);
  bandZ(b, mat, box.x0 - PLINTH_OUT - 0.02, box.z0, box.z1, 3.38, 0.16, 0.1);
  bandZ(b, mat, box.x1 + PLINTH_OUT + 0.02, box.z0, box.z1, 3.38, 0.16, 0.1);
  bandX(b, mat, box.z1 + PLINTH_OUT + 0.02, box.x0, door.a - 0.12, 3.38, 0.16, 0.1);
  bandX(b, mat, box.z1 + PLINTH_OUT + 0.02, door.c + 0.12, box.x1, 3.38, 0.16, 0.1);
}

function parkedLeaf(b, mat, box, door) {
  const w = 1.85;
  const x = (door.c + box.x1) / 2;
  if (x - w / 2 < door.c + 0.25) return;
  addPrism(b, mat, x, 0.06, box.z1 + PLINTH_OUT + 0.06, w, 3.2, 0.1);
}

function loftAndVats(b, mats) {
  const inn = inner(DYE);
  const y = 4.02;
  addPrism(b, mats.honey, (inn.x0 + -28.05) / 2, y, (inn.z0 + inn.z1) / 2, -28.05 - inn.x0, 0.12, inn.z1 - inn.z0 - 0.3);
  for (const z of [-17.3, -20.5]) {
    addPrism(b, mats.timber, -28.2, 0, z, 0.28, y, 0.28);
    footprint(b, -28.2, z, 0.28, 0.28);
  }
  addPrism(b, mats.wood, -29.15, y + 0.12, -21.4, 0.7, 0.45, 0.7, { cast: true });
  addPrism(b, mats.indigo, -29.05, y + 0.12, -18.2, 0.55, 0.32, 0.8);
  for (const x of [-28.55, -25.05, -21.55]) {
    addCylinder(b, mats.ceramic, x, 0.05, -23.05, 0.46, 0.5, 0.62);
    addCylinder(b, mats.indigo, x, 0.6, -23.05, 0.34, 0.34, 0.07, { cast: false });
    addRing(b, mats.bronze, x, 0.7, -23.05, 0.48, 0.045);
    footprint(b, x, -23.05, 0.98, 0.98);
  }
  addPrism(b, mats.wood, -29.25, 0.05, -21.15, 0.78, 0.62, 0.66);
  footprint(b, -29.25, -21.15, 0.78, 0.66);
}

function hangCloth(b, mats) {
  for (const z of [-17.2, -18.5, -19.8]) {
    addPrism(b, mats.indigo, -20.55, 1.85, z, 0.06, 1.7, 0.62, { cast: true });
    addPrism(b, mats.timber, -20.55, 3.55, z, 0.1, 0.08, 0.7);
  }
}

function ledgerInterior(b, mats, box) {
  const inn = inner(box);
  const segments = [
    [-13.9, -12.2],
    [-11.9, -10.4],
    [-10.0, -8.45],
  ];
  for (const [a, c] of segments) {
    const x = (Math.max(a, inn.x0 + 0.15) + Math.min(c, inn.x1 - 0.15)) / 2;
    const w = Math.min(c, inn.x1 - 0.15) - Math.max(a, inn.x0 + 0.15);
    if (w < 0.4) continue;
    addPrism(b, mats.limeDeep, x, 0.05, -22.85, w, 1.02, 0.7);
    footprint(b, x, -22.85, w, 0.7);
    addPrism(b, mats.bronze, x, 1.07, -22.55, w * 0.92, 0.06, 0.46);
  }
  for (let i = 0; i < 7; i += 1) {
    const x = inn.x0 + 0.55 + i * 0.95;
    if (x > inn.x1 - 0.4) break;
    addPrism(b, mats.wood, x, 1.2, inn.z0 + 0.16, 0.7, 0.42, 0.28);
    addPrism(b, mats.wood, x, 1.72, inn.z0 + 0.16, 0.7, 0.36, 0.28);
    addPrism(b, mats.wood, x, 2.18, inn.z0 + 0.16, 0.7, 0.3, 0.28);
  }
  addPrism(b, mats.bronze, inn.x0 + 0.08, 1.15, -19.4, 0.08, 2.3, 0.55);
  addPrism(b, mats.bronze, inn.x1 - 0.08, 1.15, -19.4, 0.08, 2.3, 0.55);
}

function copperStalls(b, mats, box) {
  const inn = inner(box);
  const railY = 2.05;
  addPrism(b, mats.copperDark, inn.x1 - 0.1, railY, (inn.z0 + inn.z1) / 2, 0.08, 0.08, inn.z1 - inn.z0 - 1.4);
  for (const z of [-22.1, -19.3, -16.5]) {
    addCylinder(b, mats.copper, inn.x1 - 0.22, railY - 0.42, z, 0.2, 0.2, 0.14, { cast: false });
    addPrism(b, mats.bronze, inn.x1 - 0.16, railY, z, 0.12, 0.05, 0.12, { cast: false });
  }
  addPrism(b, mats.copperDark, inn.x0 + 0.08, 1.7, (inn.z0 + inn.z1) / 2, 0.06, 1.35, inn.z1 - inn.z0 - 1.8);
}

function slatInterior(b, mats, box) {
  const inn = inner(box);
  addPrism(b, mats.honey, inn.x0 + 0.52, 0.05, 15.7, 1.02, 0.92, 3.1);
  footprint(b, inn.x0 + 0.52, 15.7, 1.02, 3.1);
  addPrism(b, mats.wood, inn.x0 + 0.52, 0.97, 15.7, 1.12, 0.08, 3.2);
  stackBoards(b, mats.honeyDark, inn.x0 + 0.5, 19.1, 1.0, 2.3);
  stackBoards(b, mats.honey, inn.x1 - 0.5, 16.6, 1.0, 3.4);
  addPrism(b, mats.char, inn.x1 - 0.16, 0.9, 14.6, 0.1, 1.5, 0.1);
  addPrism(b, mats.char, inn.x1 - 0.16, 0.9, 19.0, 0.1, 1.5, 0.1);
  addPrism(b, mats.char, inn.x1 - 0.16, 1.55, 16.8, 0.08, 0.08, 4.6);
}

function stackBoards(b, mat, x, z, depth, length) {
  for (let i = 0; i < 4; i += 1) {
    const sway = i % 2 === 0 ? -0.04 : 0.05;
    addPrism(b, mat, x + sway, 0.05 + i * 0.16, z, depth - 0.08, 0.14, length - 0.12);
  }
  footprint(b, x, z, depth, length);
}

function addMural(b, mat, x, z) {
  addPrism(b, mat, x, 1.45, z, 2.7, 2.7, 0.04, { cast: false });
}

function hangLamp(b, mats, x, y, z) {
  addPrism(b, mats.bronze, x, y + 0.18, z, 0.025, 0.55, 0.025, { cast: false });
  addSphere(b, mats.lamp, x, y, z, 0.16);
  addPrism(b, mats.bronze, x, y + 0.02, z, 0.22, 0.05, 0.22, { cast: false });
}

function addGlazeBand(b, mat, box, door) {
  const y = 1.18;
  const h = 0.28;
  bandX(b, mat, box.z0 - 0.02, box.x0 + 0.2, box.x1 - 0.2, y, h, 0.06);
  bandX(b, mat, box.z1 + 0.02, box.x0 + 0.2, door.a - 0.08, y, h, 0.06);
  bandX(b, mat, box.z1 + 0.02, door.c + 0.08, box.x1 - 0.2, y, h, 0.06);
  bandZ(b, mat, box.x0 - 0.02, box.z0 + 0.2, box.z1 - 0.2, y, h, 0.06);
  bandZ(b, mat, box.x1 + 0.02, box.z0 + 0.2, box.z1 - 0.2, y, h, 0.06);
}

function addFlatRoof(b, mat, edgeMat, box) {
  const over = 0.48;
  const y = box.h - 0.02;
  const hole0 = -20.25;
  const hole1 = -18.45;
  addPrism(b, mat, (box.x0 + box.x1) / 2, y, (box.z0 - over + hole0) / 2, box.x1 - box.x0 + over * 2, 0.14, hole0 - (box.z0 - over));
  addPrism(b, mat, (box.x0 + box.x1) / 2, y, (hole1 + box.z1 + over) / 2, box.x1 - box.x0 + over * 2, 0.14, box.z1 + over - hole1);
  addPrism(b, edgeMat, (box.x0 + box.x1) / 2, y + 0.14, box.z0 - over + 0.06, box.x1 - box.x0 + over * 2, 0.08, 0.12);
  addPrism(b, edgeMat, (box.x0 + box.x1) / 2, y + 0.14, box.z1 + over - 0.06, box.x1 - box.x0 + over * 2, 0.08, 0.12);
}

function addRingSlab(b, mat, x0, x1, z0, z1, y, hole) {
  const h = 0.14;
  if (hole.z0 - z0 > 0.05) {
    addPrism(b, mat, (x0 + x1) / 2, y, (z0 + hole.z0) / 2, x1 - x0, h, hole.z0 - z0);
  }
  if (z1 - hole.z1 > 0.05) {
    addPrism(b, mat, (x0 + x1) / 2, y, (hole.z1 + z1) / 2, x1 - x0, h, z1 - hole.z1);
  }
  const midZ0 = Math.max(z0, hole.z0);
  const midZ1 = Math.min(z1, hole.z1);
  if (hole.x0 - x0 > 0.05 && midZ1 - midZ0 > 0.05) {
    addPrism(b, mat, (x0 + hole.x0) / 2, y, (midZ0 + midZ1) / 2, hole.x0 - x0, h, midZ1 - midZ0);
  }
  if (x1 - hole.x1 > 0.05 && midZ1 - midZ0 > 0.05) {
    addPrism(b, mat, (hole.x1 + x1) / 2, y, (midZ0 + midZ1) / 2, x1 - hole.x1, h, midZ1 - midZ0);
  }
}

function addParapetRing(b, mat, cap, box, y, h) {
  const t = 0.2;
  addPrism(b, mat, (box.x0 + box.x1) / 2, y, box.z0 + t / 2, box.x1 - box.x0, h, t);
  addPrism(b, mat, (box.x0 + box.x1) / 2, y, box.z1 - t / 2, box.x1 - box.x0, h, t);
  addPrism(b, mat, box.x0 + t / 2, y, (box.z0 + box.z1) / 2, t, h, box.z1 - box.z0 - t * 2);
  addPrism(b, mat, box.x1 - t / 2, y, (box.z0 + box.z1) / 2, t, h, box.z1 - box.z0 - t * 2);
  const capH = 0.07;
  addPrism(b, cap, (box.x0 + box.x1) / 2, y + h, box.z0 + t / 2, box.x1 - box.x0 + 0.08, capH, t + 0.08);
  addPrism(b, cap, (box.x0 + box.x1) / 2, y + h, box.z1 - t / 2, box.x1 - box.x0 + 0.08, capH, t + 0.08);
  addPrism(b, cap, box.x0 + t / 2, y + h, (box.z0 + box.z1) / 2, t + 0.08, capH, box.z1 - box.z0);
  addPrism(b, cap, box.x1 - t / 2, y + h, (box.z0 + box.z1) / 2, t + 0.08, capH, box.z1 - box.z0);
}

function addClerestory(b, mats, box) {
  const y = box.h + 0.12;
  const h = 1.05;
  const x0 = box.x0 + 1.05;
  const x1 = box.x1 - 1.05;
  const z0 = -20.25;
  const z1 = -18.45;
  addPrism(b, mats.glass, (x0 + x1) / 2, y, z0, x1 - x0, h, 0.06, { cast: false });
  addPrism(b, mats.glass, (x0 + x1) / 2, y, z1, x1 - x0, h, 0.06, { cast: false });
  addPrism(b, mats.glass, x0, y, (z0 + z1) / 2, 0.06, h, z1 - z0, { cast: false });
  addPrism(b, mats.glass, x1, y, (z0 + z1) / 2, 0.06, h, z1 - z0, { cast: false });
  addPrism(b, mats.glaze, (x0 + x1) / 2, y + h, (z0 + z1) / 2, x1 - x0 + 0.2, 0.1, z1 - z0 + 0.2);
  addPrism(b, mats.bronze, x0, y, z0, 0.1, h + 0.1, 0.1);
  addPrism(b, mats.bronze, x1, y, z0, 0.1, h + 0.1, 0.1);
  addPrism(b, mats.bronze, x0, y, z1, 0.1, h + 0.1, 0.1);
  addPrism(b, mats.bronze, x1, y, z1, 0.1, h + 0.1, 0.1);
}

function addMonitor(b, mats, box) {
  const y = box.h + 0.1;
  const h = 1.2;
  const x0 = -27.25;
  const x1 = -24.85;
  const z0 = box.z0 + 1.7;
  const z1 = box.z1 - 1.7;
  addPrism(b, mats.glass, x0, y, (z0 + z1) / 2, 0.06, h, z1 - z0, { cast: false });
  addPrism(b, mats.glass, x1, y, (z0 + z1) / 2, 0.06, h, z1 - z0, { cast: false });
  addPrism(b, mats.glass, (x0 + x1) / 2, y, z0, x1 - x0, h, 0.06, { cast: false });
  addPrism(b, mats.glass, (x0 + x1) / 2, y, z1, x1 - x0, h, 0.06, { cast: false });
  addPrism(b, mats.clayDeep, (x0 + x1) / 2, y + h, (z0 + z1) / 2, x1 - x0 + 0.28, 0.12, z1 - z0 + 0.28);
  addPrism(b, mats.char, x0, y, z0, 0.12, h, 0.12);
  addPrism(b, mats.char, x1, y, z1, 0.12, h, 0.12);
  addPrism(b, mats.char, x0, y, z1, 0.12, h, 0.12);
  addPrism(b, mats.char, x1, y, z0, 0.12, h, 0.12);
}

function addSlatSkin(b, mat, box, south, north) {
  const y0 = 0.62;
  const h = box.h - 0.78;
  addSlatRun(b, mat, "x", box.z0 - PLINTH_OUT - 0.07, box.x0 + 0.15, box.x1 - 0.15, y0, h, [[south.a - 0.05, south.c + 0.05]]);
  addSlatRun(b, mat, "x", box.z1 + PLINTH_OUT + 0.07, box.x0 + 0.15, box.x1 - 0.15, y0, h, [[north.a - 0.05, north.c + 0.05]]);
  const sideGaps = slatWindows().w.map((w) => [w.a - 0.08, w.c + 0.08]);
  addSlatRun(b, mat, "z", box.x0 - PLINTH_OUT - 0.07, box.z0 + 0.15, box.z1 - 0.15, y0, h, sideGaps);
  addSlatRun(b, mat, "z", box.x1 + PLINTH_OUT + 0.07, box.z0 + 0.15, box.z1 - 0.15, y0, h, sideGaps);
  bandX(b, mat, box.z0 - PLINTH_OUT - 0.1, box.x0, south.a - 0.05, 1.22, 0.1, 0.1);
  bandX(b, mat, box.z0 - PLINTH_OUT - 0.1, south.c + 0.05, box.x1, 1.22, 0.1, 0.1);
  bandX(b, mat, box.z1 + PLINTH_OUT + 0.1, box.x0, north.a - 0.05, 1.22, 0.1, 0.1);
  bandX(b, mat, box.z1 + PLINTH_OUT + 0.1, north.c + 0.05, box.x1, 1.22, 0.1, 0.1);
  bandX(b, mat, box.z0 - PLINTH_OUT - 0.02, box.x0 - 0.05, box.x1 + 0.05, box.h - 0.22, 0.16, 0.16);
  bandX(b, mat, box.z1 + PLINTH_OUT + 0.02, box.x0 - 0.05, box.x1 + 0.05, box.h - 0.22, 0.16, 0.16);
}

function addSlatRun(b, mat, axis, fixed, u0, u1, y0, h, gaps) {
  const solids = subtractIntervals(u0, u1, gaps);
  for (const [a, c] of solids) {
    for (let u = a + 0.2; u < c - 0.08; u += 0.42) {
      put(b, mat, axis, fixed, u, y0, 0.08, h, 0.1, true);
    }
  }
}

function addFlue(b, mat, cap, x, y, z) {
  addPrism(b, mat, x, y, z, 0.72, 1.7, 0.72);
  addPrism(b, cap, x, y + 1.7, z, 0.92, 0.1, 0.92);
  addPrism(b, mat, x, y + 1.8, z, 0.4, 0.28, 0.4);
}

function layFloor(b, mat, box, northBay, southBay) {
  const x0 = box.x0 + T * 0.45;
  const x1 = box.x1 - T * 0.45;
  const z0 = southBay ? box.z0 + 0.02 : box.z0 + T * 0.55;
  const z1 = northBay ? box.z1 - 0.02 : box.z1 - T * 0.55;
  addPrism(b, mat, (x0 + x1) / 2, 0.012, (z0 + z1) / 2, x1 - x0, 0.042, z1 - z0, { cast: false });
}

function addRunner(b, mat, x0, x1, z0, z1) {
  addPrism(b, mat, (x0 + x1) / 2, 0.054, (z0 + z1) / 2, x1 - x0, 0.012, z1 - z0, { cast: false });
}

function addCeiling(b, mat, inn, y, hole) {
  const t = 0.08;
  if (!hole) {
    addPrism(b, mat, (inn.x0 + inn.x1) / 2, y, (inn.z0 + inn.z1) / 2, inn.x1 - inn.x0, t, inn.z1 - inn.z0, { cast: false });
    return;
  }
  if (hole.z0 != null) {
    addPrism(b, mat, (inn.x0 + inn.x1) / 2, y, (inn.z0 + hole.z0) / 2, inn.x1 - inn.x0, t, hole.z0 - inn.z0, { cast: false });
    addPrism(b, mat, (inn.x0 + inn.x1) / 2, y, (hole.z1 + inn.z1) / 2, inn.x1 - inn.x0, t, inn.z1 - hole.z1, { cast: false });
    return;
  }
  addPrism(b, mat, (inn.x0 + hole.x0) / 2, y, (inn.z0 + inn.z1) / 2, hole.x0 - inn.x0, t, inn.z1 - inn.z0, { cast: false });
  addPrism(b, mat, (hole.x1 + inn.x1) / 2, y, (inn.z0 + inn.z1) / 2, inn.x1 - hole.x1, t, inn.z1 - inn.z0, { cast: false });
}

function addBeams(b, mat, inn, y, axis, stations) {
  for (const u of stations) {
    if (axis === "z") {
      addPrism(b, mat, u, y, (inn.z0 + inn.z1) / 2, 0.16, 0.2, inn.z1 - inn.z0 - 0.4, { cast: true });
    } else {
      addPrism(b, mat, (inn.x0 + inn.x1) / 2, y, u, inn.x1 - inn.x0 - 0.4, 0.2, 0.16, { cast: true });
    }
  }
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

function addWall(b, o) {
  let { fixed, t } = o;
  const outset = o.outset || 0;
  if (outset > 0) {
    const grown = growOutward(o.face, fixed, t, outset);
    fixed = grown.fixed;
    t = grown.t;
  }
  const y0 = o.y0 || 0;
  const doors = o.doors || [];
  const windows = o.windows || [];
  const gaps = doors.map((d) => [d.a, d.c]);
  const solids = subtractIntervals(o.u0, o.u1, gaps);
  for (const [a, c] of solids) {
    const local = windows
      .map((w) => ({
        a: Math.max(a, w.a),
        c: Math.min(c, w.c),
        y0: Math.max(y0, w.y0),
        y1: Math.min(y0 + o.h, w.y1),
      }))
      .filter((w) => w.c - w.a > 0.05 && w.y1 - w.y0 > 0.08);
    if (local.length === 0) {
      put(b, o.mat, o.axis, fixed, (a + c) / 2, y0, c - a, o.h, t, o.cast !== false);
    } else {
      fillWindowWall(b, o, fixed, a, c, y0, local, t);
    }
    if (o.collide !== false) footprintAlong(b, o.axis, fixed, (a + c) / 2, c - a, t);
  }
  for (const door of doors) {
    const head = y0 + (door.openH ?? OPEN);
    const lintel = y0 + o.h - head;
    if (lintel > 0.04 && door.c - door.a > 0.08) {
      put(b, o.mat, o.axis, fixed, (door.a + door.c) / 2, head, door.c - door.a, lintel, t, true);
    }
  }
}

function fillWindowWall(b, o, fixed, a, c, y0, windows, t) {
  const yTop = y0 + o.h;
  const levels = new Set([y0, yTop]);
  for (const w of windows) {
    levels.add(w.y0);
    levels.add(w.y1);
  }
  const ys = [...levels].sort((p, q) => p - q);
  for (let i = 0; i < ys.length - 1; i += 1) {
    const ya = ys[i];
    const yb = ys[i + 1];
    if (yb - ya < 0.025) continue;
    const mid = (ya + yb) / 2;
    const open = windows.filter((w) => mid > w.y0 + 0.001 && mid < w.y1 - 0.001);
    const solids = subtractIntervals(a, c, open.map((w) => [w.a, w.c]));
    for (const [s0, s1] of solids) {
      put(b, o.mat, o.axis, fixed, (s0 + s1) / 2, ya, s1 - s0, yb - ya, t, true);
    }
  }
  if (!o.glass) return;
  for (const w of windows) {
    const gw = w.c - w.a - 0.07;
    const gh = w.y1 - w.y0 - 0.07;
    if (gw > 0.06 && gh > 0.06) {
      put(b, o.glass, o.axis, fixed, (w.a + w.c) / 2, w.y0 + 0.035, gw, gh, 0.04, false);
    }
    if (o.trim) addFrame(b, o.trim, o.axis, fixed, w.a, w.c, w.y0, w.y1, t);
  }
}

function addFrame(b, mat, axis, fixed, a, c, y0, y1, t) {
  const bar = 0.07;
  const depth = Math.min(t + 0.06, t);
  const h = y1 - y0;
  const w = c - a;
  put(b, mat, axis, fixed, a, y0, bar, h, depth, true);
  put(b, mat, axis, fixed, c, y0, bar, h, depth, true);
  put(b, mat, axis, fixed, (a + c) / 2, y1 - bar, w, bar, depth, true);
  put(b, mat, axis, fixed, (a + c) / 2, y0, w, bar, depth, true);
  if (w > 1.4) put(b, mat, axis, fixed, (a + c) / 2, y0, bar * 0.65, h, depth * 0.92, true);
  if (h > 1.55 && w > 0.5) {
    put(b, mat, axis, fixed, (a + c) / 2, y0 + h * 0.4, w * 0.86, bar * 0.6, depth * 0.9, true);
  }
}

function addDoorTrim(b, mat, axis, fixed, a, c, y0, head, t) {
  const jw = 0.16;
  const depth = t + 0.08;
  put(b, mat, axis, fixed, a - jw * 0.55, y0, jw, head - y0, depth, true);
  put(b, mat, axis, fixed, c + jw * 0.55, y0, jw, head - y0, depth, true);
  put(b, mat, axis, fixed, (a + c) / 2, head - 0.04, c - a + jw * 1.5, 0.22, depth, true);
}

function growOutward(face, fixed, t, outset) {
  if (face === "n" || face === "e") return { fixed: fixed + outset / 2, t: t + outset };
  return { fixed: fixed - outset / 2, t: t + outset };
}

function put(b, mat, axis, fixed, u, y0, len, h, thick, cast) {
  if (len < 0.02 || h < 0.02 || thick < 0.02) return;
  if (axis === "x") addPrism(b, mat, u, y0, fixed, len, h, thick, { cast });
  else addPrism(b, mat, fixed, y0, u, thick, h, len, { cast });
}

function footprintAlong(b, axis, fixed, u, len, thick) {
  if (axis === "x") footprint(b, u, fixed, len, thick);
  else footprint(b, fixed, u, thick, len);
}

function subtractIntervals(a0, a1, gaps) {
  const cuts = gaps
    .map(([g0, g1]) => [Math.max(a0, Math.min(g0, g1)), Math.min(a1, Math.max(g0, g1))])
    .filter(([g0, g1]) => g1 - g0 > 0.02)
    .sort((p, q) => p[0] - q[0]);
  const spans = [];
  let cursor = a0;
  for (const [g0, g1] of cuts) {
    if (g0 > cursor + 0.02) spans.push([cursor, g0]);
    cursor = Math.max(cursor, g1);
  }
  if (a1 > cursor + 0.02) spans.push([cursor, a1]);
  return spans;
}

function inner(box) {
  return {
    x0: box.x0 + T + 0.05,
    x1: box.x1 - T - 0.05,
    z0: box.z0 + T + 0.05,
    z1: box.z1 - T - 0.05,
  };
}

function addRidge(b, mat, x, y0, z, sizeX, sizeZ, rise, along) {
  const shape = new THREE.Shape();
  const span = along === "x" ? sizeZ : sizeX;
  const length = along === "x" ? sizeX : sizeZ;
  shape.moveTo(-span / 2, 0);
  shape.lineTo(0, rise);
  shape.lineTo(span / 2, 0);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, { depth: length, bevelEnabled: false, curveSegments: 1 });
  geo.translate(0, 0, -length / 2);
  if (along === "x") geo.rotateY(Math.PI / 2);
  geo.translate(x, BASE_Y + y0, z);
  projectPlanUv(geo, 0.82);
  b.add(mat, geo, true);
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

function warnIfLanesOrRoadsBlocked(boxes) {
  const lanes = [
    { name: "dye-bay", x0: DYE_DOOR.a + 0.2, x1: DYE_DOOR.c - 0.2, z0: -22.2, z1: -13.85 },
    { name: "ledger-bay", x0: LEDGER_DOOR.a + 0.18, x1: LEDGER_DOOR.c - 0.18, z0: -22.3, z1: -13.85 },
    { name: "copper-bay", x0: COPPER_DOOR.a + 0.12, x1: COPPER_DOOR.c - 0.12, z0: -24.8, z1: -13.1 },
    { name: "slat-bay", x0: SLAT_DOOR.a + 0.18, x1: SLAT_DOOR.c - 0.18, z0: 11.45, z1: 22.05 },
    { name: "dye-ledger-gap", x0: DYE.x1 + 0.35, x1: LEDGER.x0 - 0.35, z0: -23.8, z1: -15.0 },
  ];
  for (const lane of lanes) {
    for (let x = lane.x0; x <= lane.x1; x += 0.4) {
      for (let z = lane.z0; z <= lane.z1; z += 0.4) {
        if (pointInBoxes(boxes, x, z)) console.warn("enterable lane blocked", lane.name, x.toFixed(2), z.toFixed(2));
      }
    }
  }
  const roads = roadBoxes();
  const walks = sidewalkBoxes();
  const cluster = clusterBoxes();
  for (const box of boxes) {
    for (const road of roads) {
      if (overlaps(box, inflate(road, 0.08))) console.warn("enterable wall overlaps a road", box);
    }
    for (const walk of walks) {
      if (overlaps(box, walk)) console.warn("enterable wall overlaps a sidewalk", box);
    }
    for (const old of cluster) {
      if (overlaps(box, inflate(old, 0.25))) console.warn("enterable wall overlaps the first cluster", box);
    }
  }
}

function pointInBoxes(boxes, x, z) {
  for (const box of boxes) {
    if (x > box.minX && x < box.maxX && z > box.minZ && z < box.maxZ) return true;
  }
  return false;
}

function overlaps(a, b) {
  return a.minX < b.maxX && a.maxX > b.minX && a.minZ < b.maxZ && a.maxZ > b.minZ;
}

function inflate(box, m) {
  return { minX: box.minX - m, maxX: box.maxX + m, minZ: box.minZ - m, maxZ: box.maxZ + m };
}

function sidewalkBoxes() {
  return [
    { minX: -7.11, maxX: -4.91, minZ: -27.4, maxZ: -5.7 },
    { minX: 4.91, maxX: 7.11, minZ: -27.4, maxZ: -5.7 },
    { minX: -33.4, maxX: -4.6, minZ: -8.21, maxZ: -6.01 },
    { minX: 4.6, maxX: 31.4, minZ: -8.21, maxZ: -6.01 },
    { minX: -33.4, maxX: -4.6, minZ: -27.09, maxZ: -24.89 },
    { minX: 4.6, maxX: 31.4, minZ: -27.09, maxZ: -24.89 },
    { minX: -33.09, maxX: -30.89, minZ: -27.4, maxZ: 24.2 },
    { minX: -33.4, maxX: -4.6, minZ: 22.09, maxZ: 23.89 },
    { minX: 4.91, maxX: 7.11, minZ: 3.5, maxZ: 24.2 },
  ];
}

function roadBoxes() {
  return [
    { minX: -60, maxX: 58, minZ: -5.7, maxZ: 3.5 },
    { minX: -42.6, maxX: 40.6, minZ: -36.6, maxZ: -27.4 },
    { minX: -42.6, maxX: 40.6, minZ: 41.4, maxZ: 50.6 },
    { minX: -4.6, maxX: 4.6, minZ: -55, maxZ: 62 },
    { minX: 31.4, maxX: 40.6, minZ: -36.6, maxZ: 50.6 },
    { minX: -42.6, maxX: -33.4, minZ: -36.6, maxZ: 50.6 },
    { minX: 4.6, maxX: 31.4, minZ: 17.55, maxZ: 22.75 },
    { minX: -33.4, maxX: -4.6, minZ: 24.2, maxZ: 29.4 },
  ];
}

function clusterBoxes() {
  const specs = [
    [14.55, 10.9, 12.05, 11.65],
    [24.33, 6.78, 5.25, 5.25],
    [18.9, 28.35, 21.2, 9.8],
    [24.0, 37.22, 8.1, 7.05],
    [-14.7, 10.75, 11.7, 10.9],
    [-16.85, 19.45, 8.2, 7.5],
    [-16.35, 34.4, 14.6, 7.7],
    [-27.6, 34.4, 6.32, 6.32],
    [20.2, -21.0, 15.2, 8.8],
    [12.4, 4.735, 2.15, 0.68],
    [-12.35, 4.98, 2.05, 0.64],
  ];
  return specs.map(([x, z, w, d]) => ({
    minX: x - w / 2,
    maxX: x + w / 2,
    minZ: z - d / 2,
    maxZ: z + d / 2,
  }));
}

function createBuilder(group, colliders, name) {
  return {
    group,
    colliders,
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
    const merged = geos.length === 1 ? geos[0] : mergeGeometries(geos, false);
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

function footprint(b, x, z, w, d) {
  b.colliders.push({
    minX: x - w / 2,
    maxX: x + w / 2,
    minZ: z - d / 2,
    maxZ: z + d / 2,
  });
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

function addCylinder(b, mat, x, y0, z, radiusTop, radiusBottom, height, opt = {}) {
  const geo = new THREE.CylinderGeometry(radiusTop, radiusBottom, height, opt.segments || 20);
  geo.translate(x, BASE_Y + y0 + height / 2, z);
  b.add(mat, geo, opt.cast !== false);
}

function addRing(b, mat, x, y, z, radius, tube) {
  const geo = new THREE.TorusGeometry(radius, tube, 8, 22);
  geo.rotateX(Math.PI / 2);
  geo.translate(x, BASE_Y + y, z);
  b.add(mat, geo, true);
}

function addSphere(b, mat, x, y, z, radius) {
  const geo = new THREE.SphereGeometry(radius, 14, 10);
  geo.translate(x, BASE_Y + y, z);
  b.add(mat, geo, false);
}

function createBlockMaterials() {
  const ochreMap = paintOchre();
  const limeMap = paintLimestone();
  const sandMap = paintSandstone();
  const clayMap = paintClay();
  const charMap = paintCharcoal();
  const honeyMap = paintBoards([154, 104, 62]);
  const honeyDarkMap = paintBoards([112, 74, 46]);
  const tileMap = paintTerracotta();
  const copperMap = paintCopper();
  const glazeMap = paintGlaze();
  const muralMap = paintMural();

  const ochre = pbr(0xffffff, ochreMap, 0.9, 0.02, 1.35);
  const lime = pbr(0xffffff, limeMap, 0.86, 0.03, 1.15);
  const limeDeep = pbr(0xc8c0b2, limeMap, 0.9, 0.03, 1.15);
  const limeFloor = pbr(0xd5cfc2, limeMap, 0.82, 0.04, 1.4);
  const sand = pbr(0xffffff, sandMap, 0.9, 0.03, 1.05);
  const sandFloor = pbr(0xcbb892, sandMap, 0.88, 0.04, 1.25);
  const sandDark = pbr(0x8a7050, sandMap, 0.9, 0.04, 1.25);
  const clay = pbr(0xffffff, clayMap, 0.88, 0.02, 1.25);
  const clayDeep = pbr(0xc48b7c, clayMap, 0.9, 0.03, 1.25);
  const timber = pbr(0xffffff, charMap, 0.78, 0.05, 0.65);
  const char = pbr(0xffffff, charMap, 0.8, 0.06, 0.55);
  const honey = pbr(0xffffff, honeyMap, 0.8, 0.04, 0.9);
  const honeyDark = pbr(0xffffff, honeyDarkMap, 0.84, 0.04, 0.85);
  const wood = pbr(0xe2c2a4, honeyMap, 0.76, 0.05, 0.7);
  const tile = pbr(0xfff4ec, tileMap, 0.84, 0.06, 0.82);
  const copper = pbr(0xffffff, copperMap, 0.42, 0.62, 0.95);
  const copperDark = pbr(0x6e8f7c, copperMap, 0.48, 0.55, 0.8);
  const copperRoof = pbr(0xd5ebe0, copperMap, 0.38, 0.7, 0.9);
  const glaze = pbr(0xffffff, glazeMap, 0.32, 0.18, 0.48);
  const bronze = pbr(0x8a6844, null, 0.46, 0.62, 1);
  const ceramic = pbr(0xd7c4a4, sandMap, 0.42, 0.08, 0.7);
  const indigo = pbr(0x2c3a72, null, 0.72, 0.04, 1);
  const trim = pbr(0xf3ead8, null, 0.52, 0.08, 1);
  const mural = pbr(0xffffff, muralMap, 0.82, 0.02, 2.7);
  const glass = new THREE.MeshStandardMaterial({
    color: 0xd5e4e1,
    roughness: 0.06,
    metalness: 0.12,
    transparent: true,
    opacity: 0.34,
    emissive: 0x16343a,
    emissiveIntensity: 0.18,
    side: THREE.DoubleSide,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  glass.userData.tile = 1;
  const lamp = new THREE.MeshStandardMaterial({
    color: 0xffd2a1,
    emissive: 0xff9a3a,
    emissiveIntensity: 1.85,
    roughness: 0.35,
    metalness: 0.05,
    side: THREE.DoubleSide,
  });
  lamp.userData.tile = 1;
  return {
    ochre,
    lime,
    limeDeep,
    limeFloor,
    sand,
    sandFloor,
    sandDark,
    clay,
    clayDeep,
    timber,
    char,
    honey,
    honeyDark,
    wood,
    tile,
    copper,
    copperDark,
    copperRoof,
    glaze,
    bronze,
    ceramic,
    indigo,
    trim,
    mural,
    glass,
    lamp,
  };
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

function paintOchre() {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  const image = ctx.createImageData(size, size);
  const data = image.data;
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const n =
        Math.sin((x * Math.PI * 2) / size) * Math.sin((y * Math.PI * 3) / size) * 7 +
        Math.sin((x * Math.PI * 8) / size + y * 0.05) * 3;
      const i = (y * size + x) * 4;
      data[i] = 198 + n;
      data[i + 1] = 132 + n * 0.55;
      data[i + 2] = 68 + n * 0.25;
      data[i + 3] = 255;
    }
  }
  ctx.putImageData(image, 0, 0);
  ctx.strokeStyle = "rgba(120, 64, 28, 0.18)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(40, 180, 70, 0.2, 1.4);
  ctx.arc(190, 60, 50, 2, 4);
  ctx.stroke();
  return canvasTexture(canvas);
}

function paintLimestone() {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#c4bbb0";
  ctx.fillRect(0, 0, size, size);
  const course = 22;
  for (let row = 0; row < 14; row += 1) {
    const y = row * course;
    const shift = row % 2 === 0 ? 0 : 28;
    for (let x = -30; x < size; x += 58) {
      const n = Math.abs((row * 5 + x) % 9);
      ctx.fillStyle = `rgb(${206 + n},${200 + n * 0.4},${186 + n * 0.2})`;
      ctx.fillRect(x + shift, y + 2, 54, course - 4);
      ctx.fillStyle = "rgba(255,250,242,0.18)";
      ctx.fillRect(x + shift, y + 2, 54, 1);
    }
  }
  return canvasTexture(canvas);
}

function paintSandstone() {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#b08960";
  ctx.fillRect(0, 0, size, size);
  for (let row = 0; row < 10; row += 1) {
    const y = row * 26;
    const shift = row % 2 === 0 ? 0 : 22;
    for (let x = -24; x < size; x += 48) {
      const n = Math.abs((row * 3 + x) % 7);
      ctx.fillStyle = `rgb(${188 + n * 2},${150 + n},${104 + n})`;
      ctx.fillRect(x + shift, y + 2, 44, 22);
    }
  }
  return canvasTexture(canvas);
}

function paintClay() {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  const image = ctx.createImageData(size, size);
  const data = image.data;
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const n = Math.sin((x * Math.PI * 4) / size) * Math.sin((y * Math.PI * 5) / size) * 8;
      const i = (y * size + x) * 4;
      data[i] = 176 + n;
      data[i + 1] = 116 + n * 0.45;
      data[i + 2] = 104 + n * 0.3;
      data[i + 3] = 255;
    }
  }
  ctx.putImageData(image, 0, 0);
  return canvasTexture(canvas);
}

function paintCharcoal() {
  const size = 128;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#241c18";
  ctx.fillRect(0, 0, size, size);
  for (let x = 0; x < size; x += 1) {
    const n = Math.abs(Math.sin(x * 0.37) * 18);
    ctx.fillStyle = `rgba(${40 + n},${32 + n * 0.6},${26},0.85)`;
    ctx.fillRect(x, 0, 1, size);
  }
  ctx.fillStyle = "rgba(0,0,0,0.35)";
  for (let x = 8; x < size; x += 14) ctx.fillRect(x, 0, 2, size);
  return canvasTexture(canvas);
}

function paintBoards(base) {
  const size = 128;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = `rgb(${base[0]},${base[1]},${base[2]})`;
  ctx.fillRect(0, 0, size, size);
  for (let y = 0; y < size; y += 16) {
    const n = (y / 16) % 3;
    const shift = n === 0 ? 8 : n === 1 ? -6 : 3;
    ctx.fillStyle = `rgb(${base[0] + shift},${base[1] + shift * 0.6},${base[2] + shift * 0.3})`;
    ctx.fillRect(0, y, size, 15);
    ctx.fillStyle = "rgba(40,22,12,0.28)";
    ctx.fillRect(0, y + 14, size, 2);
  }
  return canvasTexture(canvas);
}

function paintTerracotta() {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#7a3b2c";
  ctx.fillRect(0, 0, size, size);
  const rowH = 28;
  for (let y = 0; y < size; y += rowH) {
    const shift = (y / rowH) % 2 === 0 ? 0 : 16;
    ctx.fillStyle = "rgba(48,18,12,0.45)";
    ctx.fillRect(0, y, size, 3);
    for (let x = -20; x < size; x += 32) {
      const n = Math.abs((x + y) % 5);
      ctx.fillStyle = `rgb(${154 + n * 6},${68 + n * 2},${46})`;
      ctx.beginPath();
      ctx.moveTo(x + shift + 2, y + 6);
      ctx.lineTo(x + shift + 30, y + 6);
      ctx.quadraticCurveTo(x + shift + 24, y + 24, x + shift + 16, y + 26);
      ctx.quadraticCurveTo(x + shift + 6, y + 24, x + shift + 2, y + 6);
      ctx.fill();
      ctx.fillStyle = "rgba(255,220,190,0.16)";
      ctx.fillRect(x + shift + 6, y + 8, 8, 2);
    }
  }
  return canvasTexture(canvas);
}

function paintCopper() {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#3e5c50";
  ctx.fillRect(0, 0, size, size);
  for (let x = 0; x < size; x += 48) {
    const alt = (x / 48) % 2 === 0 ? 0 : 14;
    ctx.fillStyle = `rgb(${78 + alt},${124 + alt * 0.4},${98 + alt * 0.3})`;
    ctx.fillRect(x, 0, 45, size);
    ctx.fillStyle = "rgba(220, 236, 214, 0.2)";
    ctx.fillRect(x, 0, 2, size);
    ctx.fillStyle = "rgba(16, 28, 22, 0.45)";
    ctx.fillRect(x + 44, 0, 4, size);
  }
  ctx.strokeStyle = "rgba(18, 36, 28, 0.28)";
  ctx.lineWidth = 2;
  for (let i = 0; i < 7; i += 1) {
    ctx.beginPath();
    ctx.moveTo(20 + i * 36, 0);
    ctx.bezierCurveTo(10 + i * 30, 80, 40 + i * 28, 140, 16 + i * 34, 256);
    ctx.stroke();
  }
  return canvasTexture(canvas);
}

function paintGlaze() {
  const size = 128;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#1b2c28";
  ctx.fillRect(0, 0, size, size);
  for (let row = 0; row < 8; row += 1) {
    const y = row * 16;
    const shift = row % 2 === 0 ? 0 : 12;
    for (let x = -14; x < size; x += 26) {
      const n = Math.abs((row + x) % 4);
      ctx.fillStyle = `rgb(${28 + n * 6},${92 + n * 4},${78 + n * 3})`;
      ctx.fillRect(x + shift, y + 2, 23, 12);
      ctx.fillStyle = "rgba(210,255,230,0.18)";
      ctx.fillRect(x + shift, y + 2, 23, 2);
    }
  }
  return canvasTexture(canvas);
}

function paintMural() {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#c4844a";
  ctx.fillRect(0, 0, size, size);
  ctx.fillStyle = "#243468";
  ctx.beginPath();
  ctx.arc(128, 128, 78, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#f0d2a8";
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.arc(128, 128, 58, 0.4, Math.PI * 1.7);
  ctx.stroke();
  ctx.fillStyle = "#8d3a2e";
  ctx.fillRect(156, 46, 62, 62);
  ctx.fillStyle = "#1c1612";
  ctx.fillRect(36, 150, 110, 14);
  ctx.fillStyle = "#d7b07a";
  ctx.beginPath();
  ctx.arc(78, 78, 16, 0, Math.PI * 2);
  ctx.fill();
  return canvasTexture(canvas);
}
