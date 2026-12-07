import * as THREE from "three";
import { addLandmark } from "./landmark.js?v=landmark1";
import { addStreetDetails, blocksDoor } from "./street-details.js?v=aprons1";

// First original block roads, sidewalks, and street furniture.
// Routed around the building footprints in js/buildings.js (CLUSTER).
// Not a city map. Street furniture gets simple AABB colliders; driving and camera are unchanged.

const Y_ROAD = 0.028;
const Y_MARK = 0.044;
const Y_CURB = 0.07;
const Y_WALK = 0.036;
const MAIN_W = 9.2;
const ALLEY_W = 5.2;
const EDGE = 0.22;
const DASH_W = 0.14;
const STOP_W = 0.42;
const WALK_W = 2.2;
const WALK_GAP = 0.31;
const TILE = 2.0;

// Same CLUSTER footprints as js/buildings.js, plus a little margin so walks stay off the walls.
const FOOTS = [
  boxOf(14.55, 10.9, 12.05, 11.65, 0.55),
  boxOf(24.33, 6.78, 5.25, 5.25, 0.55),
  boxOf(18.9, 28.35, 21.2, 9.8, 0.55),
  boxOf(24.0, 37.22, 8.1, 7.05, 0.55),
  boxOf(-14.7, 10.75, 11.7, 10.9, 0.55),
  boxOf(-16.85, 19.45, 8.2, 7.5, 0.55),
  boxOf(-16.35, 34.4, 14.6, 7.7, 0.55),
  boxOf(-27.6, 34.4, 6.2, 6.2, 0.45),
  boxOf(20.2, -21.0, 15.2, 8.8, 0.55),
];

const SPAWN = boxOf(0, -4.5, 16, 17, 0);

function boxOf(x, z, w, d, pad) {
  return {
    minX: x - w / 2 - pad,
    maxX: x + w / 2 + pad,
    minZ: z - d / 2 - pad,
    maxZ: z + d / 2 + pad,
  };
}

function overlaps(a, b) {
  return a.minX < b.maxX && a.maxX > b.minX && a.minZ < b.maxZ && a.maxZ > b.minZ;
}

function hitsFoot(box) {
  for (let i = 0; i < FOOTS.length; i += 1) {
    if (overlaps(box, FOOTS[i])) return true;
  }
  return false;
}

function inSpawn(box) {
  return overlaps(box, SPAWN);
}

