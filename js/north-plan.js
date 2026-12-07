// Ground plan for two enterable galleries on the north street of the first block.
// Pure numbers so the meshes, the stone aprons, and this audit share one footprint.
//
// The west flank of this block is already full: dye hall, ledger hall, and slat
// nave sit on the sidewalk, and their driveways have to stay open. The empty
// stretch is the north-street frontage inside the block, west of the kiln and
// north of the workshop.
// Measured off js/roads.js and js/buildings.js:
// - East spine sidewalk ends at x = 7.11. 硯軒 starts at x = 7.42.
// - Kiln west face is x = 19.95. 漆廊 ends at x = 19.58.
// - Workshop north wall is z = 33.25; its roof eave reaches z = 33.70.
//   Both halls start at z = 33.78, clear of that eave.
// - North-street sidewalk begins at z = 38.89. Both halls end at z = 38.74.
// Door gaps are omitted from the plinth runs. A lunette, butterfly roof, fin,
// or hood must not grow a footprint: collision is flat, and anything in the
// gap would seal it. Jamb posts are added by js/street-details.js from northMouths().

const T = 0.46;
const PLINTH_OUT = 0.04;
const OPEN = 3.92;

export const NORTH = {
  open: OPEN,
  t: T,
  plinthH: 0.42,
  plinthOut: PLINTH_OUT,
  ink: { x0: 7.42, x1: 13.14, z0: 33.78, z1: 38.74, h: 4.72 },
  inkDoor: { a: 8.32, c: 12.24 },
  lacquer: { x0: 13.92, x1: 19.58, z0: 33.78, z1: 38.74, h: 4.58 },
  lacquerDoor: { a: 14.79, c: 18.71 },
};

const INK = NORTH.ink;
const LACQUER = NORTH.lacquer;

export function northContent() {
  const colliders = [];
  const walls = [];

  addShell(colliders, walls, "ink", INK, { n: [[NORTH.inkDoor.a, NORTH.inkDoor.c]] }, inkWindows());
  addShell(colliders, walls, "lacquer", LACQUER, { n: [[NORTH.lacquerDoor.a, NORTH.lacquerDoor.c]] }, lacquerWindows());

  // Side counters stay out of the centered vehicle bay (car half-width 1.08).
  boxProp(colliders, "inkStone", 8.26, 36.45, 0.48, 0.78, 2.15);
  boxProp(colliders, "inkStone", 12.28, 36.45, 0.48, 0.78, 2.15);
  boxProp(colliders, "lacquerBench", 14.8, 36.4, 0.46, 0.7, 2.05);
  boxProp(colliders, "lacquerBench", 18.7, 36.4, 0.46, 0.7, 2.05);

  return { colliders, walls };
}

export function northMouths() {
  const o = PLINTH_OUT;
  return [
    {
      id: "ink-n",
      a: NORTH.inkDoor.a,
      c: NORTH.inkDoor.c,
      door: INK.z1 + o,
      street: 41.16,
      reach: 41.2,
    },
    {
      id: "lacquer-n",
      a: NORTH.lacquerDoor.a,
      c: NORTH.lacquerDoor.c,
      door: LACQUER.z1 + o,
      street: 41.16,
      reach: 41.2,
    },
  ];
}

