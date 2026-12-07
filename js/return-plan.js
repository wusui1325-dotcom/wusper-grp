// Ground plan for the return-route halls. Pure numbers so the meshes in
// return-yards.js, the stone aprons, and this audit share one footprint.
//
// Siting, measured off js/roads.js, js/landmark.js, and js/approach-plan.js:
// - East-lighthouse return: north street ends at the east junction (x 31.4..40.6,
//   z 41.4..50.6). 扇廊 sits north of that junction, east of the reed gallery,
//   and opens south onto the junction. The gold marker, both beacon plazas,
//   the east-court forecourt, and MARKER_EAST (19.2, 57) stay clear.
// - Southbound east avenue: sidewalk outer edge is x = 43.11. 折棚 sits east
//   of that and opens west onto the avenue, between the alley and the north street.
// - Spawn cross street: 舟棚 opens south onto the east arm, 鱗軒 opens north
//   onto the west arm. Both sit outside the sidewalks. The drive-in plaza
//   around MARKER_HOME (0, 0), including its corner lanterns, is left empty.
//   The south-west dye hall and south-east copper lane stay clear so the
//   later pickup and drop stops can still be driven into.
// Door gaps are omitted from the plinth runs. A lintel, eave, or roof must not
// grow a footprint: collision is flat, and anything in the gap would seal it.
// Short jamb posts are added by js/street-details.js from returnMouths().

const T = 0.62;
const PLINTH_OUT = 0.05;
const OPEN = 3.92;

export const RETURN = {
  open: OPEN,
  t: T,
  plinthH: 0.46,
  plinthOut: PLINTH_OUT,
  fan: { x0: 31.2, x1: 42.0, z0: 53.88, z1: 63.9, h: 5.12 },
  fanDoor: { a: 34.4, c: 38.32 },
  fold: { x0: 43.92, x1: 54.2, z0: 26.45, z1: 38.32, h: 4.78 },
  foldDoor: { a: 33.55, c: 37.47 },
  hull: { x0: 43.92, x1: 56.85, z0: 6.78, z1: 16.85, h: 4.7 },
  hullDoor: { a: 51.35, c: 55.27 },
  scale: { x0: -58.15, x1: -45.9, z0: -18.55, z1: -8.98, h: 4.58 },
  scaleDoor: { a: -57.25, c: -53.33 },
};

const FAN = RETURN.fan;
const FOLD = RETURN.fold;
const HULL = RETURN.hull;
const SCALE = RETURN.scale;

export function returnContent() {
  const colliders = [];
  const walls = [];

  addShell(colliders, walls, "fan", FAN, { s: [[RETURN.fanDoor.a, RETURN.fanDoor.c]] }, fanWindows());
  addShell(colliders, walls, "fold", FOLD, { w: [[RETURN.foldDoor.a, RETURN.foldDoor.c]] }, foldWindows());
  addShell(colliders, walls, "hull", HULL, { s: [[RETURN.hullDoor.a, RETURN.hullDoor.c]] }, hullWindows());
  addShell(colliders, walls, "scale", SCALE, { n: [[RETURN.scaleDoor.a, RETURN.scaleDoor.c]] }, scaleWindows());

  boxProp(colliders, "fanCounter", 32.55, 58.6, 1.05, 0.92, 3.5);
  boxProp(colliders, "fanCounter", 40.55, 58.4, 1.05, 0.92, 3.4);
  boxProp(colliders, "fanChest", 32.45, 62.55, 0.85, 0.7, 0.7);

  boxProp(colliders, "foldRack", 48.4, 28.15, 5.2, 1.15, 0.85);
  boxProp(colliders, "foldRack", 52.45, 32.4, 1.15, 1.35, 2.4);

  boxProp(colliders, "hullCradle", 46.9, 11.6, 2.3, 0.85, 4.6);
  boxProp(colliders, "hullChest", 46.4, 15.55, 1.15, 0.7, 0.85);

  boxProp(colliders, "scaleCrate", -49.4, -13.7, 2.5, 0.95, 3.6);
  boxProp(colliders, "scaleCrate", -48.2, -16.85, 1.2, 0.75, 1.05);

  return { colliders, walls };
}

