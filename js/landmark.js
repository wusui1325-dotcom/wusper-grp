import * as THREE from "three";

// A pair of original way-beacons flanking the first objective marker
// (js/objective.js MARKER at 0, 57). They sit east and west of the north
// stub, off the carriageway, so the gold marker stays clear and driving
// is unchanged. Only the shafts get colliders. Lighting is local glow only.

const SITES = [
  { x: 12.4, z: 57 },
  { x: -12.4, z: 57 },
];

export function addLandmark(group, colliders) {
  const mats = makeMaterials();
  const root = new THREE.Group();
  root.name = "way-beacons";

  for (const site of SITES) {
    addBeacon(root, mats, site.x, site.z, colliders);
  }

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
    colliders.push({
      minX: x - 0.9,
      maxX: x + 0.9,
      minZ: z - 0.9,
      maxZ: z + 0.9,
    });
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
  };
}
