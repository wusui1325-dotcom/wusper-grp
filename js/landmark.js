import * as THREE from "three";

// Landmarks for the route in js/objective.js. The first pair flanks MARKER
// at (0, 57). The east court marks the drive-in to MARKER_EAST (19.2, 57)
// outside the reed hall door. The home court frames MARKER_HOME at (0, 0).
// Cargo courts sit outside the dye-hall north door (pickup -25.05, -19.0)
// and the copper-lane north door (drop 9.825, -18.9). Yard courts sit on
// the south sidewalk, into the north doors of 鼓倉, 鹽庭, and 索廠.
// Posts stay off the vehicle bay. Plazas have no colliders. Lighting is
// local glow only. Driving and objective logic are unchanged.

const SITES = [
  { x: 12.4, z: 57 },
  { x: -12.4, z: 57 },
];

const EAST_POSTS = [
  { x: 17.4, z: 52.15 },
  { x: 23.1, z: 52.15 },
];

const HOME_POSTS = [
  { x: -6.01, z: 4.91 },
  { x: 6.01, z: 4.91 },
];

// Outside the dye and copper north doors, clear of the 3.9m vehicle bay.
const PICKUP_POSTS = [
  { x: -28.45, z: -10.5 },
  { x: -21.65, z: -10.5 },
];

const DROP_POSTS = [
  { x: 7.48, z: -10.2 },
  { x: 12.17, z: -10.2 },
];

// Outside the north doors of 鼓倉, 鹽庭, and 索廠, on the south sidewalk.
// Door bays stay clear: drum -27.9..-23.2, salt -15.15..-10.75, rope 20.15..24.75.
const DRUM_POSTS = [
  { x: -30.15, z: -37.85 },
  { x: -20.95, z: -37.85 },
];

const SALT_POSTS = [
  { x: -16.7, z: -37.85 },
  { x: -9.2, z: -37.85 },
];

const ROPE_POSTS = [
  { x: 18.65, z: -37.85 },
  { x: 26.25, z: -37.85 },
];

export function addLandmark(group, colliders) {
  const mats = makeMaterials();
  const root = new THREE.Group();
  root.name = "way-landmarks";

  for (const site of SITES) {
    addBeacon(root, mats, site.x, site.z, colliders);
  }
  addEastCourt(root, mats, colliders);
  addHomeCourt(root, mats, colliders);
  addCargoCourts(root, mats, colliders);
  addYardCourts(root, mats, colliders);

  group.add(root);
}

function addBeacon(root, mats, x, z, colliders) {
  const plaza = new THREE.Mesh(new THREE.CylinderGeometry(3.5, 3.5, 0.08, 28), mats.plaza);
  plaza.position.set(x, 0.05, z);
  plaza.receiveShadow = true;
  root.add(plaza);

  const ring = new THREE.Mesh(new THREE.TorusGeometry(3.46, 0.08, 8, 36), mats.band);
  ring.rotation.x = Math.PI / 2;
  ring.position.set(x, 0.1, z);
  ring.receiveShadow = true;
  root.add(ring);

  const base = new THREE.Mesh(new THREE.BoxGeometry(1.95, 1.05, 1.95), mats.stone);
  base.position.set(x, 0.58, z);
  base.castShadow = true;
  base.receiveShadow = true;
  root.add(base);

  const plinth = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.24, 1.4), mats.band);
  plinth.position.set(x, 1.15, z);
  plinth.castShadow = true;
  root.add(plinth);

  const shaft = new THREE.Mesh(new THREE.BoxGeometry(0.95, 5.8, 0.95), mats.brick);
  shaft.position.set(x, 4.15, z);
  shaft.castShadow = true;
  shaft.receiveShadow = true;
  root.add(shaft);

  for (const y of [2.05, 3.85, 5.65]) {
    const band = new THREE.Mesh(new THREE.BoxGeometry(1.08, 0.13, 1.08), mats.band);
    band.position.set(x, y, z);
    band.castShadow = true;
    root.add(band);
  }

  for (const [dx, dz] of [
    [0.56, 0],
    [-0.56, 0],
    [0, 0.56],
    [0, -0.56],
  ]) {
    const fin = new THREE.Mesh(new THREE.BoxGeometry(dx ? 0.11 : 0.38, 5.1, dz ? 0.11 : 0.38), mats.stone);
    fin.position.set(x + dx, 3.9, z + dz);
    fin.castShadow = true;
    root.add(fin);
  }

  const crown = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.2, 1.55), mats.band);
  crown.position.set(x, 7.1, z);
  crown.castShadow = true;
  root.add(crown);

  const cage = new THREE.Mesh(new THREE.BoxGeometry(1.16, 1.2, 1.16), mats.cage);
  cage.position.set(x, 7.78, z);
  cage.castShadow = true;
  root.add(cage);

  const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.32, 14, 10), mats.lamp);
  lamp.position.set(x, 7.76, z);
  root.add(lamp);

  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.95, 0.85, 4), mats.cap);
  cap.rotation.y = Math.PI / 4;
  cap.position.set(x, 8.62, z);
  cap.castShadow = true;
  root.add(cap);

  const finial = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.58, 6), mats.band);
  finial.position.set(x, 9.16, z);
  root.add(finial);

  const glow = new THREE.PointLight(0xffd7a0, 1.25, 12, 2);
  glow.position.set(x, 7.76, z);
  glow.castShadow = false;
  root.add(glow);

  if (colliders) {
    colliders.push({ minX: x - 0.9, maxX: x + 0.9, minZ: z - 0.9, maxZ: z + 0.9 });
  }
}

