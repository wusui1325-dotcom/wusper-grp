import * as THREE from "three";

// First original block roads. Axis-aligned streets routed around the
// building footprints in js/buildings.js (CLUSTER). Not a city map.
// Visual only: no new colliders, no driving or camera changes.

const Y_ROAD = 0.028;
const Y_MARK = 0.044;
const Y_CURB = 0.07;
const MAIN_W = 9.2;
const ALLEY_W = 5.2;
const EDGE = 0.22;
const DASH_W = 0.14;
const STOP_W = 0.42;

export function addRoads(group) {
  const mats = makeMaterials();
  const roads = new THREE.Group();
  roads.name = "roads";

  // Spawn cross is shifted slightly south so the east arm clears the stair tower.
  const midZ = -1.1;
  const northZ = 46;
  const southZ = -32;
  const eastX = 36;
  const westX = -38;
  const eastAlleyZ = 20.15;
  const westAlleyZ = 26.8;
  const half = MAIN_W / 2;
  const alleyHalf = ALLEY_W / 2;

  pad(roads, mats, 0, midZ, MAIN_W, MAIN_W);
  pad(roads, mats, 0, northZ, MAIN_W, MAIN_W);
  pad(roads, mats, 0, southZ, MAIN_W, MAIN_W);
  pad(roads, mats, eastX, midZ, MAIN_W, MAIN_W);
  pad(roads, mats, westX, midZ, MAIN_W, MAIN_W);
  pad(roads, mats, eastX, northZ, MAIN_W, MAIN_W);
  pad(roads, mats, westX, northZ, MAIN_W, MAIN_W);
  pad(roads, mats, eastX, southZ, MAIN_W, MAIN_W);
  pad(roads, mats, westX, southZ, MAIN_W, MAIN_W);
  pad(roads, mats, 0, eastAlleyZ, MAIN_W, ALLEY_W);
  pad(roads, mats, eastX, eastAlleyZ, MAIN_W, ALLEY_W);
  pad(roads, mats, 0, westAlleyZ, MAIN_W, ALLEY_W);
  pad(roads, mats, westX, westAlleyZ, MAIN_W, ALLEY_W);

  // North–south spine through spawn, split around junctions.
  linkZ(roads, mats, 0, midZ + half, eastAlleyZ - alleyHalf, MAIN_W, { stops: "both" });
  linkZ(roads, mats, 0, eastAlleyZ + alleyHalf, westAlleyZ - alleyHalf, MAIN_W, { marks: false });
  linkZ(roads, mats, 0, westAlleyZ + alleyHalf, northZ - half, MAIN_W, { stops: "both" });
  linkZ(roads, mats, 0, southZ + half, midZ - half, MAIN_W, { stops: "both" });

  // East and west avenues.
  linkZ(roads, mats, eastX, midZ + half, eastAlleyZ - alleyHalf, MAIN_W, { stops: "both" });
  linkZ(roads, mats, eastX, eastAlleyZ + alleyHalf, northZ - half, MAIN_W, { stops: "both" });
  linkZ(roads, mats, eastX, southZ + half, midZ - half, MAIN_W, { stops: "both" });
  linkZ(roads, mats, westX, midZ + half, westAlleyZ - alleyHalf, MAIN_W, { stops: "both" });
  linkZ(roads, mats, westX, westAlleyZ + alleyHalf, northZ - half, MAIN_W, { stops: "both" });
  linkZ(roads, mats, westX, southZ + half, midZ - half, MAIN_W, { stops: "both" });

  // East–west streets around the first block.
  linkX(roads, mats, westX + half, 0 - half, midZ, MAIN_W, { stops: "both" });
  linkX(roads, mats, 0 + half, eastX - half, midZ, MAIN_W, { stops: "both" });
  linkX(roads, mats, westX + half, 0 - half, northZ, MAIN_W, { stops: "both" });
  linkX(roads, mats, 0 + half, eastX - half, northZ, MAIN_W, { stops: "both" });
  linkX(roads, mats, westX + half, 0 - half, southZ, MAIN_W, { stops: "both" });
  linkX(roads, mats, 0 + half, eastX - half, southZ, MAIN_W, { stops: "both" });

  // Narrow mid-block alleys, offset so they thread the gaps between buildings.
  linkX(roads, mats, 0 + half, eastX - half, eastAlleyZ, ALLEY_W, { stops: "both", alley: true });
  linkX(roads, mats, westX + half, 0 - half, westAlleyZ, ALLEY_W, { stops: "both", alley: true });

  // Short stubs past the loop, still inside the lot, so the streets do not dead-end.
  linkZ(roads, mats, 0, northZ + half, 62, MAIN_W, { stops: "start" });
  linkZ(roads, mats, 0, -55, southZ - half, MAIN_W, { stops: "end" });
  linkX(roads, mats, eastX + half, 58, midZ, MAIN_W, { stops: "start" });
  linkX(roads, mats, -60, westX - half, midZ, MAIN_W, { stops: "end" });

  group.add(roads);
}

function pad(roads, mats, x, z, w, d) {
  asphalt(roads, mats, x, z, w, d);
}