export function addRoads(group, colliders) {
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

  const junctions = [
    [0, midZ],
    [0, northZ],
    [0, southZ],
    [eastX, midZ],
    [westX, midZ],
    [eastX, northZ],
    [westX, northZ],
    [eastX, southZ],
    [westX, southZ],
    [0, eastAlleyZ, ALLEY_W],
    [eastX, eastAlleyZ, ALLEY_W],
    [0, westAlleyZ, ALLEY_W],
    [westX, westAlleyZ, ALLEY_W],
  ];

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

  const links = [];

  function trackZ(x, z0, z1, width, opt) {
    linkZ(roads, mats, x, z0, z1, width, opt);
    links.push({ axis: "z", x, z0, z1, width, opt: opt || {} });
  }

  function trackX(x0, x1, z, width, opt) {
    linkX(roads, mats, x0, x1, z, width, opt);
    links.push({ axis: "x", x0, x1, z, width, opt: opt || {} });
  }

  // North–south spine through spawn, split around junctions.
  trackZ(0, midZ + half, eastAlleyZ - alleyHalf, MAIN_W, { stops: "both" });
  trackZ(0, eastAlleyZ + alleyHalf, westAlleyZ - alleyHalf, MAIN_W, { marks: false });
  trackZ(0, westAlleyZ + alleyHalf, northZ - half, MAIN_W, { stops: "both" });
  trackZ(0, southZ + half, midZ - half, MAIN_W, { stops: "both" });

  // East and west avenues.
  trackZ(eastX, midZ + half, eastAlleyZ - alleyHalf, MAIN_W, { stops: "both" });
  trackZ(eastX, eastAlleyZ + alleyHalf, northZ - half, MAIN_W, { stops: "both" });
  trackZ(eastX, southZ + half, midZ - half, MAIN_W, { stops: "both" });
  trackZ(westX, midZ + half, westAlleyZ - alleyHalf, MAIN_W, { stops: "both" });
  trackZ(westX, westAlleyZ + alleyHalf, northZ - half, MAIN_W, { stops: "both" });
  trackZ(westX, southZ + half, midZ - half, MAIN_W, { stops: "both" });

  // East–west streets around the first block.
  trackX(westX + half, 0 - half, midZ, MAIN_W, { stops: "both" });
  trackX(0 + half, eastX - half, midZ, MAIN_W, { stops: "both" });
  trackX(westX + half, 0 - half, northZ, MAIN_W, { stops: "both" });
  trackX(0 + half, eastX - half, northZ, MAIN_W, { stops: "both" });
  trackX(westX + half, 0 - half, southZ, MAIN_W, { stops: "both" });
  trackX(0 + half, eastX - half, southZ, MAIN_W, { stops: "both" });

  // Narrow mid-block alleys, offset so they thread the gaps between buildings.
  trackX(0 + half, eastX - half, eastAlleyZ, ALLEY_W, { stops: "both", alley: true });
  trackX(westX + half, 0 - half, westAlleyZ, ALLEY_W, { stops: "both", alley: true });

  // Short stubs past the loop, still inside the lot, so the streets do not dead-end.
  trackZ(0, northZ + half, 62, MAIN_W, { stops: "start" });
  trackZ(0, -55, southZ - half, MAIN_W, { stops: "end" });
  trackX(eastX + half, 58, midZ, MAIN_W, { stops: "start" });
  trackX(-60, westX - half, midZ, MAIN_W, { stops: "end" });

  const tiles = [];
  for (const link of links) {
    addCrosswalk(roads, mats, link);
    addSidewalks(roads, mats, link, tiles);
  }
  for (const [x, z, depth] of junctions) {
    addCornerWalks(roads, mats, x, z, depth || MAIN_W, tiles);
  }

  addStreetProps(roads, mats, tiles, colliders);
  addStreetDetails(roads, colliders);
  addLandmark(roads, colliders);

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

function addCrosswalk(roads, mats, link) {
  if (!link.opt.stops) return;
  const width = link.width;
  const span = Math.max(3.2, width - 0.7);
  const stripe = 0.38;
  const gap = 0.32;
  const count = 6;
  const total = count * stripe + (count - 1) * gap;
  const start = -total / 2;

  function stripes(cx, cz, alongX) {
    for (let i = 0; i < count; i += 1) {
      const o = start + i * (stripe + gap) + stripe / 2;
      if (alongX) line(roads, mats.dash, cx, cz + o, 2.2, stripe);
      else line(roads, mats.dash, cx + o, cz, stripe, 2.2);
    }
  }

  if (link.axis === "x") {
    const a = Math.min(link.x0, link.x1);
    const b = Math.max(link.x0, link.x1);
    if (link.opt.stops === "both" || link.opt.stops === "start") stripes(a + 1.55, link.z, true);
    if (link.opt.stops === "both" || link.opt.stops === "end") stripes(b - 1.55, link.z, true);
  } else {
    const a = Math.min(link.z0, link.z1);
    const b = Math.max(link.z0, link.z1);
    if (link.opt.stops === "both" || link.opt.stops === "start") stripes(link.x, a + 1.55, false);
    if (link.opt.stops === "both" || link.opt.stops === "end") stripes(link.x, b - 1.55, false);
  }
}

function addSidewalks(roads, mats, link, tiles) {
  const walk = link.opt.alley ? 1.8 : WALK_W;
  const offset = link.width / 2 + WALK_GAP + walk / 2;
  if (link.axis === "x") {
    const a = Math.min(link.x0, link.x1);
    const b = Math.max(link.x0, link.x1);
    const len = b - a;
    if (len < 0.8) return;
    const x = (a + b) / 2;
    layWalk(roads, mats, tiles, x, link.z - offset, len, walk, "x");
    layWalk(roads, mats, tiles, x, link.z + offset, len, walk, "x");
  } else {
    const a = Math.min(link.z0, link.z1);
    const b = Math.max(link.z0, link.z1);
    const len = b - a;
    if (len < 0.8) return;
    const z = (a + b) / 2;
    layWalk(roads, mats, tiles, link.x - offset, z, walk, len, "z");
    layWalk(roads, mats, tiles, link.x + offset, z, walk, len, "z");
  }
}

function addCornerWalks(roads, mats, x, z, roadDepth, tiles) {
  const walk = roadDepth < MAIN_W - 0.2 ? 1.8 : WALK_W;
  const halfW = MAIN_W / 2;
  const halfD = (roadDepth || MAIN_W) / 2;
  const ox = halfW + WALK_GAP + walk / 2;
  const oz = halfD + WALK_GAP + walk / 2;
  const signs = [
    [-1, -1],
    [-1, 1],
    [1, -1],
    [1, 1],
  ];
  for (const [sx, sz] of signs) {
    layWalk(roads, mats, tiles, x + sx * ox, z + sz * oz, walk, walk, "x");
  }
}

function layWalk(roads, mats, tiles, x, z, w, d, axis) {
  const box = boxOf(x, z, w, d, 0);
  if (!hitsFoot(box)) {
    walkMesh(roads, mats, x, z, w, d);
    tiles.push({ x, z, w, d, axis, box });
    return;
  }
  const long = axis === "x" ? w : d;
  if (long < TILE + 0.2) return;
  const count = Math.max(1, Math.round(long / TILE));
  const step = long / count;
  for (let i = 0; i < count; i += 1) {
    const shift = -long / 2 + step / 2 + i * step;
    const tx = axis === "x" ? x + shift : x;
    const tz = axis === "z" ? z + shift : z;
    const tw = axis === "x" ? step - 0.02 : w;
    const td = axis === "z" ? step - 0.02 : d;
    const tbox = boxOf(tx, tz, tw, td, 0);
    if (hitsFoot(tbox)) continue;
    walkMesh(roads, mats, tx, tz, tw, td);
    tiles.push({ x: tx, z: tz, w: tw, d: td, axis, box: tbox });
  }
}

function walkMesh(roads, mats, x, z, w, d) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, 0.05, d), mats.walk);
  mesh.position.set(x, Y_WALK, z);
  mesh.receiveShadow = true;
  mesh.castShadow = false;
  roads.add(mesh);
}