export function returnMouths() {
  const o = PLINTH_OUT;
  return [
    {
      id: "fan-s",
      a: RETURN.fanDoor.a,
      c: RETURN.fanDoor.c,
      door: FAN.z0 - o,
      street: 50.72,
    },
    {
      id: "fold-w",
      axis: "x",
      a: RETURN.foldDoor.a,
      c: RETURN.foldDoor.c,
      door: FOLD.x0 - o,
      street: 43.16,
      reach: 40.55,
    },
    {
      id: "hull-s",
      a: RETURN.hullDoor.a,
      c: RETURN.hullDoor.c,
      door: HULL.z0 - o,
      street: 6.06,
      reach: 3.48,
    },
    {
      id: "scale-n",
      a: RETURN.scaleDoor.a,
      c: RETURN.scaleDoor.c,
      door: SCALE.z1 + o,
      street: -8.26,
      reach: -5.68,
    },
  ];
}

export function auditReturn(prior = []) {
  const { colliders } = returnContent();
  const posts = mouthPosts();
  const problems = [];
  const solids = colliders.concat(posts);

  for (const box of solids) {
    for (const keep of keepouts()) {
      if (overlaps(box, keep)) problems.push(`return overlaps ${keep.name} (${box.tag || "wall"})`);
    }
    if (circleHits(box, 0, 0, 16)) problems.push(`return nears the spawn plaza (${box.tag || "wall"})`);
    if (circleHits(box, 19.2, 57, 7)) problems.push(`return nears the east marker (${box.tag || "wall"})`);
    if (circleHits(box, 0, 57, 6.2)) problems.push(`return nears the gold marker (${box.tag || "wall"})`);
    if (circleHits(box, 12.4, 57, 4)) problems.push(`return overlaps the east plaza (${box.tag || "wall"})`);
    if (circleHits(box, -12.4, 57, 4)) problems.push(`return overlaps the west plaza (${box.tag || "wall"})`);
  }

  for (const pose of bayPoses()) {
    if (carHits(solids, pose) || carHits(prior, pose)) {
      problems.push(`return bay blocked ${pose.name} @ ${pose.x.toFixed(2)},${pose.z.toFixed(2)}`);
    }
  }

  for (const pose of wallPoses()) {
    if (!carHits(colliders, pose)) problems.push(`return wall missing ${pose.name}`);
  }

  for (const box of colliders) {
    for (const old of prior) {
      if (overlaps(box, old)) problems.push(`return overlaps an existing collider (${box.tag || "wall"})`);
    }
  }

  return problems;
}

