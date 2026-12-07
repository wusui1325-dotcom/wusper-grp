// Ground plan for a small set of enterable halls on the south cargo run.
// Pure numbers so the meshes, the stone aprons, and this audit share one footprint.
//
// The run from the spawn cross to the south-west pickup and on to the south-east
// drop-off uses the mid street (z = -1.1) and the south street (z = -32).
// Measured off js/roads.js, js/enterable.js, and js/buildings.js:
// The mid street is already lined (slat nave, loft, dye hall, ledger, copper lane).
// The empty flank is south of the south sidewalk, which ends at z = -39.11.
// 鼓倉, 鹽庭, and 索廠 sit there and open north onto that street. 鹽庭 is the
// bay between the drum vault and the spine sidewalk (x = -7.11). 索廠 stays
// east of the copper-lane south door (x 8.1–11.5) so that approach stays open.
// Door gaps are omitted from the plinth runs. A lintel, eave, vault, or pan
// must not grow a footprint: collision is flat, and anything in the gap would
// seal it. Short jamb posts are added by js/street-details.js from cargoMouths().

const T = 0.62;
const PLINTH_OUT = 0.05;
const OPEN = 3.92;

export const CARGO = {
  open: OPEN,
  t: T,
  plinthH: 0.46,
  plinthOut: PLINTH_OUT,
  salt: { x0: -17.35, x1: -8.05, z0: -50.55, z1: -39.9, h: 4.78 },
  saltDoor: { a: -15.15, c: -10.75 },
  drum: { x0: -32.2, x1: -18.6, z0: -50.85, z1: -39.9, h: 4.7 },
  drumDoor: { a: -27.9, c: -23.2 },
  rope: { x0: 15.8, x1: 28.2, z0: -49.7, z1: -39.9, h: 4.58 },
  ropeDoor: { a: 20.15, c: 24.75 },
};

const SALT = CARGO.salt;
const DRUM = CARGO.drum;
const ROPE = CARGO.rope;

export function cargoContent() {
  const colliders = [];
  const walls = [];

  addShell(colliders, walls, "salt", SALT, { n: [[CARGO.saltDoor.a, CARGO.saltDoor.c]] }, saltWindows());
  addShell(colliders, walls, "drum", DRUM, { n: [[CARGO.drumDoor.a, CARGO.drumDoor.c]] }, drumWindows());
  addShell(colliders, walls, "rope", ROPE, { n: [[CARGO.ropeDoor.a, CARGO.ropeDoor.c]] }, ropeWindows());

  boxProp(colliders, "saltCake", -16.05, -44.6, 1.05, 0.78, 2.6);
  boxProp(colliders, "saltTrough", -9.25, -46.2, 0.72, 0.7, 2.4);
  boxProp(colliders, "saltCake", -16.0, -48.5, 0.9, 0.62, 0.85);

  cylProp(colliders, "drumStack", -30.75, -43.4, 0.68, 1.25);
  cylProp(colliders, "drumStack", -30.55, -45.85, 0.62, 1.05);
  cylProp(colliders, "drumStack", -30.85, -48.05, 0.58, 0.9);
  boxProp(colliders, "drumCradle", -20.15, -45.2, 1.15, 0.72, 3.4);

  boxProp(colliders, "ropePost", 17.35, -44.6, 0.42, 2.4, 0.42);
  boxProp(colliders, "ropePost", 17.35, -47.35, 0.42, 2.4, 0.42);
  boxProp(colliders, "ropeCoil", 26.7, -44.15, 1.05, 1.35, 1.05);
  boxProp(colliders, "ropeCoil", 26.55, -46.85, 0.95, 1.15, 0.95);

  return { colliders, walls };
}

export function cargoMouths() {
  const o = PLINTH_OUT;
  return [
    {
      id: "salt-n",
      a: CARGO.saltDoor.a,
      c: CARGO.saltDoor.c,
      door: SALT.z1 + o,
      street: -39.02,
      reach: -36.52,
    },
    {
      id: "drum-n",
      a: CARGO.drumDoor.a,
      c: CARGO.drumDoor.c,
      door: DRUM.z1 + o,
      street: -39.02,
      reach: -36.52,
    },
    {
      id: "rope-n",
      a: CARGO.ropeDoor.a,
      c: CARGO.ropeDoor.c,
      door: ROPE.z1 + o,
      street: -39.02,
      reach: -36.52,
    },
  ];
}