function addStreetProps(roads, mats, tiles, colliders) {
  const used = [];

  function free(x, z, r, alsoSpawn) {
    const box = boxOf(x, z, r * 2, r * 2, 0);
    if (hitsFoot(box)) return false;
    if (blocksDoor(box)) return false;
    if (alsoSpawn && inSpawn(box)) return false;
    for (const u of used) {
      if (Math.hypot(u.x - x, u.z - z) < u.r + r) return false;
    }
    return true;
  }

  function claim(x, z, r) {
    used.push({ x, z, r });
  }

  const lampTiles = tiles
    .filter((t) => Math.max(t.w, t.d) >= 1.2 && !inSpawn(t.box))
    .sort((a, b) => a.z - b.z || a.x - b.x);

  let since = 99;
  let lamps = 0;
  for (const tile of lampTiles) {
    since += Math.max(tile.w, tile.d);
    if (since < 14 || lamps >= 14) continue;
    if (!free(tile.x, tile.z, 1.1, true)) continue;
    addLamp(roads, mats, tile.x, tile.z, colliders);
    claim(tile.x, tile.z, 1.4);
    since = 0;
    lamps += 1;
  }

  let props = 0;
  for (const tile of tiles) {
    if (props >= 22) break;
    if (Math.min(tile.w, tile.d) < 1.15) continue;
    if (!free(tile.x, tile.z, 1.15, true)) continue;
    const kind = props % 5;
    if (kind === 0 || kind === 3) addBench(roads, mats, tile.x, tile.z, tile.axis, colliders);
    else if (kind === 1) addPlanter(roads, mats, tile.x, tile.z, tile.axis, colliders);
    else if (kind === 2) addBin(roads, mats, tile.x, tile.z, colliders);
    else addBollard(roads, mats, tile.x, tile.z, colliders);
    claim(tile.x, tile.z, 1.2);
    props += 1;
  }
}