function addShell(colliders, walls, name, box, doors, windows) {
  const faces = [
    ["s", "x", box.z0 + T / 2, box.x0, box.x1, doors.s || [], windows.s || []],
    ["n", "x", box.z1 - T / 2, box.x0, box.x1, doors.n || [], windows.n || []],
    ["w", "z", box.x0 + T / 2, box.z0, box.z1, doors.w || [], windows.w || []],
    ["e", "z", box.x1 - T / 2, box.z0, box.z1, doors.e || [], windows.e || []],
  ];
  for (const [face, axis, fixed, u0, u1, gaps, wins] of faces) {
    const grown = growOutward(face, fixed, T, PLINTH_OUT);
    for (const [a, c] of solidRuns(u0, u1, gaps)) {
      colliders.push({
        ...spanBox(axis, grown.fixed, grown.t, a, c),
        y0: 0,
        h: RETURN.plinthH,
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
      h: box.h,
    });
  }
}

function fanWindows() {
  return {
    s: rects([32.15, 40.05], 0.42, 1.7, 3.35),
    n: rects([33.1, 36.4, 39.6], 0.42, 1.75, 3.4),
    w: rects([56.2, 59.4, 62.2], 0.38, 1.7, 3.45),
    e: rects([56.4, 59.6, 62.0], 0.38, 1.7, 3.45),
  };
}

function foldWindows() {
  return {
    w: rects([27.55, 29.35, 31.15], 0.72, 2.25, 3.35),
    e: rects([28.4, 31.6, 35.2], 0.7, 2.15, 3.25),
    s: rects([46.2, 49.4, 52.2], 0.55, 1.85, 3.15),
    n: rects([46.4, 50.2], 0.55, 1.9, 3.2),
  };
}

function hullWindows() {
  return {
    s: rects([45.4, 47.6, 49.5], 0.48, 1.65, 3.2),
    n: rects([45.6, 48.2, 50.4, 53.2], 0.42, 2.55, 3.55),
    w: rects([8.6, 11.2, 14.2], 0.36, 1.7, 3.25),
    e: rects([8.8, 12.4, 15.0], 0.36, 1.7, 3.25),
  };
}

function scaleWindows() {
  return {
    n: rects([-51.6, -49.3, -47.4], 0.7, 1.55, 3.15),
    s: rects([-55.4, -51.8, -48.6], 0.62, 1.6, 3.05),
    w: rects([-16.2, -13.6, -11.1], 0.4, 1.65, 3.2),
    e: rects([-16.0, -13.2, -10.6], 0.4, 1.65, 3.2),
  };
}

function rects(centers, w, y0, y1) {
  return centers.map((u) => ({ a: u - w / 2, c: u + w / 2, y0, y1 }));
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

function mouthPosts() {
  const posts = [];
  for (const door of returnMouths()) {
    const across = door.axis === "x";
    const outward = door.street < door.door ? -1 : 1;
    const n = door.door + outward * 0.38;
    for (const u of [door.a - 0.32, door.c + 0.32]) {
      const x = across ? n : u;
      const z = across ? u : n;
      posts.push({
        minX: x - 0.18,
        maxX: x + 0.18,
        minZ: z - 0.18,
        maxZ: z + 0.18,
        tag: `${door.id}-post`,
      });
    }
  }
  return posts;
}

function bayPoses() {
  const poses = [];
  const fanX = [35.6, 36.36, 37.1];
  const fanZ = [52.3, 55.0, 57.6, 60.0];
  for (const x of fanX) for (const z of fanZ) poses.push({ name: "fan-bay", x, z, along: "z" });

  const foldZ = [34.7, 35.51, 36.3];
  const foldX = [45.2, 47.4, 49.2];
  for (const z of foldZ) for (const x of foldX) poses.push({ name: "fold-bay", x, z, along: "x" });

  const hullX = [52.5, 53.31, 54.15];
  const hullZ = [8.6, 11.2, 13.5];
  for (const x of hullX) for (const z of hullZ) poses.push({ name: "hull-bay", x, z, along: "z" });

  const scaleX = [-56.15, -55.29, -54.7];
  const scaleZ = [-11.2, -13.6, -15.4];
  for (const x of scaleX) for (const z of scaleZ) poses.push({ name: "scale-bay", x, z, along: "z" });
  return poses;
}

function wallPoses() {
  return [
    { name: "fan-south-pier", x: 32.7, z: 54.15, along: "z" },
    { name: "fan-back-wall", x: 36.3, z: 63.55, along: "z" },
    { name: "fold-west-pier", x: 44.25, z: 29.2, along: "x" },
    { name: "fold-back-wall", x: 53.85, z: 35.4, along: "x" },
    { name: "hull-south-pier", x: 47.2, z: 7.05, along: "z" },
    { name: "hull-back-wall", x: 53.2, z: 16.5, along: "z" },
    { name: "scale-north-pier", x: -50.2, z: -9.25, along: "z" },
    { name: "scale-back-wall", x: -55.2, z: -18.2, along: "z" },
  ];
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
    { name: "spawn-plaza", minX: -14, maxX: 14, minZ: -12, maxZ: 12 },
    { name: "spawn-lane", minX: -2.6, maxX: 2.6, minZ: -12.5, maxZ: 3.6 },
    { name: "mid-road", minX: -60, maxX: 58, minZ: -5.7, maxZ: 3.5 },
    { name: "north-road", minX: -42.6, maxX: 40.6, minZ: 41.4, maxZ: 50.6 },
    { name: "south-road", minX: -42.6, maxX: 40.6, minZ: -36.6, maxZ: -27.4 },
    { name: "spine-road", minX: -4.6, maxX: 4.6, minZ: -55, maxZ: 62 },
    { name: "east-avenue", minX: 31.4, maxX: 40.6, minZ: -36.6, maxZ: 50.6 },
    { name: "west-avenue", minX: -42.6, maxX: -33.4, minZ: -36.6, maxZ: 50.6 },
    { name: "east-alley", minX: 4.6, maxX: 31.4, minZ: 17.55, maxZ: 22.75 },
    { name: "west-alley", minX: -33.4, maxX: -4.6, minZ: 24.2, maxZ: 29.4 },
    { name: "mid-walk-south", minX: -60, maxX: 58, minZ: -8.21, maxZ: -6.01 },
    { name: "mid-walk-north", minX: -60, maxX: 58, minZ: 3.81, maxZ: 6.01 },
    { name: "north-walk-south", minX: -45.2, maxX: 43.2, minZ: 38.89, maxZ: 41.09 },
    { name: "north-walk-north", minX: -45.2, maxX: 43.2, minZ: 50.91, maxZ: 53.11 },
    { name: "east-walk-west", minX: 28.89, maxX: 31.09, minZ: -36.6, maxZ: 50.6 },
    { name: "east-walk-east", minX: 40.91, maxX: 43.11, minZ: -36.6, maxZ: 50.6 },
    { name: "west-walk-west", minX: -45.11, maxX: -42.91, minZ: -36.6, maxZ: 50.6 },
    { name: "west-walk-east", minX: -33.09, maxX: -30.89, minZ: -36.6, maxZ: 50.6 },
    { name: "spine-walk-west", minX: -7.11, maxX: -4.91, minZ: -36.6, maxZ: 62 },
    { name: "spine-walk-east", minX: 4.91, maxX: 7.11, minZ: -36.6, maxZ: 62 },
    { name: "npc-north", minX: -42, maxX: 40, minZ: 42.2, maxZ: 49.8 },
    { name: "npc-mid", minX: -60, maxX: 58, minZ: -4.2, maxZ: 2.4 },
    { name: "npc-east", minX: 32.4, maxX: 39.8, minZ: -36, maxZ: 50 },
    { name: "reed-gallery", minX: 16.5, maxX: 27.2, minZ: 53.45, maxZ: 61.0 },
    { name: "brine-house", minX: -28.0, maxX: -16.45, minZ: 53.45, maxZ: 64.5 },
    { name: "lantern-court", minX: 16.5, maxX: 26.5, minZ: 62.15, maxZ: 68.55 },
    { name: "beacon-east", minX: 11.4, maxX: 13.4, minZ: 56.0, maxZ: 58.0 },
    { name: "beacon-west", minX: -13.4, maxX: -11.4, minZ: 56.0, maxZ: 58.0 },
    { name: "east-court", minX: 16.7, maxX: 23.85, minZ: 50.5, maxZ: 53.4 },
    { name: "home-post-west", minX: -6.55, maxX: -5.47, minZ: 4.37, maxZ: 5.45 },
    { name: "home-post-east", minX: 5.47, maxX: 6.55, minZ: 4.37, maxZ: 5.45 },
    { name: "dye-hall", minX: -30.7, maxX: -19.4, minZ: -24.7, maxZ: -14.0 },
    { name: "copper-lane", minX: 7.2, maxX: 12.45, minZ: -24.7, maxZ: -13.2 },
  ];
}