export function auditCargo(prior = []) {
  const { colliders } = cargoContent();
  const posts = mouthPosts();
  const problems = [];
  const solids = colliders.concat(posts);

  for (const box of solids) {
    for (const keep of keepouts()) {
      if (overlaps(box, keep)) problems.push(`cargo overlaps ${keep.name} (${box.tag || "wall"})`);
    }
    if (circleHits(box, -25.05, -19.0, 5.2)) problems.push(`cargo nears the pickup (${box.tag || "wall"})`);
    if (circleHits(box, 9.825, -18.9, 4.6)) problems.push(`cargo nears the drop-off (${box.tag || "wall"})`);
    if (circleHits(box, 0, 0, 12)) problems.push(`cargo nears the home marker (${box.tag || "wall"})`);
  }

  for (const pose of bayPoses()) {
    if (carHits(solids, pose) || carHits(prior, pose)) {
      problems.push(`cargo bay blocked ${pose.name} @ ${pose.x.toFixed(2)},${pose.z.toFixed(2)}`);
    }
  }

  for (const pose of wallPoses()) {
    if (!carHits(colliders, pose)) problems.push(`cargo wall missing ${pose.name}`);
  }

  for (const box of colliders) {
    for (const old of prior) {
      if (overlaps(box, old)) problems.push(`cargo overlaps an existing collider (${box.tag || "wall"})`);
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
        h: CARGO.plinthH,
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

function saltWindows() {
  return {
    n: rects([-16.25, -9.4], 0.62, 1.85, 3.25),
    s: rects([-15.6, -12.95, -10.1], 0.55, 1.7, 3.15),
    w: rects([-48.4, -45.2, -42.2], 0.55, 1.7, 3.2),
    e: rects([-47.6, -43.4], 0.62, 1.75, 3.25),
  };
}

function drumWindows() {
  return {
    n: rects([-30.7, -20.4], 0.48, 1.85, 3.35),
    s: rects([-29.4, -25.4, -21.2], 0.46, 1.8, 3.3),
    w: rects([-42.4, -45.2, -48.0], 0.36, 1.7, 3.35),
    e: rects([-42.2, -46.4, -49.0], 0.36, 1.7, 3.35),
  };
}

function ropeWindows() {
  return {
    n: rects([17.7, 26.6], 0.7, 1.65, 3.2),
    s: rects([18.4, 22.4, 26.2], 0.55, 1.7, 3.15),
    w: rects([-42.6, -45.4, -48.0], 0.42, 1.75, 3.3),
    e: rects([-43.0, -46.6], 0.48, 1.8, 3.3),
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

function mouthPosts() {
  const posts = [];
  for (const door of cargoMouths()) {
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
  const saltX = [-13.7, -12.95, -12.2];
  const saltZ = [-33.4, -37.2, -41.6, -44.2, -47.2];
  for (const x of saltX) for (const z of saltZ) poses.push({ name: "salt-bay", x, z, along: "z" });

  const drumX = [-26.4, -25.55, -24.7];
  const drumZ = [-33.4, -37.2, -41.4, -43.8, -46.2];
  for (const x of drumX) for (const z of drumZ) poses.push({ name: "drum-bay", x, z, along: "z" });

  const ropeX = [21.7, 22.45, 23.2];
  const ropeZ = [-33.4, -37.2, -41.4, -43.6, -45.8];
  for (const x of ropeX) for (const z of ropeZ) poses.push({ name: "rope-bay", x, z, along: "z" });

  // Existing cargo doors and the road between them stay drivable.
  const clear = [
    ["dye-door", -25.05, -11.2],
    ["dye-hall", -25.05, -16.4],
    ["pickup", -25.05, -19.0],
    ["ledger-door", -11.15, -11.0],
    ["copper-north", 9.825, -11.2],
    ["drop-off", 9.825, -18.9],
    ["copper-south", 9.825, -26.2],
    ["south-road-west", -25.5, -32.0],
    ["south-road-mid", 0, -32.0],
    ["south-road-east", 22.4, -32.0],
    ["mid-road", -26.2, -1.1],
    ["spine-south", 0, -40],
  ];
  for (const [name, x, z] of clear) poses.push({ name, x, z, along: "z" });
  return poses;
}

function wallPoses() {
  return [
    { name: "salt-north-pier", x: -16.4, z: -40.15, along: "z" },
    { name: "salt-back-wall", x: -12.95, z: -50.25, along: "z" },
    { name: "salt-west-wall", x: -17.15, z: -45.0, along: "x" },
    { name: "drum-north-pier", x: -30.6, z: -40.15, along: "z" },
    { name: "drum-back-wall", x: -25.5, z: -50.55, along: "z" },
    { name: "drum-east-wall", x: -18.9, z: -45.0, along: "x" },
    { name: "rope-north-pier", x: 17.6, z: -40.15, along: "z" },
    { name: "rope-back-wall", x: 22.4, z: -49.4, along: "z" },
    { name: "rope-west-wall", x: 16.1, z: -44.5, along: "x" },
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
    { name: "mid-road", minX: -60, maxX: 58, minZ: -5.7, maxZ: 3.5 },
    { name: "south-road", minX: -42.6, maxX: 40.6, minZ: -36.6, maxZ: -27.4 },
    { name: "spine-road", minX: -4.6, maxX: 4.6, minZ: -55, maxZ: 62 },
    { name: "west-avenue", minX: -42.6, maxX: -33.4, minZ: -36.6, maxZ: 50.6 },
    { name: "east-avenue", minX: 31.4, maxX: 40.6, minZ: -36.6, maxZ: 50.6 },
    { name: "west-alley", minX: -33.4, maxX: -4.6, minZ: 24.2, maxZ: 29.4 },
    { name: "mid-walk-north", minX: -42.6, maxX: 40.6, minZ: 3.81, maxZ: 6.01 },
    { name: "mid-walk-south", minX: -60, maxX: 58, minZ: -8.21, maxZ: -6.01 },
    { name: "south-walk-north", minX: -42.6, maxX: 40.6, minZ: -27.09, maxZ: -24.89 },
    { name: "south-walk-south", minX: -42.6, maxX: 40.6, minZ: -39.11, maxZ: -36.91 },
    { name: "west-walk-east", minX: -33.09, maxX: -30.89, minZ: -36.6, maxZ: 24.2 },
    { name: "spine-walk-west", minX: -7.11, maxX: -4.91, minZ: -55, maxZ: -27.4 },
    { name: "spine-walk-east", minX: 4.91, maxX: 7.11, minZ: -55, maxZ: -27.4 },
    { name: "alley-walk-south", minX: -33.4, maxX: -4.6, minZ: 22.09, maxZ: 23.89 },
    { name: "npc-south", minX: -42, maxX: 40, minZ: -35.4, maxZ: -28.6 },
    { name: "npc-west", minX: -37.2, maxX: -34.4, minZ: -36, maxZ: 46 },
    { name: "dye-hall", minX: -30.7, maxX: -19.4, minZ: -24.7, maxZ: -13.6 },
    { name: "dye-apron", minX: -28.0, maxX: -22.1, minZ: -14.6, maxZ: -8.0 },
    { name: "ledger-hall", minX: -15.05, maxX: -7.3, minZ: -24.7, maxZ: -13.9 },
    { name: "ledger-apron", minX: -13.6, maxX: -8.7, minZ: -14.6, maxZ: -8.0 },
    { name: "copper-lane", minX: 7.2, maxX: 12.45, minZ: -24.7, maxZ: -13.1 },
    { name: "copper-south-apron", minX: 7.8, maxX: 11.8, minZ: -28.0, maxZ: -24.2 },
    { name: "boiler-hall", minX: 12.4, maxX: 28.0, minZ: -25.6, maxZ: -16.4 },
    { name: "loft", minX: -20.7, maxX: -8.7, minZ: 5.1, maxZ: 16.4 },
    { name: "loft-wing", minX: -21.1, maxX: -12.6, minZ: 15.5, maxZ: 23.4 },
    { name: "scale-porch", minX: -58.3, maxX: -45.7, minZ: -18.7, maxZ: -8.8 },
    { name: "slat-nave", minX: -30.7, maxX: -21.45, minZ: 11.6, maxZ: 21.9 },
    { name: "slat-apron", minX: -28.7, maxX: -23.4, minZ: 6.0, maxZ: 12.0 },
    { name: "home-court", minX: -8, maxX: 8, minZ: -6, maxZ: 8 },
  ];
}