function addEastCourt(root, mats, colliders) {
  // Driveable forecourt on the north-street sidewalk, into the reed hall door.
  // The east marker is inside that hall, so this plaza stays outside the walls.
  const slab = new THREE.Mesh(new THREE.BoxGeometry(5.4, 0.05, 2.7), mats.copperPlaza);
  slab.position.set(20.25, 0.05, 51.95);
  slab.receiveShadow = true;
  root.add(slab);

  const runner = new THREE.Mesh(new THREE.BoxGeometry(3.7, 0.03, 2.86), mats.copperRunner);
  runner.position.set(20.25, 0.072, 51.95);
  runner.receiveShadow = true;
  root.add(runner);

  for (const x of [17.7, 22.8]) {
    const edge = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.07, 2.8), mats.verdigris);
    edge.position.set(x, 0.07, 51.95);
    edge.receiveShadow = true;
    edge.castShadow = true;
    root.add(edge);
  }

  for (const site of EAST_POSTS) {
    addEastLantern(root, mats, site.x, site.z, colliders);
  }
}

function addEastLantern(root, mats, x, z, colliders) {
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.7, 0.7, 6), mats.copperStone);
  base.position.set(x, 0.4, z);
  base.castShadow = true;
  base.receiveShadow = true;
  root.add(base);

  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 4.6, 6), mats.verdigris);
  shaft.position.set(x, 3.0, z);
  shaft.castShadow = true;
  shaft.receiveShadow = true;
  root.add(shaft);

  for (const y of [1.55, 3.15, 4.65]) {
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.1, 6), mats.copperBand);
    band.position.set(x, y, z);
    band.castShadow = true;
    root.add(band);
  }

  const cage = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.42, 1.15, 6), mats.copperBand);
  cage.position.set(x, 5.55, z);
  cage.castShadow = true;
  root.add(cage);

  const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 8), mats.tealLamp);
  lamp.position.set(x, 5.52, z);
  root.add(lamp);

  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.62, 0.7, 6), mats.verdigris);
  cap.position.set(x, 6.35, z);
  cap.castShadow = true;
  root.add(cap);

  const glow = new THREE.PointLight(0xb8ffe0, 1.1, 11, 2);
  glow.position.set(x, 5.52, z);
  glow.castShadow = false;
  root.add(glow);

  if (colliders) {
    colliders.push({ minX: x - 0.55, maxX: x + 0.55, minZ: z - 0.55, maxZ: z + 0.55 });
  }
}

