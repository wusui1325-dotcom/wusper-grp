// Ground plan for the north-approach yards. Pure numbers so the meshes in
// approach.js and the collision audit share one footprint. No rendering here.
//
// Siting, measured off js/roads.js and js/landmark.js:
// - North cross-street sidewalk ends at z = 53.11. Yards start at z = 53.58.
// - North-stub sidewalks are x = 4.91..7.11 and -7.11..-4.91, z = 50.6..62.
// - Beacon plazas are radius 3.5 at x = ±12.4, z = 57. Wall faces stay at |x| >= 16.62.
// - The gold marker at (0, 57) and the carriageway |x| <= 4.6 stay empty.
// Door gaps are omitted from the plinth runs. A lintel, eave, or roof must not
// grow a footprint: collision is flat, and anything in the gap would seal it.

const T = 0.64;
const PLINTH_OUT = 0.05;

export const APPROACH = {
  open: 3.92,
  t: T,
  plinthH: 0.48,
  plinthOut: PLINTH_OUT,
  reed: { x0: 16.62, x1: 27.05, z0: 53.58, z1: 60.85, h: 4.72 },
  reedDoor: { a: 18.35, c: 22.15 },
  brine: { x0: -27.85, x1: -16.62, z0: 53.58, z1: 64.35, h: 4.58 },
  brineDoor: { a: 59.35, c: 63.05 },
  lamp: { x0: 16.62, x1: 26.35, z0: 62.32, z1: 68.4, h: 4.9 },
  lampDoor: { a: 63.15, c: 66.75 },
};

const REED = APPROACH.reed;
const BRINE = APPROACH.brine;
const LAMP = APPROACH.lamp;

export function approachContent() {
  const colliders = [];
  const walls = [];

  addShell(colliders, walls, "reed", REED, { s: [[APPROACH.reedDoor.a, APPROACH.reedDoor.c]] }, reedWindows());
  addShell(colliders, walls, "brine", BRINE, { e: [[APPROACH.brineDoor.a, APPROACH.brineDoor.c]] }, brineWindows());
  addShell(colliders, walls, "lamp", LAMP, { w: [[APPROACH.lampDoor.a, APPROACH.lampDoor.c]] }, lampWindows());

  // Posts under the door hoods. They sit outside the opening and off the sidewalk.
  post(colliders, "reedPost", 18.21, 53.45, 0.2, 0.16, 3.94);
  post(colliders, "reedPost", 22.29, 53.45, 0.2, 0.16, 3.94);
  post(colliders, "brinePost", -16.48, 59.23, 0.16, 0.18, 3.94);
  post(colliders, "brinePost", -16.48, 63.17, 0.16, 0.18, 3.94);
  post(colliders, "lampPost", 16.48, 63.03, 0.16, 0.18, 3.94);
  post(colliders, "lampPost", 16.48, 66.87, 0.16, 0.18, 3.94);

  boxProp(colliders, "reedWood", 17.5, 56.9, 0.62, 1.05, 3.5);
  boxProp(colliders, "reedWood", 25.85, 57.1, 0.7, 2.15, 4.0);
  boxProp(colliders, "reedBundle", 17.55, 59.95, 0.7, 0.85, 0.7);
  boxProp(colliders, "reedBundle", 25.7, 59.9, 0.75, 0.7, 0.85);

  cylProp(colliders, "brineVat", -24.6, 55.35, 0.7, 0.92);
  cylProp(colliders, "brineVat", -22.55, 56.85, 0.66, 0.84);
  cylProp(colliders, "brineVat", -24.15, 58.05, 0.62, 0.78);
  boxProp(colliders, "brineWood", -21.4, 54.85, 2.4, 0.72, 0.85);

  boxProp(colliders, "lampStone", 25.05, 64.9, 1.0, 0.4, 2.4);
  boxProp(colliders, "lampWood", 20.4, 67.35, 3.4, 0.55, 0.55);

  return { colliders, walls };
}

export function auditApproach(colliders) {
  const problems = [];
  const lanes = lanePoses();
  for (const pose of lanes) {
    if (carHits(colliders, pose)) {
      problems.push(`approach lane blocked ${pose.name} @ ${pose.x.toFixed(2)},${pose.z.toFixed(2)}`);
    }
  }
  const wallsStopped = [
    { name: "reed-south-wall", x: 17.15, z: 53.85, along: "z" },
    { name: "brine-east-wall", x: -16.9, z: 56.4, along: "x" },
    { name: "lamp-west-wall", x: 16.95, z: 67.45, along: "x" },
  ];
  for (const pose of wallsStopped) {
    if (!carHits(colliders, pose)) problems.push(`approach wall missing ${pose.name}`);
  }
  for (const box of colliders) {
    for (const keep of keepouts()) {
      if (overlaps(box, keep)) problems.push(`approach overlaps ${keep.name} (${box.tag || "wall"})`);
    }
    if (circleHits(box, 0, 57, 6.2)) problems.push(`approach nears the marker (${box.tag || "wall"})`);
    if (circleHits(box, 12.4, 57, 3.62)) problems.push(`approach overlaps the east plaza (${box.tag || "wall"})`);
    if (circleHits(box, -12.4, 57, 3.62)) problems.push(`approach overlaps the west plaza (${box.tag || "wall"})`);
  }
  return problems;
}