function addCollider(colliders, x, z, w, d) {
  if (!colliders) return;
  colliders.push(boxOf(x, z, w, d, 0));
}

function addLamp(roads, mats, x, z, colliders) {
  const root = new THREE.Group();
  root.position.set(x, 0, z);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 5.1, 8), mats.metal);
  pole.position.y = 2.55;
  pole.castShadow = true;
  pole.receiveShadow = true;
  root.add(pole);
  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.07, 0.07), mats.metal);
  arm.position.set(0.35, 5.05, 0);
  arm.castShadow = true;
  root.add(arm);
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.12, 0.26), mats.lamp);
  head.position.set(0.68, 4.96, 0);
  head.castShadow = true;
  root.add(head);
  const light = new THREE.PointLight(0xffd4a0, 3.6, 18, 2);
  light.position.set(0.68, 4.82, 0);
  light.castShadow = false;
  root.add(light);
  roads.add(root);
  addCollider(colliders, x, z, 0.4, 0.4);
}

function addBench(roads, mats, x, z, axis, colliders) {
  const root = new THREE.Group();
  root.position.set(x, 0, z);
  if (axis === "z") root.rotation.y = Math.PI / 2;
  const seat = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.08, 0.42), mats.wood);
  seat.position.y = 0.48;
  seat.castShadow = true;
  seat.receiveShadow = true;
  root.add(seat);
  const back = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.42, 0.07), mats.wood);
  back.position.set(0, 0.72, -0.18);
  back.castShadow = true;
  root.add(back);
  for (const sx of [-0.52, 0.52]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.46, 0.36), mats.metal);
    leg.position.set(sx, 0.23, 0);
    leg.castShadow = true;
    root.add(leg);
  }
  roads.add(root);
  addCollider(colliders, x, z, axis === "z" ? 0.5 : 1.4, axis === "z" ? 1.4 : 0.5);
}

function addPlanter(roads, mats, x, z, axis, colliders) {
  const root = new THREE.Group();
  root.position.set(x, 0, z);
  if (axis === "z") root.rotation.y = Math.PI / 2;
  const box = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.42, 0.52), mats.planter);
  box.position.y = 0.25;
  box.castShadow = true;
  box.receiveShadow = true;
  root.add(box);
  const soil = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.06, 0.36), mats.soil);
  soil.position.y = 0.47;
  root.add(soil);
  const bush = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), mats.bush);
  bush.position.set(0, 0.68, 0);
  bush.castShadow = true;
  root.add(bush);
  const bush2 = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 6), mats.bush);
  bush2.position.set(0.22, 0.6, 0.02);
  root.add(bush2);
  roads.add(root);
  addCollider(colliders, x, z, axis === "z" ? 0.6 : 1.1, axis === "z" ? 1.1 : 0.6);
}