function addHomeCourt(root, mats, colliders) {
  // Inlaid driveable court around the home marker. No collider, so spawn and
  // the intersection stay open. Posts sit on the north corner sidewalks only.
  const ring = new THREE.Mesh(new THREE.RingGeometry(3.55, 5.55, 40), mats.homePlaza);
  ring.rotation.x = -Math.PI / 2;
  ring.position.set(0, 0.038, 0);
  ring.receiveShadow = true;
  root.add(ring);

  const band = new THREE.Mesh(new THREE.TorusGeometry(5.55, 0.07, 8, 40), mats.homeBand);
  band.rotation.x = Math.PI / 2;
  band.position.set(0, 0.08, 0);
  band.receiveShadow = true;
  root.add(band);

  for (const rot of [0, Math.PI / 2]) {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(rot ? 0.28 : 3.4, 0.04, rot ? 3.4 : 0.28), mats.homeBand);
    bar.position.set(0, 0.05, 0);
    bar.receiveShadow = true;
    root.add(bar);
  }

  for (const site of HOME_POSTS) {
    addHomeLantern(root, mats, site.x, site.z, colliders);
  }
}

function addHomeLantern(root, mats, x, z, colliders) {
  const base = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.7, 1.05), mats.homeStone);
  base.position.set(x, 0.4, z);
  base.castShadow = true;
  base.receiveShadow = true;
  root.add(base);

  const shaft = new THREE.Mesh(new THREE.BoxGeometry(0.58, 3.6, 0.58), mats.homeStone);
  shaft.position.set(x, 2.35, z);
  shaft.castShadow = true;
  shaft.receiveShadow = true;
  root.add(shaft);

  const collar = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.14, 0.82), mats.homeBand);
  collar.position.set(x, 4.15, z);
  collar.castShadow = true;
  root.add(collar);

  const cage = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.9, 0.72), mats.homeCage);
  cage.position.set(x, 4.68, z);
  cage.castShadow = true;
  root.add(cage);

  const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 8), mats.lamp);
  lamp.position.set(x, 4.66, z);
  root.add(lamp);

  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.58, 0.5, 4), mats.homeBand);
  cap.rotation.y = Math.PI / 4;
  cap.position.set(x, 5.28, z);
  cap.castShadow = true;
  root.add(cap);

  const glow = new THREE.PointLight(0xffe2a8, 1.05, 10, 2);
  glow.position.set(x, 4.66, z);
  glow.castShadow = false;
  root.add(glow);

  if (colliders) {
    colliders.push({ minX: x - 0.48, maxX: x + 0.48, minZ: z - 0.48, maxZ: z + 0.48 });
  }
}


function addCargoCourts(root, mats, colliders) {
  // Driveable courts on the mid-street approaches. Pickup is inside the dye
  // hall, drop is inside the copper lane, so these stay outside the doors
  // and off the vehicle opening.
  addCargoCourt(root, mats, {
    x: -25.05,
    z: -11.3,
    w: 5.4,
    d: 5.2,
    slab: mats.dyePlaza,
    runner: mats.dyeRunner,
    posts: PICKUP_POSTS,
    style: "pickup",
    colliders,
  });
  addCargoCourt(root, mats, {
    x: 9.825,
    z: -10.8,
    w: 4.6,
    d: 4.8,
    slab: mats.dropPlaza,
    runner: mats.dropRunner,
    posts: DROP_POSTS,
    style: "drop",
    colliders,
  });
}

function addCargoCourt(root, mats, spec) {
  const slab = new THREE.Mesh(new THREE.BoxGeometry(spec.w, 0.05, spec.d), spec.slab);
  slab.position.set(spec.x, 0.052, spec.z);
  slab.receiveShadow = true;
  root.add(slab);

  const runner = new THREE.Mesh(
    new THREE.BoxGeometry(Math.max(2.4, spec.w - 1.35), 0.03, spec.d + 0.12),
    spec.runner
  );
  runner.position.set(spec.x, 0.078, spec.z);
  runner.receiveShadow = true;
  root.add(runner);

  for (const site of spec.posts) {
    if (spec.style === "pickup") addPickupLantern(root, mats, site.x, site.z, spec.colliders);
    else addDropLantern(root, mats, site.x, site.z, spec.colliders);
  }
}