function addShell(colliders, walls, name, box, doors, windows) {
  const faces = [
    ["s", "x", box.z0 + T / 2, box.x0, box.x1, doors.s || [], windows.s || [], windows.roundS || null],
    ["n", "x", box.z1 - T / 2, box.x0, box.x1, doors.n || [], windows.n || [], windows.roundN || null],
    ["w", "z", box.x0 + T / 2, box.z0, box.z1, doors.w || [], windows.w || [], windows.roundW || null],
    ["e", "z", box.x1 - T / 2, box.z0, box.z1, doors.e || [], windows.e || [], windows.roundE || null],
  ];
  for (const [face, axis, fixed, u0, u1, gaps, wins, rounds] of faces) {
    const grown = growOutward(face, fixed, T, PLINTH_OUT);
    for (const [a, c] of solidRuns(u0, u1, gaps)) {
      colliders.push({
        ...spanBox(axis, grown.fixed, grown.t, a, c),
        y0: 0,
        h: APPROACH.plinthH,
        mesh: `${name}Plinth`,
        tag: `${name}-plinth-${face}`,
        role: "plinth",
      });
    }
    walls.push({
      building: name,
      face,
      axis,
      fixed,
      t: T,
      u0,
      u1,
      gaps,
      windows: wins,
      rounds,
      h: box.h,
    });
  }
}

function reedWindows() {
  const round = (centers) => centers.map((u) => ({ u, y: 2.55, r: 0.46 }));
  return {
    roundW: round([55.35, 57.45, 59.45]),
    roundE: round([55.55, 57.7, 59.5]),
    s: rects([17.72, 23.55, 25.55], 0.72, 1.85, 2.85),
    n: rects([19.4, 24.35], 0.84, 2.15, 3.35),
  };
}

function brineWindows() {
  return {
    s: rects([-26.15, -23.9, -21.55, -19.15, -18.0], 0.3, 1.55, 3.62),
    n: rects([-26.15, -23.9, -21.55, -19.15, -18.0], 0.3, 1.55, 3.62),
    e: rects([55.15, 57.15], 0.3, 1.7, 3.55),
    w: rects([55.4, 58.2, 61.15], 0.28, 1.7, 3.55),
  };
}

function lampWindows() {
  return {
    s: rects([18.35, 20.55, 22.7, 24.7], 0.62, 1.45, 3.55),
    n: rects([18.5, 20.7, 22.85, 24.55], 0.62, 1.45, 3.55),
    e: rects([64.15, 66.15], 0.7, 1.6, 3.45),
    w: rects([67.35], 0.36, 1.85, 3.35),
  };
}

function rects(centers, w, y0, y1) {
  return centers.map((u) => ({ a: u - w / 2, c: u + w / 2, y0, y1 }));
}

function post(colliders, mesh, x, z, w, d, h) {
  colliders.push({
    minX: x - w / 2,
    maxX: x + w / 2,
    minZ: z - d / 2,
    maxZ: z + d / 2,
    y0: 0,
    h,
    mesh,
    tag: mesh,
    role: "post",
  });
}

function boxProp(colliders, mesh, x, z, w, h, d) {
  colliders.push({
    minX: x - w / 2,
    maxX: x + w / 2,
    minZ: z - d / 2,
    maxZ: z + d / 2,
    y0: 0,
    h,
    mesh,
    tag: mesh,
    role: "prop",
    shape: "box",
  });
}

function cylProp(colliders, mesh, x, z, r, h) {
  colliders.push({
    minX: x - r,
    maxX: x + r,
    minZ: z - r,
    maxZ: z + r,
    y0: 0,
    h,
    mesh,
    tag: mesh,
    role: "prop",
    shape: "cyl",
    x,
    z,
    r,
  });
}

function growOutward(face, fixed, t, outset) {
  if (face === "n" || face === "e") return { fixed: fixed + outset / 2, t: t + outset };
  return { fixed: fixed - outset / 2, t: t + outset };
}

function spanBox(axis, fixed, thick, a, c) {
  if (axis === "x") {
    return { minX: a, maxX: c, minZ: fixed - thick / 2, maxZ: fixed + thick / 2 };
  }
  return { minX: fixed - thick / 2, maxX: fixed + thick / 2, minZ: a, maxZ: c };
}