function linkX(roads, mats, x0, x1, z, width, opt = {}) {
  const a = Math.min(x0, x1);
  const b = Math.max(x0, x1);
  const len = b - a;
  if (len < 0.25) return;
  const x = (a + b) / 2;
  asphalt(roads, mats, x, z, len, width);
  edgesX(roads, mats, x, z, len, width);
  if (opt.marks !== false && len > 3.2) {
    dashesX(roads, mats, a, b, z, width);
  }
  if (opt.stops === "both" || opt.stops === "start") {
    stopX(roads, mats, a + 0.55, z, width, 1);
  }
  if (opt.stops === "both" || opt.stops === "end") {
    stopX(roads, mats, b - 0.55, z, width, 1);
  }
  curbsX(roads, mats, x, z, len, width);
}

function linkZ(roads, mats, x, z0, z1, width, opt = {}) {
  const a = Math.min(z0, z1);
  const b = Math.max(z0, z1);
  const len = b - a;
  if (len < 0.25) return;
  const z = (a + b) / 2;
  asphalt(roads, mats, x, z, width, len);
  edgesZ(roads, mats, x, z, len, width);
  if (opt.marks !== false && len > 3.2) {
    dashesZ(roads, mats, a, b, x, width);
  }
  if (opt.stops === "both" || opt.stops === "start") {
    stopZ(roads, mats, x, a + 0.55, width, 1);
  }
  if (opt.stops === "end") {
    stopZ(roads, mats, x, b - 0.55, width, 1);
  }
  if (opt.stops === "both") {
    stopZ(roads, mats, x, b - 0.55, width, 1);
  }
  curbsZ(roads, mats, x, z, len, width);
}

function asphalt(roads, mats, x, z, w, d) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, 0.04, d), mats.asphalt);
  mesh.position.set(x, Y_ROAD, z);
  mesh.receiveShadow = true;
  mesh.castShadow = false;
  roads.add(mesh);
}

function edgesX(roads, mats, x, z, len, width) {
  const inset = width / 2 - EDGE;
  line(roads, mats.edge, x, z - inset, len, 0.1);
  line(roads, mats.edge, x, z + inset, len, 0.1);
}

function edgesZ(roads, mats, x, z, len, width) {
  const inset = width / 2 - EDGE;
  line(roads, mats.edge, x - inset, z, 0.1, len);
  line(roads, mats.edge, x + inset, z, 0.1, len);
}

function dashesX(roads, mats, x0, x1, z, width) {
  const start = x0 + 1.4;
  const end = x1 - 1.4;
  if (end - start < 1.2) return;
  const dash = 2.4;
  const gap = 1.8;
  for (let x = start; x + dash <= end; x += dash + gap) {
    line(roads, mats.dash, x + dash / 2, z, dash, DASH_W);
  }
}

function dashesZ(roads, mats, z0, z1, x, width) {
  const start = z0 + 1.4;
  const end = z1 - 1.4;
  if (end - start < 1.2) return;
  const dash = 2.4;
  const gap = 1.8;
  for (let z = start; z + dash <= end; z += dash + gap) {
    line(roads, mats.dash, x, z + dash / 2, DASH_W, dash);
  }
}

function stopX(roads, mats, x, z, width, _dir) {
  const span = Math.max(2.2, width - 1.15);
  line(roads, mats.dash, x, z, STOP_W, span);
}

function stopZ(roads, mats, x, z, width, _dir) {
  const span = Math.max(2.2, width - 1.15);
  line(roads, mats.dash, x, z, span, STOP_W);
}

function curbsX(roads, mats, x, z, len, width) {
  const side = width / 2 + 0.16;
  curb(roads, mats, x, z - side, len, 0.3);
  curb(roads, mats, x, z + side, len, 0.3);
}

function curbsZ(roads, mats, x, z, len, width) {
  const side = width / 2 + 0.16;
  curb(roads, mats, x - side, z, 0.3, len);
  curb(roads, mats, x + side, z, 0.3, len);
}

function line(roads, mat, x, z, w, d) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, 0.012, d), mat);
  mesh.position.set(x, Y_MARK, z);
  mesh.receiveShadow = true;
  roads.add(mesh);
}

function curb(roads, mats, x, z, w, d) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, 0.16, d), mats.curb);
  mesh.position.set(x, Y_CURB, z);
  mesh.receiveShadow = true;
  mesh.castShadow = false;
  roads.add(mesh);
}

function makeMaterials() {
  const asphaltMap = makeAsphaltTexture();
  const asphalt = new THREE.MeshStandardMaterial({
    map: asphaltMap,
    color: 0x9a9690,
    roughness: 0.94,
    metalness: 0.03,
  });
  asphalt.map.repeat.set(1, 1);
  const dash = new THREE.MeshStandardMaterial({
    color: 0xd9c9a8,
    roughness: 0.72,
    metalness: 0.02,
  });
  const edge = new THREE.MeshStandardMaterial({
    color: 0xcbbca0,
    roughness: 0.78,
    metalness: 0.02,
  });
  const curb = new THREE.MeshStandardMaterial({
    color: 0x3a3630,
    roughness: 0.9,
    metalness: 0.04,
  });
  return { asphalt, dash, edge, curb };
}

function makeAsphaltTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#1c1b19";
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 1400; i += 1) {
    const shade = 22 + Math.floor(Math.random() * 18);
    ctx.fillStyle = `rgb(${shade},${shade - 1},${shade - 3})`;
    ctx.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
  }
  ctx.strokeStyle = "rgba(90, 86, 80, 0.16)";
  ctx.lineWidth = 1;
  for (let y = 16; y < 256; y += 42) {
    ctx.beginPath();
    ctx.moveTo(0, y + Math.random() * 2);
    ctx.lineTo(256, y + Math.random() * 3);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.repeat.set(8, 8);
  return tex;
}