function addPickupLantern(root, mats, x, z, colliders) {
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.62, 0.95), mats.dyeStone);
  base.position.set(x, 0.36, z);
  base.castShadow = true;
  base.receiveShadow = true;
  root.add(base);

  const shaft = new THREE.Mesh(new THREE.BoxGeometry(0.42, 4.2, 0.42), mats.dyeTimber);
  shaft.position.set(x, 2.55, z);
  shaft.castShadow = true;
  shaft.receiveShadow = true;
  root.add(shaft);

  for (const y of [1.35, 2.55, 3.75]) {
    const band = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.1, 0.58), mats.dyeBand);
    band.position.set(x, y, z);
    band.castShadow = true;
    root.add(band);
  }

  const cage = new THREE.Mesh(new THREE.BoxGeometry(0.7, 1.05, 0.7), mats.dyeBand);
  cage.position.set(x, 5.0, z);
  cage.castShadow = true;
  root.add(cage);

  const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 8), mats.dyeLamp);
  lamp.position.set(x, 4.98, z);
  root.add(lamp);

  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.52, 0.55, 4), mats.dyeTimber);
  cap.rotation.y = Math.PI / 4;
  cap.position.set(x, 5.68, z);
  cap.castShadow = true;
  root.add(cap);

  const glow = new THREE.PointLight(0xffc878, 1.05, 10, 2);
  glow.position.set(x, 4.98, z);
  glow.castShadow = false;
  root.add(glow);

  if (colliders) {
    colliders.push({ minX: x - 0.48, maxX: x + 0.48, minZ: z - 0.48, maxZ: z + 0.48 });
  }
}

function addDropLantern(root, mats, x, z, colliders) {
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.62, 0.6, 8), mats.dropStone);
  base.position.set(x, 0.35, z);
  base.castShadow = true;
  base.receiveShadow = true;
  root.add(base);

  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 4.0, 8), mats.dropCopper);
  shaft.position.set(x, 2.45, z);
  shaft.castShadow = true;
  shaft.receiveShadow = true;
  root.add(shaft);

  for (const y of [1.2, 2.45, 3.65]) {
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.09, 8), mats.dropBand);
    band.position.set(x, y, z);
    band.castShadow = true;
    root.add(band);
  }

  const cage = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.36, 1.0, 8), mats.dropBand);
  cage.position.set(x, 4.85, z);
  cage.castShadow = true;
  root.add(cage);

  const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 8), mats.dropLamp);
  lamp.position.set(x, 4.82, z);
  root.add(lamp);

  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.5, 0.52, 8), mats.dropCopper);
  cap.position.set(x, 5.52, z);
  cap.castShadow = true;
  root.add(cap);

  const glow = new THREE.PointLight(0xffc4a0, 1.05, 10, 2);
  glow.position.set(x, 4.82, z);
  glow.castShadow = false;
  root.add(glow);

  if (colliders) {
    colliders.push({ minX: x - 0.5, maxX: x + 0.5, minZ: z - 0.5, maxZ: z + 0.5 });
  }
}


function addYardCourts(root, mats, colliders) {
  // Driveable courts on the south-street sidewalk, into the hall doors.
  // The halls themselves sit south of the walk, so these stay outside.
  addYardCourt(root, mats, {
    x: -25.55,
    z: -38.0,
    w: 5.4,
    d: 2.7,
    slab: mats.drumPlaza,
    runner: mats.drumRunner,
    posts: DRUM_POSTS,
    style: "drum",
    colliders,
  });
  addYardCourt(root, mats, {
    x: -12.95,
    z: -38.0,
    w: 5.0,
    d: 2.7,
    slab: mats.saltPlaza,
    runner: mats.saltRunner,
    posts: SALT_POSTS,
    style: "salt",
    colliders,
  });
  addYardCourt(root, mats, {
    x: 22.45,
    z: -38.0,
    w: 5.4,
    d: 2.7,
    slab: mats.ropePlaza,
    runner: mats.ropeRunner,
    posts: ROPE_POSTS,
    style: "rope",
    colliders,
  });
}

function addYardCourt(root, mats, spec) {
  const slab = new THREE.Mesh(new THREE.BoxGeometry(spec.w, 0.05, spec.d), spec.slab);
  slab.position.set(spec.x, 0.052, spec.z);
  slab.receiveShadow = true;
  root.add(slab);

  const runner = new THREE.Mesh(
    new THREE.BoxGeometry(Math.max(2.4, spec.w - 1.35), 0.03, spec.d + 0.12),
    spec.runner
  );
  runner.position.set(spec.x, 0.078, spec.z);
  runner.receiveShadow = true;
  root.add(runner);

  for (const site of spec.posts) {
    if (spec.style === "drum") addDrumLantern(root, mats, site.x, site.z, spec.colliders);
    else if (spec.style === "salt") addSaltLantern(root, mats, site.x, site.z, spec.colliders);
    else addRopeLantern(root, mats, site.x, site.z, spec.colliders);
  }
}