export function auditNorth(prior = []) {
  const { colliders } = northContent();
  const posts = mouthPosts();
  const problems = [];
  const solids = colliders.concat(posts);

  for (const box of solids) {
    for (const keep of keepouts()) {
      // Jamb posts stand on the sidewalk edge, beside the opening, like the other mouths.
      if (keep.name === "north-walk" && box.tag && String(box.tag).endsWith("-post")) continue;
      if (overlaps(box, keep)) problems.push(`north hall overlaps ${keep.name} (${box.tag || "wall"})`);
    }
    if (circleHits(box, 0, 57, 6)) problems.push(`north hall nears the gold marker (${box.tag || "wall"})`);
    if (circleHits(box, 19.2, 57, 4.2)) problems.push(`north hall nears the east marker (${box.tag || "wall"})`);
    if (circleHits(box, 0, 0, 8)) problems.push(`north hall nears the home marker (${box.tag || "wall"})`);
    if (circleHits(box, -25.05, -19.0, 4.2)) problems.push(`north hall nears the pickup (${box.tag || "wall"})`);
    if (circleHits(box, 9.825, -18.9, 4.2)) problems.push(`north hall nears the drop-off (${box.tag || "wall"})`);
  }

  for (const pose of bayPoses()) {
    if (carHits(solids, pose) || carHits(prior, pose)) {
      problems.push(`north bay blocked ${pose.name} @ ${pose.x.toFixed(2)},${pose.z.toFixed(2)}`);
    }
  }

  for (const pose of wallPoses()) {
    if (!carHits(colliders, pose)) problems.push(`north wall missing ${pose.name}`);
  }

  for (const box of colliders) {
    for (const old of prior) {
      if (overlaps(box, old)) problems.push(`north hall overlaps an existing collider (${box.tag || "wall"})`);
    }
  }

  for (const mouth of northMouths()) {
    const clear = clearBox(mouth);
    const walk = { minX: mouth.a, maxX: mouth.c, minZ: 38.89, maxZ: 41.09 };
    const covers =
      clear.minX <= walk.minX + 0.02 &&
      clear.maxX >= walk.maxX - 0.02 &&
      clear.minZ <= walk.minZ + 0.02 &&
      clear.maxZ >= walk.maxZ - 0.02;
    if (!covers) problems.push(`north mouth does not clear the sidewalk (${mouth.id})`);
    if (mouth.c - mouth.a < OPEN - 0.01) problems.push(`north door narrower than the car (${mouth.id})`);
  }

  // The whole car, nose against the back wall, should still sit south of the sidewalk.
  for (const pose of insidePoses()) {
    const nose = pose.z - 2.28;
    const tail = pose.z + 2.28;
    if (nose < 34.26) problems.push(`north bay pose is inside the back wall (${pose.name})`);
    if (tail > 38.89) problems.push(`north bay pose sticks onto the sidewalk (${pose.name})`);
    if (pose.z > 38.2) problems.push(`north bay pose is not inside the hall (${pose.name})`);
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
        h: NORTH.plinthH,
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

function inkWindows() {
  const slot = (u, w, y0, y1) => ({ a: u - w / 2, c: u + w / 2, y0, y1 });
  return {
    n: [slot(7.86, 0.34, 1.85, 3.2), slot(12.7, 0.34, 1.85, 3.2)],
    s: [],
    w: [slot(35.35, 0.56, 2.12, 2.72), slot(37.2, 0.56, 2.12, 2.72)],
    e: [slot(36.2, 0.42, 2.05, 3.15)],
  };
}

function lacquerWindows() {
  const slot = (u, w, y0, y1) => ({ a: u - w / 2, c: u + w / 2, y0, y1 });
  return {
    n: [],
    s: [],
    w: [slot(35.15, 0.72, 2.55, 3.35), slot(37.05, 0.72, 2.55, 3.35)],
    e: [slot(35.4, 0.62, 2.55, 3.3), slot(37.15, 0.5, 2.55, 3.3)],
  };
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
  for (const door of northMouths()) {
    const outward = door.street < door.door ? -1 : 1;
    const n = door.door + outward * 0.38;
    for (const u of [door.a - 0.32, door.c + 0.32]) {
      posts.push({
        minX: u - 0.18,
        maxX: u + 0.18,
        minZ: n - 0.18,
        maxZ: n + 0.18,
        tag: `${door.id}-post`,
      });
    }
  }
  return posts;
}

function clearBox(door) {
  const pad = 0.2;
  const into = 1.1;
  const far = door.reach != null ? door.reach : door.street;
  const n0 = Math.min(far, door.door);
  const n1 = Math.max(far, door.door);
  const inward = far < door.door ? -into : into;
  const near = Math.min(n0, door.door + inward) - pad;
  const away = Math.max(n1, door.door + inward) + pad;
  return {
    minX: door.a - pad,
    maxX: door.c + pad,
    minZ: near,
    maxZ: away,
  };
}

function bayPoses() {
  const poses = [];
  const depth = [44.2, 42.4, 40.15, 39.35, 38.15, 37.35, 36.56];
  for (const [name, x] of [
    ["ink", 10.28],
    ["lacquer", 16.75],
  ]) {
    for (const z of depth) {
      for (const dx of [0, -0.35, 0.35]) {
        poses.push({ name: `${name}-bay`, x: x + dx, z, along: "z" });
      }
    }
  }
  const clear = [
    ["north-road", 10.28, 46],
    ["north-road-east", 16.75, 46],
    ["spine", 0, 36],
    ["reed-door", 20.25, 52.4],
    ["east-marker", 19.2, 57],
    ["gold-marker", 0, 57],
    ["home", 0, 0],
    ["pickup", -25.05, -19],
    ["drop-off", 9.825, -18.9],
    ["dye-door", -25.05, -12],
    ["slat-door", -26.1, 14],
  ];
  for (const [name, x, z] of clear) poses.push({ name, x, z, along: "z" });
  return poses;
}

function insidePoses() {
  return [
    { name: "ink-inside", x: 10.28, z: 36.56 },
    { name: "lacquer-inside", x: 16.75, z: 36.56 },
  ];
}

function wallPoses() {
  return [
    { name: "ink-back-wall", x: 10.28, z: 34.02, along: "z" },
    { name: "ink-west-wall", x: 7.62, z: 36.2, along: "z" },
    { name: "ink-north-pier", x: 7.86, z: 38.52, along: "z" },
    { name: "lacquer-back-wall", x: 16.75, z: 34.02, along: "z" },
    { name: "lacquer-east-wall", x: 19.38, z: 36.2, along: "z" },
    { name: "lacquer-north-pier", x: 19.15, z: 38.52, along: "z" },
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
    { name: "north-road", minX: -42.6, maxX: 40.6, minZ: 41.4, maxZ: 50.6 },
    { name: "north-walk", minX: 4.6, maxX: 31.4, minZ: 38.89, maxZ: 41.09 },
    { name: "spine-road", minX: -4.6, maxX: 4.6, minZ: 29.4, maxZ: 41.4 },
    { name: "spine-walk-east", minX: 4.91, maxX: 7.11, minZ: 31.5, maxZ: 41.4 },
    { name: "east-walk", minX: 28.89, maxX: 31.09, minZ: 31.5, maxZ: 41.4 },
    { name: "workshop", minX: 8.3, maxX: 29.5, minZ: 23.45, maxZ: 33.25 },
    { name: "kiln", minX: 19.95, maxX: 28.05, minZ: 33.695, maxZ: 40.745 },
    { name: "reed-hall", minX: 16.62, maxX: 27.05, minZ: 53.58, maxZ: 60.85 },
    { name: "east-court", minX: 17.2, maxX: 23.4, minZ: 50.5, maxZ: 53.4 },
    { name: "shop-roof-eave", minX: 7.9, maxX: 29.9, minZ: 33.25, maxZ: 33.7 },
  ];
}
