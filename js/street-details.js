import * as THREE from "three";

// Paved drive-in approaches for the second-set halls in js/enterable.js.
// These sit on the first block only. Aprons have no colliders, so driving,
// camera, and lighting stay as they are. blocksDoor() keeps benches and
// lamps out of the vehicle path into each doorway.

export const DOORWAYS = [
  { id: "dye-n", a: -27.7, c: -22.4, door: -14.2, street: -8.21 },
  { id: "ledger-n", a: -13.375, c: -8.975, door: -14.2, street: -8.21 },
  { id: "copper-n", a: 8.125, c: 11.525, door: -13.4, street: -8.21 },
  { id: "copper-s", a: 8.125, c: 11.525, door: -24.5, street: -27.4 },
  { id: "slat-s", a: -28.475, c: -23.675, door: 11.75, street: 6.01 },
  { id: "slat-n", a: -28.475, c: -23.675, door: 21.75, street: 24.2 },
];

export function blocksDoor(box) {
  for (let i = 0; i < DOORWAYS.length; i += 1) {
    if (overlaps(box, clearBox(DOORWAYS[i]))) return true;
  }
  return false;
}

export function addStreetDetails(group, colliders) {
  const mats = makeMaterials();
  const root = new THREE.Group();
  root.name = "street-details";

  for (const door of DOORWAYS) {
    addApron(root, mats, door);
    addJambPosts(root, mats, door, colliders);
  }
  addGapFillers(root, mats);

  group.add(root);
}

function clearBox(door) {
  const pad = 0.2;
  const into = 1.1;
  const z0 = Math.min(door.street, door.door);
  const z1 = Math.max(door.street, door.door);
  const inward = door.street < door.door ? -into : into;
  return {
    minX: door.a - pad,
    maxX: door.c + pad,
    minZ: Math.min(z0, door.door + inward) - pad,
    maxZ: Math.max(z1, door.door + inward) + pad,
  };
}

function overlaps(a, b) {
  return a.minX < b.maxX && a.maxX > b.minX && a.minZ < b.maxZ && a.maxZ > b.minZ;
}

function addApron(root, mats, door) {
  const width = door.c - door.a;
  const z0 = Math.min(door.street, door.door);
  const z1 = Math.max(door.street, door.door);
  const depth = z1 - z0;
  if (width < 1.2 || depth < 0.25) return;

  const x = (door.a + door.c) / 2;
  const z = (z0 + z1) / 2;

  const slab = new THREE.Mesh(new THREE.BoxGeometry(width + 0.9, 0.05, depth + 0.08), mats.apron);
  slab.position.set(x, 0.046, z);
  slab.receiveShadow = true;
  root.add(slab);

  const runner = new THREE.Mesh(new THREE.BoxGeometry(Math.max(2.2, width - 0.35), 0.03, depth + 0.12), mats.runner);
  runner.position.set(x, 0.068, z);
  runner.receiveShadow = true;
  root.add(runner);

  const edgeW = 0.12;
  for (const side of [-1, 1]) {
    const edge = new THREE.Mesh(new THREE.BoxGeometry(edgeW, 0.07, depth + 0.1), mats.edge);
    edge.position.set(x + side * ((width + 0.9) / 2 - edgeW / 2), 0.07, z);
    edge.receiveShadow = true;
    edge.castShadow = true;
    root.add(edge);
  }

  const lip = new THREE.Mesh(new THREE.BoxGeometry(width + 0.5, 0.04, 0.22), mats.edge);
  const outward = door.street < door.door ? -1 : 1;
  lip.position.set(x, 0.058, door.street + outward * 0.02);
  lip.receiveShadow = true;
  root.add(lip);
}

function addJambPosts(root, mats, door, colliders) {
  const outward = door.street < door.door ? -1 : 1;
  const z = door.door + outward * 0.38;
  for (const x of [door.a - 0.32, door.c + 0.32]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.15, 0.86, 8), mats.post);
    post.position.set(x, 0.47, z);
    post.castShadow = true;
    post.receiveShadow = true;
    root.add(post);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.06, 8), mats.edge);
    cap.position.set(x, 0.92, z);
    cap.castShadow = true;
    root.add(cap);
    if (colliders) {
      colliders.push({
        minX: x - 0.18,
        maxX: x + 0.18,
        minZ: z - 0.18,
        maxZ: z + 0.18,
      });
    }
  }
}

function addGapFillers(root, mats) {
  // Tight dirt slivers between sidewalks and solid walls on the south and west faces.
  const strips = [
    { x0: -30.55, x1: -19.55, z0: -24.88, z1: -24.56 },
    { x0: -14.9, x1: -7.45, z0: -24.88, z1: -24.56 },
    { x0: 7.4, x1: 8.125, z0: -24.88, z1: -24.56 },
    { x0: 11.525, x1: 12.25, z0: -24.88, z1: -24.56 },
    { x0: -30.88, x1: -30.56, z0: -24.5, z1: -14.2 },
    { x0: -30.88, x1: -30.56, z0: 11.75, z1: 21.75 },
  ];
  for (const s of strips) {
    const w = s.x1 - s.x0;
    const d = s.z1 - s.z0;
    if (w < 0.08 || d < 0.08) continue;
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, 0.045, d), mats.apron);
    mesh.position.set((s.x0 + s.x1) / 2, 0.04, (s.z0 + s.z1) / 2);
    mesh.receiveShadow = true;
    root.add(mesh);
  }
}

function makeMaterials() {
  return {
    apron: new THREE.MeshStandardMaterial({
      color: 0xb9a890,
      roughness: 0.9,
      metalness: 0.03,
    }),
    runner: new THREE.MeshStandardMaterial({
      color: 0x8a6a48,
      roughness: 0.82,
      metalness: 0.06,
    }),
    edge: new THREE.MeshStandardMaterial({
      color: 0x7a6240,
      roughness: 0.48,
      metalness: 0.45,
    }),
    post: new THREE.MeshStandardMaterial({
      color: 0xa89f8c,
      roughness: 0.86,
      metalness: 0.04,
    }),
  };
}
