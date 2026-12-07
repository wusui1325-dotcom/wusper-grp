import * as THREE from "three";

// Landmarks for the short route in js/objective.js. The first pair flanks
// MARKER at (0, 57). The east court marks the drive-in to MARKER_EAST at
// (19.2, 57), which now sits inside the reed hall, so the plaza stays
// outside the south door. The home court frames MARKER_HOME at (0, 0) on
// the spawn cross, with posts only on the north corner walks. Plazas have
// no colliders. Lighting is local glow only. Driving is unchanged.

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

export function addLandmark(group, colliders) {
  const mats = makeMaterials();
  const root = new THREE.Group();
  root.name = "way-landmarks";

  for (const site of SITES) {
    addBeacon(root, mats, site.x, site.z, colliders);
  }
  addEastCourt(root, mats, colliders);
  addHomeCourt(root, mats, colliders);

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
  };
}