function addDrumLantern(root, mats, x, z, colliders) {
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.7, 0.68, 10), mats.drumStone);
  base.position.set(x, 0.38, z);
  base.castShadow = true;
  base.receiveShadow = true;
  root.add(base);

  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.4, 4.15, 10), mats.drumBrick);
  shaft.position.set(x, 2.55, z);
  shaft.castShadow = true;
  shaft.receiveShadow = true;
  root.add(shaft);

  for (const y of [1.35, 2.55, 3.75]) {
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.055, 8, 16), mats.drumBand);
    band.rotation.x = Math.PI / 2;
    band.position.set(x, y, z);
    band.castShadow = true;
    root.add(band);
  }

  const cage = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.44, 1.12, 10), mats.drumBand);
  cage.position.set(x, 4.98, z);
  cage.castShadow = true;
  root.add(cage);

  const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.26, 12, 8), mats.drumLamp);
  lamp.position.set(x, 4.96, z);
  root.add(lamp);

  const cap = new THREE.Mesh(new THREE.SphereGeometry(0.52, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), mats.drumBrick);
  cap.position.set(x, 5.52, z);
  cap.castShadow = true;
  root.add(cap);

  const finial = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.42, 6), mats.drumBand);
  finial.position.set(x, 5.82, z);
  root.add(finial);

  const glow = new THREE.PointLight(0xffb070, 1.05, 10, 2);
  glow.position.set(x, 4.96, z);
  glow.castShadow = false;
  root.add(glow);

  if (colliders) {
    colliders.push({ minX: x - 0.52, maxX: x + 0.52, minZ: z - 0.52, maxZ: z + 0.52 });
  }
}

function addSaltLantern(root, mats, x, z, colliders) {
  const base = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.62, 1.02), mats.saltStone);
  base.position.set(x, 0.36, z);
  base.castShadow = true;
  base.receiveShadow = true;
  root.add(base);

  const shaft = new THREE.Mesh(new THREE.BoxGeometry(0.5, 3.85, 0.5), mats.saltStone);
  shaft.position.set(x, 2.4, z);
  shaft.castShadow = true;
  shaft.receiveShadow = true;
  root.add(shaft);

  for (const y of [1.25, 2.45, 3.65]) {
    const band = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.1, 0.68), mats.saltBand);
    band.position.set(x, y, z);
    band.castShadow = true;
    root.add(band);
  }

  const cage = new THREE.Mesh(new THREE.BoxGeometry(0.72, 1.0, 0.72), mats.saltBand);
  cage.position.set(x, 4.82, z);
  cage.castShadow = true;
  root.add(cage);

  const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.23, 12, 8), mats.saltLamp);
  lamp.position.set(x, 4.8, z);
  root.add(lamp);

  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.62, 0.52, 4), mats.saltBand);
  cap.rotation.y = Math.PI / 4;
  cap.position.set(x, 5.48, z);
  cap.castShadow = true;
  root.add(cap);

  const glow = new THREE.PointLight(0xf4f0e0, 1.05, 10, 2);
  glow.position.set(x, 4.8, z);
  glow.castShadow = false;
  root.add(glow);

  if (colliders) {
    colliders.push({ minX: x - 0.48, maxX: x + 0.48, minZ: z - 0.48, maxZ: z + 0.48 });
  }
}

function addRopeLantern(root, mats, x, z, colliders) {
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.6, 0.92), mats.ropeStone);
  base.position.set(x, 0.35, z);
  base.castShadow = true;
  base.receiveShadow = true;
  root.add(base);

  const shaft = new THREE.Mesh(new THREE.BoxGeometry(0.4, 4.05, 0.4), mats.ropeTimber);
  shaft.position.set(x, 2.48, z);
  shaft.castShadow = true;
  shaft.receiveShadow = true;
  root.add(shaft);

  for (const y of [1.3, 2.5, 3.7]) {
    const wrap = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.06, 8, 14), mats.ropeWrap);
    wrap.rotation.x = Math.PI / 2;
    wrap.position.set(x, y, z);
    wrap.castShadow = true;
    root.add(wrap);
  }

  const cage = new THREE.Mesh(new THREE.BoxGeometry(0.68, 1.02, 0.68), mats.ropeWrap);
  cage.position.set(x, 4.88, z);
  cage.castShadow = true;
  root.add(cage);

  const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.23, 12, 8), mats.ropeLamp);
  lamp.position.set(x, 4.86, z);
  root.add(lamp);

  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.5, 0.5, 4), mats.ropeTimber);
  cap.rotation.y = Math.PI / 4;
  cap.position.set(x, 5.54, z);
  cap.castShadow = true;
  root.add(cap);

  const glow = new THREE.PointLight(0xe8c878, 1.05, 10, 2);
  glow.position.set(x, 4.86, z);
  glow.castShadow = false;
  root.add(glow);

  if (colliders) {
    colliders.push({ minX: x - 0.5, maxX: x + 0.5, minZ: z - 0.5, maxZ: z + 0.5 });
  }
}