export function solidRuns(u0, u1, gaps) {
  const cuts = gaps
    .map(([g0, g1]) => [Math.max(u0, Math.min(g0, g1)), Math.min(u1, Math.max(g0, g1))])
    .filter(([g0, g1]) => g1 - g0 > 0.02)
    .sort((p, q) => p[0] - q[0]);
  const spans = [];
  let cursor = u0;
  for (const [g0, g1] of cuts) {
    if (g0 > cursor + 0.02) spans.push([cursor, g0]);
    cursor = Math.max(cursor, g1);
  }
  if (u1 > cursor + 0.02) spans.push([cursor, u1]);
  return spans;
}

function lanePoses() {
  const poses = [];
  const reedX = [19.55, 20.25, 20.95];
  const reedZ = [49.6, 51.4, 52.7, 54.4, 56.1, 57.35];
  for (const x of reedX) {
    for (const z of reedZ) poses.push({ name: "reed-bay", x, z, along: "z" });
  }
  const brineZ = [60.55, 61.2, 61.85];
  const brineX = [-12.5, -15.2, -18.4, -21.6, -23.4];
  for (const z of brineZ) {
    for (const x of brineX) poses.push({ name: "brine-bay", x, z, along: "x" });
  }
  const lampZ = [64.35, 64.95, 65.55];
  const lampX = [12.4, 15.4, 18.6, 20.6, 21.7];
  for (const z of lampZ) {
    for (const x of lampX) poses.push({ name: "lamp-bay", x, z, along: "x" });
  }
  return poses;
}

function carHits(colliders, pose) {
  const long = 2.28;
  const wide = 1.08;
  const hx = pose.along === "x" ? long : wide;
  const hz = pose.along === "x" ? wide : long;
  const car = {
    minX: pose.x - hx,
    maxX: pose.x + hx,
    minZ: pose.z - hz,
    maxZ: pose.z + hz,
  };
  return colliders.some((box) => overlaps(car, box));
}

function overlaps(a, b) {
  return a.minX < b.maxX && a.maxX > b.minX && a.minZ < b.maxZ && a.maxZ > b.minZ;
}

function circleHits(box, x, z, r) {
  const cx = Math.max(box.minX, Math.min(x, box.maxX));
  const cz = Math.max(box.minZ, Math.min(z, box.maxZ));
  return Math.hypot(x - cx, z - cz) < r;
}

function keepouts() {
  return [
    { name: "north-stub-road", minX: -4.6, maxX: 4.6, minZ: 50.6, maxZ: 62 },
    { name: "main-spine", minX: -4.6, maxX: 4.6, minZ: 3.5, maxZ: 50.6 },
    { name: "north-street", minX: -42.6, maxX: 40.6, minZ: 41.4, maxZ: 50.6 },
    { name: "north-walk-west", minX: -33.4, maxX: -4.6, minZ: 50.91, maxZ: 53.11 },
    { name: "north-walk-east", minX: 4.6, maxX: 31.4, minZ: 50.91, maxZ: 53.11 },
    { name: "stub-walk-west", minX: -7.11, maxX: -4.91, minZ: 50.6, maxZ: 62 },
    { name: "stub-walk-east", minX: 4.91, maxX: 7.11, minZ: 50.6, maxZ: 62 },
    { name: "npc-north-lane", minX: -42, maxX: 40, minZ: 47.0, maxZ: 49.5 },
    { name: "npc-south-lane", minX: -42, maxX: 40, minZ: 42.5, maxZ: 45.1 },
    { name: "npc-spine-lane", minX: 0.6, maxX: 3.8, minZ: 3.5, maxZ: 46 },
    { name: "bench-east-approach", minX: 5.76, maxX: 6.26, minZ: 34.7, maxZ: 36.1 },
    { name: "beacon-west", minX: -13.35, maxX: -11.45, minZ: 56.05, maxZ: 57.95 },
    { name: "beacon-east", minX: 11.45, maxX: 13.35, minZ: 56.05, maxZ: 57.95 },
    { name: "workshop", minX: 8.3, maxX: 29.5, minZ: 23.45, maxZ: 33.25 },
    { name: "kiln", minX: 19.95, maxX: 28.05, minZ: 33.695, maxZ: 40.745 },
    { name: "shed", minX: -23.65, maxX: -9.05, minZ: 30.55, maxZ: 38.25 },
    { name: "slat-nave", minX: -30.55, maxX: -21.6, minZ: 11.75, maxZ: 21.75 },
    { name: "dye-hall", minX: -30.55, maxX: -19.55, minZ: -24.5, maxZ: -14.2 },
    { name: "spawn-lane", minX: -2.6, maxX: 2.6, minZ: -12.5, maxZ: 3.6 },
  ];
}