function addBin(roads, mats, x, z, colliders) {
  const root = new THREE.Group();
  root.position.set(x, 0, z);
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.22, 0.7, 10), mats.bin);
  body.position.y = 0.39;
  body.castShadow = true;
  body.receiveShadow = true;
  root.add(body);
  const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.05, 10), mats.metal);
  lid.position.y = 0.76;
  root.add(lid);
  roads.add(root);
  addCollider(colliders, x, z, 0.5, 0.5);
}

function addBollard(roads, mats, x, z, colliders) {
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.72, 8), mats.curb);
  post.position.set(x, 0.4, z);
  post.castShadow = true;
  post.receiveShadow = true;
  roads.add(post);
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.05, 8), mats.metal);
  cap.position.set(x, 0.76, z);
  roads.add(cap);
  addCollider(colliders, x, z, 0.32, 0.32);
}

function makeMaterials() {
  const asphaltMap = makeAsphaltTexture();
  const asphalt = new THREE.MeshStandardMaterial({
    map: asphaltMap,
    color: 0xb0aaa2,
    roughness: 0.94,
    metalness: 0.03,
  });
  const dash = new THREE.MeshStandardMaterial({
    color: 0xe8dcc0,
    roughness: 0.72,
    metalness: 0.02,
  });
  const edge = new THREE.MeshStandardMaterial({
    color: 0xddd0b4,
    roughness: 0.78,
    metalness: 0.02,
  });
  const curb = new THREE.MeshStandardMaterial({
    color: 0x5a544c,
    roughness: 0.9,
    metalness: 0.04,
  });
  const walkMap = makeWalkTexture();
  const walk = new THREE.MeshStandardMaterial({
    map: walkMap,
    color: 0xc9c2b4,
    roughness: 0.92,
    metalness: 0.02,
  });
  const metal = new THREE.MeshStandardMaterial({
    color: 0x4a4d52,
    roughness: 0.45,
    metalness: 0.55,
  });
  const lamp = new THREE.MeshStandardMaterial({
    color: 0xffe3b0,
    emissive: 0xffc878,
    emissiveIntensity: 1.4,
    roughness: 0.35,
    metalness: 0.1,
  });
  const wood = new THREE.MeshStandardMaterial({
    color: 0x7a5a38,
    roughness: 0.86,
    metalness: 0.02,
  });
  const planter = new THREE.MeshStandardMaterial({
    color: 0x8a7a68,
    roughness: 0.88,
    metalness: 0.03,
  });
  const soil = new THREE.MeshStandardMaterial({
    color: 0x3a2c22,
    roughness: 1,
    metalness: 0,
  });
  const bush = new THREE.MeshStandardMaterial({
    color: 0x4f6a3e,
    roughness: 0.9,
    metalness: 0,
  });
  const bin = new THREE.MeshStandardMaterial({
    color: 0x3d4146,
    roughness: 0.55,
    metalness: 0.2,
  });
  return { asphalt, dash, edge, curb, walk, metal, lamp, wood, planter, soil, bush, bin };
}

function makeAsphaltTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#2c2b28";
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 1400; i += 1) {
    const shade = 40 + Math.floor(Math.random() * 22);
    ctx.fillStyle = `rgb(${shade},${shade - 1},${shade - 3})`;
    ctx.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
  }
  ctx.strokeStyle = "rgba(120, 114, 104, 0.18)";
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

function makeWalkTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#c4bdae";
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = "rgba(90, 84, 74, 0.22)";
  ctx.lineWidth = 1;
  for (let i = 0; i <= 8; i += 1) {
    const p = (i / 8) * 256;
    ctx.beginPath();
    ctx.moveTo(p, 0);
    ctx.lineTo(p, 256);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, p);
    ctx.lineTo(256, p);
    ctx.stroke();
  }
  for (let i = 0; i < 500; i += 1) {
    const shade = 170 + Math.floor(Math.random() * 28);
    ctx.fillStyle = `rgb(${shade},${shade - 6},${shade - 16})`;
    ctx.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.repeat.set(4, 4);
  return tex;
}