function makeMaterials() {
  return {
    plaza: new THREE.MeshStandardMaterial({
      color: 0xc9c0ae,
      roughness: 0.88,
      metalness: 0.03,
    }),
    stone: new THREE.MeshStandardMaterial({
      color: 0xb9b09e,
      roughness: 0.86,
      metalness: 0.04,
    }),
    brick: new THREE.MeshStandardMaterial({
      color: 0x8a5a44,
      roughness: 0.9,
      metalness: 0.03,
    }),
    band: new THREE.MeshStandardMaterial({
      color: 0x7a6240,
      roughness: 0.45,
      metalness: 0.55,
    }),
    cage: new THREE.MeshStandardMaterial({
      color: 0x5a4632,
      roughness: 0.4,
      metalness: 0.5,
    }),
    lamp: new THREE.MeshStandardMaterial({
      color: 0xffe6b8,
      emissive: 0xffc878,
      emissiveIntensity: 1.6,
      roughness: 0.25,
      metalness: 0.05,
    }),
    cap: new THREE.MeshStandardMaterial({
      color: 0x6e4e32,
      roughness: 0.42,
      metalness: 0.5,
    }),
    copperPlaza: new THREE.MeshStandardMaterial({
      color: 0xb7a086,
      roughness: 0.88,
      metalness: 0.08,
    }),
    copperRunner: new THREE.MeshStandardMaterial({
      color: 0x7a5a3e,
      roughness: 0.8,
      metalness: 0.1,
    }),
    copperStone: new THREE.MeshStandardMaterial({
      color: 0xa89880,
      roughness: 0.86,
      metalness: 0.08,
    }),
    copperBand: new THREE.MeshStandardMaterial({
      color: 0x6a5a3a,
      roughness: 0.4,
      metalness: 0.55,
    }),
    verdigris: new THREE.MeshStandardMaterial({
      color: 0x3f6a58,
      roughness: 0.48,
      metalness: 0.45,
    }),
    tealLamp: new THREE.MeshStandardMaterial({
      color: 0xd8ffe8,
      emissive: 0x6ad6a8,
      emissiveIntensity: 1.45,
      roughness: 0.25,
      metalness: 0.05,
    }),
    homePlaza: new THREE.MeshStandardMaterial({
      color: 0xd4cbb6,
      roughness: 0.9,
      metalness: 0.03,
    }),
    homeStone: new THREE.MeshStandardMaterial({
      color: 0xc8c0ae,
      roughness: 0.86,
      metalness: 0.04,
    }),
    homeBand: new THREE.MeshStandardMaterial({
      color: 0x8a734c,
      roughness: 0.46,
      metalness: 0.5,
    }),
    homeCage: new THREE.MeshStandardMaterial({
      color: 0x5c5040,
      roughness: 0.42,
      metalness: 0.48,
    }),
    dyePlaza: new THREE.MeshStandardMaterial({
      color: 0xc4a070,
      roughness: 0.88,
      metalness: 0.04,
    }),
    dyeRunner: new THREE.MeshStandardMaterial({
      color: 0x8a5a32,
      roughness: 0.8,
      metalness: 0.06,
    }),
    dyeStone: new THREE.MeshStandardMaterial({
      color: 0xb89a72,
      roughness: 0.86,
      metalness: 0.04,
    }),
    dyeTimber: new THREE.MeshStandardMaterial({
      color: 0x6a3e24,
      roughness: 0.82,
      metalness: 0.05,
    }),
    dyeBand: new THREE.MeshStandardMaterial({
      color: 0x7a5230,
      roughness: 0.48,
      metalness: 0.4,
    }),
    dyeLamp: new THREE.MeshStandardMaterial({
      color: 0xffe0a8,
      emissive: 0xffb45a,
      emissiveIntensity: 1.45,
      roughness: 0.25,
      metalness: 0.05,
    }),
    dropPlaza: new THREE.MeshStandardMaterial({
      color: 0xb08a72,
      roughness: 0.86,
      metalness: 0.1,
    }),
    dropRunner: new THREE.MeshStandardMaterial({
      color: 0x8a4a32,
      roughness: 0.72,
      metalness: 0.28,
    }),
    dropStone: new THREE.MeshStandardMaterial({
      color: 0xa89880,
      roughness: 0.86,
      metalness: 0.08,
    }),
    dropCopper: new THREE.MeshStandardMaterial({
      color: 0x8a5a38,
      roughness: 0.45,
      metalness: 0.55,
    }),
    dropBand: new THREE.MeshStandardMaterial({
      color: 0x6a3e28,
      roughness: 0.4,
      metalness: 0.58,
    }),
    dropLamp: new THREE.MeshStandardMaterial({
      color: 0xffd0b0,
      emissive: 0xff8a50,
      emissiveIntensity: 1.4,
      roughness: 0.25,
      metalness: 0.08,
    }),
    drumPlaza: new THREE.MeshStandardMaterial({
      color: 0xb89878,
      roughness: 0.88,
      metalness: 0.06,
    }),
    drumRunner: new THREE.MeshStandardMaterial({
      color: 0x7a4a32,
      roughness: 0.8,
      metalness: 0.08,
    }),
    drumStone: new THREE.MeshStandardMaterial({
      color: 0xa09078,
      roughness: 0.86,
      metalness: 0.06,
    }),
    drumBrick: new THREE.MeshStandardMaterial({
      color: 0x8a4e38,
      roughness: 0.9,
      metalness: 0.04,
    }),
    drumBand: new THREE.MeshStandardMaterial({
      color: 0x6a4a28,
      roughness: 0.42,
      metalness: 0.55,
    }),
    drumLamp: new THREE.MeshStandardMaterial({
      color: 0xffd0a0,
      emissive: 0xff8a48,
      emissiveIntensity: 1.4,
      roughness: 0.25,
      metalness: 0.06,
    }),
    saltPlaza: new THREE.MeshStandardMaterial({
      color: 0xddd6c8,
      roughness: 0.9,
      metalness: 0.03,
    }),
    saltRunner: new THREE.MeshStandardMaterial({
      color: 0xc8c0b0,
      roughness: 0.86,
      metalness: 0.04,
    }),
    saltStone: new THREE.MeshStandardMaterial({
      color: 0xe8e2d6,
      roughness: 0.88,
      metalness: 0.03,
    }),
    saltBand: new THREE.MeshStandardMaterial({
      color: 0xb8b09e,
      roughness: 0.5,
      metalness: 0.28,
    }),
    saltLamp: new THREE.MeshStandardMaterial({
      color: 0xfff8ec,
      emissive: 0xf0e6d0,
      emissiveIntensity: 1.35,
      roughness: 0.28,
      metalness: 0.04,
    }),
    ropePlaza: new THREE.MeshStandardMaterial({
      color: 0xc4b089,
      roughness: 0.88,
      metalness: 0.04,
    }),
    ropeRunner: new THREE.MeshStandardMaterial({
      color: 0x8a6a3c,
      roughness: 0.82,
      metalness: 0.05,
    }),
    ropeStone: new THREE.MeshStandardMaterial({
      color: 0xb8a888,
      roughness: 0.86,
      metalness: 0.04,
    }),
    ropeTimber: new THREE.MeshStandardMaterial({
      color: 0x6e4e2a,
      roughness: 0.84,
      metalness: 0.05,
    }),
    ropeWrap: new THREE.MeshStandardMaterial({
      color: 0xb08a4a,
      roughness: 0.78,
      metalness: 0.06,
    }),
    ropeLamp: new THREE.MeshStandardMaterial({
      color: 0xffe6b0,
      emissive: 0xe0b45a,
      emissiveIntensity: 1.4,
      roughness: 0.25,
      metalness: 0.05,
    }),
  };
}
