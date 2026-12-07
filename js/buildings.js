import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { addEnterableBlock } from "./enterable.js?v=cffeb0d";

const BASE_Y = 0.04;

// Ground plans for the first block. The lane through spawn (|x| < 8, z > -12)
// stays empty so the existing chase camera is not born inside a wall.
const CLUSTER = {
  house: { x: 14.55, z: 10.9, w: 12.05, d: 11.65 },
  tower: { x: 24.33, z: 6.78, w: 5.25, d: 5.25 },
  shop: { x: 18.9, z: 28.35, w: 21.2, d: 9.8 },
  kiln: { x: 24.0, z: 37.22, w: 8.1, d: 7.05 },
  loft: { x: -14.7, z: 10.75, w: 11.7, d: 10.9 },
  wing: { x: -16.85, z: 19.45, w: 8.2, d: 7.5 },
  shed: { x: -16.35, z: 34.4, w: 14.6, d: 7.7 },
  tank: { x: -27.6, z: 34.4, r: 3.0 },
  hall: { x: 20.2, z: -21.0, w: 15.2, d: 8.8 },
};

export function addBuildings(group, colliders) {
  const mats = createMaterials();
  const buildings = [
    ["corner-house", addCornerHouse],
    ["stair-tower", addStairTower],
    ["workshop", addWorkshop],
    ["kiln", addKiln],
    ["loft", addLoft],
    ["loft-wing", addLoftWing],
    ["yard-shed", addYardShed],
    ["cistern", addCistern],
    ["boiler-hall", addBoilerHall],
  ];
  for (const [name, build] of buildings) {
    const b = createBuilder(group, colliders, name);
    build(b, mats);
    commit(b);
  }
  addEnterableBlock(group, colliders);
  warnIfBlocksSpawn(colliders);
}

function createBuilder(group, colliders, name) {
  return {
    group,
    colliders,
    name,
    parts: new Map(),
    add(mat, geo, cast = true) {
      const key = `${mat.uuid}:${cast ? 1 : 0}`;
      let bucket = this.parts.get(key);
      if (!bucket) {
        bucket = { mat, cast, geos: [] };
        this.parts.set(key, bucket);
      }
      bucket.geos.push(geo);
    },
  };
}

function commit(b) {
  for (const bucket of b.parts.values()) {
    const geos = bucket.geos.map((geo) => standardize(geo));
    const merged = geos.length === 1 ? geos[0] : mergeGeometries(geos, false);
    const list = merged ? [merged] : geos;
    if (merged && geos.length > 1) geos.forEach((geo) => geo.dispose());
    for (const geo of list) {
      geo.computeBoundingSphere();
      const mesh = new THREE.Mesh(geo, bucket.mat);
      mesh.name = b.name;
      mesh.castShadow = bucket.cast;
      mesh.receiveShadow = true;
      b.group.add(mesh);
    }
  }
  b.parts.clear();
}

function standardize(geo) {
  const keep = new Set(["position", "normal", "uv"]);
  for (const name of Object.keys(geo.attributes)) {
    if (!keep.has(name)) geo.deleteAttribute(name);
  }
  if (!geo.getAttribute("normal")) geo.computeVertexNormals();
  if (!geo.getAttribute("uv")) {
    const count = geo.getAttribute("position").count;
    geo.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array(count * 2), 2));
  }
  if (!geo.getIndex()) {
    const count = geo.getAttribute("position").count;
    const idx = new Uint32Array(count);
    for (let i = 0; i < count; i += 1) idx[i] = i;
    geo.setIndex(new THREE.BufferAttribute(idx, 1));
  }
  return geo;
}

function footprint(b, x, z, w, d) {
  b.colliders.push({
    minX: x - w / 2,
    maxX: x + w / 2,
    minZ: z - d / 2,
    maxZ: z + d / 2,
  });
}

function warnIfBlocksSpawn(colliders) {
  const pad = { minX: -2.6, maxX: 2.6, minZ: -12.5, maxZ: 3.6 };
  for (const box of colliders) {
    const hit =
      box.minX < pad.maxX &&
      box.maxX > pad.minX &&
      box.minZ < pad.maxZ &&
      box.maxZ > pad.minZ;
    if (hit) console.warn("building footprint overlaps the spawn lane", box);
  }
}

function addPrism(b, mat, x, y0, z, w, h, d, opt = {}) {
  if (w <= 0.001 || h <= 0.001 || d <= 0.001) return;
  const tile = opt.tile ?? mat.userData.tile ?? 1;
  const geo = new THREE.BoxGeometry(w, h, d);
  scaleBoxUv(geo, w, h, d, tile);
  geo.translate(x, BASE_Y + y0 + h / 2, z);
  b.add(mat, geo, opt.cast !== false);
}

function scaleBoxUv(geo, w, h, d, tile) {
  const uv = geo.attributes.uv;
  if (!uv || uv.count !== 24) return;
  const dimsU = [d, d, w, w, w, w];
  const dimsV = [h, h, d, d, h, h];
  const s = 1 / tile;
  for (let f = 0; f < 6; f += 1) {
    for (let i = 0; i < 4; i += 1) {
      const idx = f * 4 + i;
      uv.setXY(idx, uv.getX(idx) * dimsU[f] * s, uv.getY(idx) * dimsV[f] * s);
    }
  }
  uv.needsUpdate = true;
}

function addFaceBox(b, mat, face, wall, u, yCenter, sizeU, sizeY, sizeOut, outCenter, opt) {
  const y0 = yCenter - sizeY / 2;
  if (face === "s") addPrism(b, mat, u, y0, wall - outCenter, sizeU, sizeY, sizeOut, opt);
  else if (face === "n") addPrism(b, mat, u, y0, wall + outCenter, sizeU, sizeY, sizeOut, opt);
  else if (face === "w") addPrism(b, mat, wall - outCenter, y0, u, sizeOut, sizeY, sizeU, opt);
  else addPrism(b, mat, wall + outCenter, y0, u, sizeOut, sizeY, sizeU, opt);
}

function addWindow(b, mats, spec) {
  const { face, wall, u, y, w, h, lite = false } = spec;
  const frame = lite ? 0.055 : 0.08;
  const depth = lite ? 0.05 : 0.075;
  addFaceBox(b, mats.glass, face, wall, u, y, w, h, 0.02, 0.028, { cast: false });
  addFaceBox(b, mats.trim, face, wall, u - (w / 2 + frame / 2), y, frame, h + frame * 2, depth, depth / 2);
  addFaceBox(b, mats.trim, face, wall, u + (w / 2 + frame / 2), y, frame, h + frame * 2, depth, depth / 2);
  addFaceBox(b, mats.trim, face, wall, u, y + h / 2 + frame / 2, w, frame, depth, depth / 2);
  addFaceBox(b, mats.trim, face, wall, u, y - h / 2 - frame / 2, w, frame, depth, depth / 2);
  const sillOut = lite ? 0.09 : 0.16;
  addFaceBox(
    b,
    mats.trim,
    face,
    wall,
    u,
    y - h / 2 - frame - 0.025,
    w + frame * 3,
    0.065,
    sillOut,
    sillOut * 0.55
  );
}

function addWindowRow(b, mats, spec) {
  const count = spec.count;
  const step = count <= 1 ? 0 : (spec.u1 - spec.u0) / (count - 1);
  for (let i = 0; i < count; i += 1) {
    addWindow(b, mats, {
      face: spec.face,
      wall: spec.wall,
      u: spec.u0 + step * i,
      y: spec.y,
      w: spec.w,
      h: spec.h,
      lite: spec.lite,
    });
  }
}

function addDoor(b, mats, spec) {
  const { face, wall, u, y, w, h, loading = false } = spec;
  const frame = loading ? 0.12 : 0.095;
  const depth = loading ? 0.1 : 0.085;
  addFaceBox(b, mats.wood, face, wall, u, y, w, h, 0.05, 0.038, { tile: 0.7 });
  addFaceBox(b, mats.trim, face, wall, u - (w / 2 + frame / 2), y, frame, h + frame * 2, depth, depth / 2);
  addFaceBox(b, mats.trim, face, wall, u + (w / 2 + frame / 2), y, frame, h + frame * 2, depth, depth / 2);
  addFaceBox(b, mats.trim, face, wall, u, y + h / 2 + frame / 2, w, frame, depth, depth / 2);
  addFaceBox(b, mats.trim, face, wall, u, y - h / 2 - frame / 2, w, frame, depth, depth / 2);
  if (loading) {
    addFaceBox(b, mats.trim, face, wall, u, y, 0.09, h * 0.9, 0.032, 0.07);
    addFaceBox(b, mats.trim, face, wall, u, y + h * 0.08, w * 0.84, 0.08, 0.032, 0.07);
  } else {
    addFaceBox(b, mats.trim, face, wall, u, y + h * 0.06, w * 0.72, 0.065, 0.028, 0.062);
  }
}

function addCanopy(b, mat, spec) {
  const { face, wall, u, y, w, depth } = spec;
  addFaceBox(b, mat, face, wall, u, y, w, 0.07, depth, depth / 2 + 0.02);
  const drop = 0.12;
  const side = w * 0.46;
  addFaceBox(b, mat, face, wall, u - side, y - drop / 2 - 0.02, 0.06, drop, depth * 0.4, depth * 0.18);
  addFaceBox(b, mat, face, wall, u + side, y - drop / 2 - 0.02, 0.06, drop, depth * 0.4, depth * 0.18);
}

function addCornerPosts(b, mat, x, z, w, d, y0, h, face, proud) {
  const y = y0 + h / 2;
  const south = z - d / 2;
  const north = z + d / 2;
  const west = x - w / 2;
  const east = x + w / 2;
  addFaceBox(b, mat, "s", south, west + face / 2, y, face, h, proud, proud / 2);
  addFaceBox(b, mat, "s", south, east - face / 2, y, face, h, proud, proud / 2);
  addFaceBox(b, mat, "n", north, west + face / 2, y, face, h, proud, proud / 2);
  addFaceBox(b, mat, "n", north, east - face / 2, y, face, h, proud, proud / 2);
  addFaceBox(b, mat, "w", west, south + face / 2, y, face, h, proud, proud / 2);
  addFaceBox(b, mat, "w", west, north - face / 2, y, face, h, proud, proud / 2);
  addFaceBox(b, mat, "e", east, south + face / 2, y, face, h, proud, proud / 2);
  addFaceBox(b, mat, "e", east, north - face / 2, y, face, h, proud, proud / 2);
}

function addParapet(b, wallMat, copeMat, x, z, w, d, y0, h, thick) {
  addPrism(b, wallMat, x, y0, z - d / 2 + thick / 2, w, h, thick);
  addPrism(b, wallMat, x, y0, z + d / 2 - thick / 2, w, h, thick);
  addPrism(b, wallMat, x - w / 2 + thick / 2, y0, z, thick, h, Math.max(0.02, d - thick * 2));
  addPrism(b, wallMat, x + w / 2 - thick / 2, y0, z, thick, h, Math.max(0.02, d - thick * 2));
  const cope = thick + 0.07;
  const y = y0 + h;
  addPrism(b, copeMat, x, y, z - d / 2 + thick / 2, w + 0.06, 0.065, cope);
  addPrism(b, copeMat, x, y, z + d / 2 - thick / 2, w + 0.06, 0.065, cope);
  addPrism(b, copeMat, x - w / 2 + thick / 2, y, z, cope, 0.065, Math.max(0.02, d - thick * 2));
  addPrism(b, copeMat, x + w / 2 - thick / 2, y, z, cope, 0.065, Math.max(0.02, d - thick * 2));
}

function addGable(b, mat, x, y0, z, length, span, rise) {
  const shape = new THREE.Shape();
  shape.moveTo(-span / 2, 0);
  shape.lineTo(0, rise);
  shape.lineTo(span / 2, 0);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, { depth: length, bevelEnabled: false, curveSegments: 1 });
  geo.translate(0, 0, -length / 2);
  geo.rotateY(Math.PI / 2);
  geo.translate(x, BASE_Y + y0, z);
  b.add(mat, geo, true);
}

function addShedRoof(b, mat, x, y0, z, w, d, hLow, hHigh) {
  const geo = wedgeGeometry(w, d, hLow, hHigh);
  geo.translate(x, BASE_Y + y0, z);
  b.add(mat, geo, true);
}

function wedgeGeometry(w, d, hLow, hHigh) {
  const hw = w / 2;
  const hd = d / 2;
  const p = [
    [-hw, 0, -hd],
    [hw, 0, -hd],
    [hw, 0, hd],
    [-hw, 0, hd],
    [-hw, hLow, -hd],
    [hw, hHigh, -hd],
    [hw, hHigh, hd],
    [-hw, hLow, hd],
  ];
  const faces = [
    [4, 6, 5],
    [4, 7, 6],
    [0, 2, 1],
    [0, 3, 2],
    [0, 4, 1],
    [1, 4, 5],
    [3, 2, 6],
    [3, 6, 7],
    [0, 3, 7],
    [0, 7, 4],
    [1, 5, 6],
    [1, 6, 2],
  ];
  const positions = [];
  for (const face of faces) {
    for (const index of face) positions.push(p[index][0], p[index][1], p[index][2]);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.computeVertexNormals();
  return geo;
}

function addCylinder(b, mat, x, y0, z, radiusTop, radiusBottom, height, opt = {}) {
  const geo = new THREE.CylinderGeometry(radiusTop, radiusBottom, height, opt.segments || 28);
  const circ = Math.PI * (radiusTop + radiusBottom);
  const tile = opt.tile ?? mat.userData.tile ?? 1;
  const uv = geo.attributes.uv;
  for (let i = 0; i < uv.count; i += 1) {
    uv.setXY(i, (uv.getX(i) * circ) / tile, (uv.getY(i) * height) / tile);
  }
  geo.translate(x, BASE_Y + y0 + height / 2, z);
  b.add(mat, geo, opt.cast !== false);
}

function addRing(b, mat, x, y, z, radius, tube) {
  const geo = new THREE.TorusGeometry(radius, tube, 8, 28);
  geo.rotateX(Math.PI / 2);
  geo.translate(x, BASE_Y + y, z);
  b.add(mat, geo, true);
}

function addDome(b, mat, x, y, z, radius) {
  const geo = new THREE.SphereGeometry(radius, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2);
  geo.translate(x, BASE_Y + y, z);
  b.add(mat, geo, true);
}

function addCornerHouse(b, mats) {
  const spec = CLUSTER.house;
  const { x, z, w, d } = spec;
  footprint(b, x, z, w, d);
  const plinthH = 0.3;
  addPrism(b, mats.concrete, x, 0, z, w, plinthH, d);

  const brick = insetBox(spec, 0.26);
  const brickH = 3.2;
  addPrism(b, mats.brick, x, plinthH, z, brick.w, brickH, brick.d);
  addCornerPosts(b, mats.concreteDeep, x, z, brick.w, brick.d, plinthH, brickH, 0.4, 0.07);
  const brickTop = plinthH + brickH;
  addPrism(b, mats.trim, x, brickTop, z, brick.w + 0.14, 0.18, brick.d + 0.14);

  const upper = insetBox(spec, 0.26 + 0.34);
  const upperY = brickTop + 0.18;
  const upperH = 3.02;
  addPrism(b, mats.plaster, x, upperY, z, upper.w, upperH, upper.d);
  const roofY = upperY + upperH;
  addParapet(b, mats.plasterDeep, mats.trim, x, z, upper.w, upper.d, roofY, 0.74, 0.22);
  addPrism(b, mats.roof, x, roofY, z, upper.w - 0.55, 0.14, upper.d - 0.55);

  const doorU = x - 2.15;
  addDoor(b, mats, { face: "s", wall: brick.south, u: doorU, y: plinthH + 1.12, w: 1.28, h: 2.2 });
  addCanopy(b, mats.trim, { face: "s", wall: brick.south, u: doorU, y: plinthH + 2.62, w: 1.9, depth: 0.78 });
  const stoopD = 0.68;
  const stoopZ = spec.z - d / 2 - stoopD / 2;
  footprint(b, doorU, stoopZ, 2.15, stoopD);
  addPrism(b, mats.concrete, doorU, 0, stoopZ, 2.15, 0.16, stoopD);

  addWindow(b, mats, { face: "s", wall: brick.south, u: x - 4.35, y: 1.95, w: 1.08, h: 1.52 });
  addWindow(b, mats, { face: "s", wall: brick.south, u: x + 0.85, y: 1.95, w: 1.08, h: 1.52 });
  addWindow(b, mats, { face: "s", wall: brick.south, u: x + 3.35, y: 1.95, w: 1.08, h: 1.52 });
  addWindowRow(b, mats, {
    face: "s",
    wall: upper.south,
    u0: x - 3.55,
    u1: x + 3.55,
    y: upperY + 1.48,
    count: 4,
    w: 1.02,
    h: 1.48,
  });

  addWindowRow(b, mats, {
    face: "w",
    wall: brick.west,
    u0: z - 3.35,
    u1: z + 3.35,
    y: 1.95,
    count: 3,
    w: 1.12,
    h: 1.52,
  });
  addWindowRow(b, mats, {
    face: "w",
    wall: upper.west,
    u0: z - 3.05,
    u1: z + 3.05,
    y: upperY + 1.48,
    count: 3,
    w: 1.08,
    h: 1.48,
  });
  addWindowRow(b, mats, {
    face: "n",
    wall: brick.north,
    u0: x - 3.2,
    u1: x + 3.2,
    y: 1.95,
    count: 3,
    w: 1.08,
    h: 1.48,
  });
  addWindowRow(b, mats, {
    face: "n",
    wall: upper.north,
    u0: x - 2.9,
    u1: x + 2.9,
    y: upperY + 1.48,
    count: 3,
    w: 1.02,
    h: 1.48,
  });
  addWindow(b, mats, { face: "e", wall: brick.east, u: z - 3.4, y: 1.95, w: 1.02, h: 1.48 });
  addWindow(b, mats, { face: "e", wall: brick.east, u: z + 3.4, y: 1.95, w: 1.02, h: 1.48 });
  addWindow(b, mats, { face: "e", wall: upper.east, u: z - 2.8, y: upperY + 1.48, w: 0.96, h: 1.4 });
  addWindow(b, mats, { face: "e", wall: upper.east, u: z + 2.8, y: upperY + 1.48, w: 0.96, h: 1.4 });

  addPrism(b, mats.metalDark, brick.west + 0.34, plinthH, brick.south - 0.06, 0.07, brickH, 0.07);
  addPrism(b, mats.metalDark, brick.east - 0.34, plinthH, brick.south - 0.06, 0.07, brickH, 0.07);

  const phX = x + 1.7;
  const phZ = z + 1.45;
  addPrism(b, mats.plasterDeep, phX, roofY, phZ, 2.45, 1.85, 2.15);
  addWindow(b, mats, {
    face: "s",
    wall: phZ - 1.075,
    u: phX,
    y: roofY + 1.05,
    w: 0.62,
    h: 0.72,
    lite: true,
  });
  addPrism(b, mats.roof, phX, roofY + 1.85, phZ, 2.7, 0.1, 2.4);
}

function addStairTower(b, mats) {
  const { x, z, w, d } = CLUSTER.tower;
  footprint(b, x, z, w, d);
  const plinthH = 0.28;
  addPrism(b, mats.concrete, x, 0, z, w, plinthH, d);
  const shaft = insetBox(CLUSTER.tower, 0.21);
  const shaftH = 14.5;
  addPrism(b, mats.concrete, x, plinthH, z, shaft.w, shaftH, shaft.d);
  const shaftTop = plinthH + shaftH;
  const ribH = 0.2;
  for (const ry of [3.05, 5.75, 8.45, 11.15, 13.8]) {
    addPrism(b, mats.concreteDeep, x, ry - ribH / 2, z, shaft.w + 0.22, ribH, shaft.d + 0.22);
  }
  addPrism(b, mats.concreteDeep, x, shaftTop - 0.05, z, w + 0.62, 0.7, d + 0.62);
  const capY = shaftTop + 0.65;
  addPrism(b, mats.metalDark, x, capY, z, 2.35, 1.02, 2.35);
  addPrism(b, mats.trim, x, capY + 1.02, z, 2.6, 0.09, 2.6);

  addDoor(b, mats, { face: "s", wall: shaft.south, u: x, y: plinthH + 1.08, w: 1.02, h: 2.1 });
  addCanopy(b, mats.trim, { face: "s", wall: shaft.south, u: x, y: plinthH + 2.58, w: 1.5, depth: 0.52 });

  for (const [y0, y1] of [
    [3.28, 5.52],
    [5.98, 8.22],
    [8.68, 10.92],
    [11.4, 13.55],
  ]) {
    const yc = (y0 + y1) / 2;
    const hh = Math.min(1.5, y1 - y0 - 0.18);
    addWindow(b, mats, { face: "s", wall: shaft.south, u: x, y: yc, w: 0.68, h: hh, lite: true });
    addWindow(b, mats, { face: "e", wall: shaft.east, u: z, y: yc, w: 1.2, h: 0.4, lite: true });
    addWindow(b, mats, { face: "n", wall: shaft.north, u: x, y: yc, w: 0.62, h: Math.min(1.15, hh), lite: true });
  }
}

function addWorkshop(b, mats) {
  const spec = CLUSTER.shop;
  const { x, z, w, d } = spec;
  footprint(b, x, z, w, d);
  const knee = 0.52;
  const wallH = 4.1;
  addPrism(b, mats.concrete, x, 0, z, w, knee, d);
  addPrism(b, mats.metal, x, knee, z, w, wallH, d);
  const wallTop = knee + wallH;
  const south = z - d / 2;
  const north = z + d / 2;
  const west = x - w / 2;
  const east = x + w / 2;
  const doorU = x + 4.4;
  addDoor(b, mats, { face: "s", wall: south, u: doorU, y: 1.72, w: 3.3, h: 3.12, loading: true });
  addCanopy(b, mats.metalDark, { face: "s", wall: south, u: doorU, y: 3.72, w: 3.85, depth: 1.15 });
  addDoor(b, mats, { face: "w", wall: west, u: z - 0.2, y: knee + 1.15, w: 1.12, h: 2.22 });
  addCanopy(b, mats.metalDark, { face: "w", wall: west, u: z - 0.2, y: knee + 2.72, w: 1.6, depth: 0.7 });
  addWindow(b, mats, { face: "w", wall: west, u: z + 2.35, y: 2.45, w: 1.05, h: 1.15 });
  addWindow(b, mats, { face: "w", wall: west, u: z - 2.7, y: 2.45, w: 1.05, h: 1.15 });
  addWindow(b, mats, { face: "e", wall: east, u: z, y: 2.5, w: 1.2, h: 1.2 });
  addWindowRow(b, mats, {
    face: "s",
    wall: south,
    u0: x - w / 2 + 1.5,
    u1: x + w / 2 - 1.5,
    y: wallTop - 0.5,
    count: 7,
    w: 1.2,
    h: 0.48,
    lite: true,
  });
  addWindowRow(b, mats, {
    face: "n",
    wall: north,
    u0: x - w / 2 + 1.5,
    u1: x + w / 2 - 1.5,
    y: wallTop - 0.5,
    count: 7,
    w: 1.2,
    h: 0.48,
    lite: true,
  });

  const span = d + 0.9;
  const length = w + 0.7;
  const rise = 1.48;
  addGable(b, mats.roof, x, wallTop - 0.03, z, length, span, rise);
  addPrism(b, mats.trim, x, wallTop - 0.2, z - span / 2 + 0.08, length, 0.18, 0.12);
  addPrism(b, mats.trim, x, wallTop - 0.2, z + span / 2 - 0.08, length, 0.18, 0.12);
  addPrism(b, mats.roofDark, x, wallTop + rise - 0.08, z, length + 0.12, 0.16, 0.32);
}

function addKiln(b, mats) {
  const spec = CLUSTER.kiln;
  const { x, z, w, d } = spec;
  footprint(b, x, z, w, d);
  const wallH = 3.35;
  addPrism(b, mats.brickDark, x, 0, z, w, wallH, d);
  addParapet(b, mats.brickDark, mats.trim, x, z, w, d, wallH, 0.42, 0.2);
  addPrism(b, mats.roof, x, wallH, z, w - 0.5, 0.12, d - 0.5);
  const body = insetBox(spec, 0);
  addWindowRow(b, mats, {
    face: "w",
    wall: body.west,
    u0: z - 1.7,
    u1: z + 1.7,
    y: 2.15,
    count: 2,
    w: 0.72,
    h: 0.58,
    lite: true,
  });
  addWindow(b, mats, { face: "e", wall: body.east, u: z - 1.55, y: 2.15, w: 0.7, h: 0.56, lite: true });
  addWindowRow(b, mats, {
    face: "n",
    wall: body.north,
    u0: x - 2.2,
    u1: x + 0.4,
    y: 2.15,
    count: 2,
    w: 0.7,
    h: 0.56,
    lite: true,
  });

  const cw = 1.28;
  const cd = 1.28;
  const cx = body.east - cw / 2;
  const cz = body.north - cd / 2;
  const stackH = 5.15;
  addPrism(b, mats.brick, cx, wallH - 0.15, cz, cw, stackH, cd);
  const capY = wallH - 0.15 + stackH;
  addPrism(b, mats.concreteDeep, cx, capY, cz, cw + 0.22, 0.14, cd + 0.22);
  addPrism(b, mats.roofDark, cx, capY + 0.14, cz, 0.62, 0.28, 0.62);
  addPrism(b, mats.soot, cx, capY - 0.55, cz, cw + 0.02, 0.38, cd + 0.02);
}

function addLoft(b, mats) {
  const spec = CLUSTER.loft;
  const { x, z, w, d } = spec;
  footprint(b, x, z, w, d);
  const plinthH = 0.26;
  addPrism(b, mats.concrete, x, 0, z, w, plinthH, d);
  const body = insetBox(spec, 0.2);
  const skirtH = 0.78;
  addPrism(b, mats.brick, x, plinthH, z, body.w, skirtH, body.d);
  const plasterY = plinthH + skirtH;
  const plasterH = 5.85;
  addPrism(b, mats.plaster, x, plasterY, z, body.w, plasterH, body.d);
  const corniceY = plasterY + 2.55;
  addPrism(b, mats.trim, x, corniceY, z, body.w + 0.16, 0.16, body.d + 0.16);
  const roofY = plasterY + plasterH;
  addParapet(b, mats.plasterDeep, mats.trim, x, z, body.w, body.d, roofY, 0.68, 0.2);
  addPrism(b, mats.roof, x, roofY, z, body.w - 0.5, 0.12, body.d - 0.5);

  const doorU = x + 2.35;
  addDoor(b, mats, { face: "s", wall: body.south, u: doorU, y: plinthH + 1.12, w: 1.22, h: 2.18 });
  addCanopy(b, mats.trim, { face: "s", wall: body.south, u: doorU, y: plinthH + 2.64, w: 1.8, depth: 0.72 });
  const stoopD = 0.64;
  const stoopZ = spec.z - d / 2 - stoopD / 2;
  footprint(b, doorU, stoopZ, 2.05, stoopD);
  addPrism(b, mats.concrete, doorU, 0, stoopZ, 2.05, 0.15, stoopD);

  addWindow(b, mats, { face: "s", wall: body.south, u: x - 3.15, y: 1.85, w: 1.12, h: 1.6 });
  addWindow(b, mats, { face: "s", wall: body.south, u: x - 0.55, y: 1.85, w: 1.12, h: 1.6 });
  addWindowRow(b, mats, {
    face: "s",
    wall: body.south,
    u0: x - 3.2,
    u1: x + 3.2,
    y: corniceY + 1.45,
    count: 4,
    w: 1.05,
    h: 1.5,
  });

  addWindowRow(b, mats, {
    face: "e",
    wall: body.east,
    u0: z - 3.2,
    u1: z + 3.2,
    y: 1.85,
    count: 3,
    w: 1.15,
    h: 1.62,
  });
  addWindowRow(b, mats, {
    face: "e",
    wall: body.east,
    u0: z - 3.15,
    u1: z + 3.15,
    y: corniceY + 1.45,
    count: 3,
    w: 1.12,
    h: 1.52,
  });
  addWindowRow(b, mats, {
    face: "w",
    wall: body.west,
    u0: z - 3.1,
    u1: z + 3.1,
    y: 1.85,
    count: 3,
    w: 1.08,
    h: 1.55,
  });
  addWindowRow(b, mats, {
    face: "w",
    wall: body.west,
    u0: z - 3.0,
    u1: z + 3.0,
    y: corniceY + 1.45,
    count: 3,
    w: 1.05,
    h: 1.48,
  });
  addWindow(b, mats, { face: "n", wall: body.north, u: x + 3.55, y: 1.9, w: 1.05, h: 1.5 });
  addWindow(b, mats, { face: "n", wall: body.north, u: x + 3.45, y: corniceY + 1.45, w: 1.0, h: 1.4 });
}

function addLoftWing(b, mats) {
  const spec = CLUSTER.wing;
  const { x, z, w, d } = spec;
  footprint(b, x, z, w, d);
  const wallH = 3.55;
  addPrism(b, mats.brick, x, 0, z, w, wallH, d);
  addParapet(b, mats.brickDark, mats.trim, x, z, w, d, wallH, 0.48, 0.18);
  addPrism(b, mats.roof, x, wallH, z, w - 0.46, 0.12, d - 0.46);
  const body = insetBox(spec, 0);
  addDoor(b, mats, { face: "e", wall: body.east, u: z + 1.55, y: 1.2, w: 1.08, h: 2.2 });
  addCanopy(b, mats.trim, { face: "e", wall: body.east, u: z + 1.55, y: 2.72, w: 1.55, depth: 0.6 });
  addWindow(b, mats, { face: "e", wall: body.east, u: z - 1.35, y: 1.7, w: 1.02, h: 1.35 });
  addWindowRow(b, mats, {
    face: "n",
    wall: body.north,
    u0: x - 2.2,
    u1: x + 2.2,
    y: 1.7,
    count: 2,
    w: 1.02,
    h: 1.35,
  });
  addWindowRow(b, mats, {
    face: "w",
    wall: body.west,
    u0: z - 1.6,
    u1: z + 1.6,
    y: 1.7,
    count: 2,
    w: 0.96,
    h: 1.28,
  });
}

function addYardShed(b, mats) {
  const spec = CLUSTER.shed;
  const { x, z, w, d } = spec;
  footprint(b, x, z, w, d);
  const wallH = 3.28;
  addPrism(b, mats.metal, x, 0, z, w, wallH, d);
  const roofW = w + 0.85;
  const roofD = d + 0.7;
  addShedRoof(b, mats.roof, x, wallH - 0.03, z, roofW, roofD, 0.16, 2.15);
  addPrism(b, mats.trim, x + roofW / 2 - 0.06, wallH + 1.9, z, 0.12, 0.18, roofD);
  addPrism(b, mats.trim, x - roofW / 2 + 0.06, wallH + 0.02, z, 0.1, 0.14, roofD);

  const east = x + w / 2;
  const south = z - d / 2;
  const north = z + d / 2;
  addDoor(b, mats, { face: "e", wall: east, u: z, y: 1.32, w: 2.4, h: 2.28, loading: true });
  addCanopy(b, mats.metalDark, { face: "e", wall: east, u: z, y: 2.9, w: 2.9, depth: 0.82 });
  addWindow(b, mats, { face: "s", wall: south, u: x - 3.4, y: 1.85, w: 1.15, h: 0.85 });
  addWindow(b, mats, { face: "s", wall: south, u: x, y: 1.85, w: 1.15, h: 0.85 });
  addWindow(b, mats, { face: "s", wall: south, u: x + 3.4, y: 1.85, w: 1.15, h: 0.85 });
  addWindow(b, mats, { face: "n", wall: north, u: x - 2.6, y: 1.85, w: 1.1, h: 0.85 });
  addWindow(b, mats, { face: "n", wall: north, u: x + 2.2, y: 1.85, w: 1.1, h: 0.85 });
}

function addCistern(b, mats) {
  const { x, z, r } = CLUSTER.tank;
  const pad = r + 0.16;
  footprint(b, x, z, pad * 2, pad * 2);
  const h = 6.7;
  addCylinder(b, mats.patina, x, 0, z, r, r * 0.96, h);
  addRing(b, mats.trim, x, h * 0.38, z, r + 0.02, 0.1);
  addRing(b, mats.trim, x, h * 0.72, z, r + 0.02, 0.1);
  addRing(b, mats.concreteDeep, x, h, z, r + 0.04, 0.12);
  addDome(b, mats.patinaDeep, x, h, z, r * 0.9);
  addPrism(b, mats.metalDark, x + 0.35, h + r * 0.62, z - 0.15, 0.7, 0.16, 0.55);
  addRing(b, mats.metalDark, x, 0.22, z, r + 0.05, 0.1);

  const railX = x + r - 0.02;
  addPrism(b, mats.metalDark, railX, 0.4, z - 0.2, 0.06, h * 0.62, 0.05);
  addPrism(b, mats.metalDark, railX, 0.4, z + 0.2, 0.06, h * 0.62, 0.05);
  for (let i = 0; i < 8; i += 1) {
    const y = 0.7 + i * 0.48;
    addPrism(b, mats.metalDark, railX, y, z, 0.045, 0.035, 0.4);
  }
  addPrism(b, mats.metal, x + r * 0.62, 0, z + 0.15, 1.15, 1.2, 0.72);
  addPrism(b, mats.metalDark, x + r * 0.62, 1.2, z + 0.15, 0.7, 0.12, 0.7);
}

function addBoilerHall(b, mats) {
  const spec = CLUSTER.hall;
  const { x, z, w, d } = spec;
  footprint(b, x, z, w, d);
  const plinthH = 0.32;
  addPrism(b, mats.concrete, x, 0, z, w, plinthH, d);
  const body = insetBox(spec, 0.22);
  const wallH = 4.9;
  addPrism(b, mats.brick, x, plinthH, z, body.w, wallH, body.d);
  const roofY = plinthH + wallH;
  addParapet(b, mats.brickDark, mats.trim, x, z, body.w, body.d, roofY, 0.7, 0.22);
  addPrism(b, mats.roof, x, roofY, z, body.w - 0.55, 0.14, body.d - 0.55);

  addWindowRow(b, mats, {
    face: "n",
    wall: body.north,
    u0: x - 5.4,
    u1: x + 5.4,
    y: 2.65,
    count: 6,
    w: 0.92,
    h: 2.25,
  });
  addWindowRow(b, mats, {
    face: "s",
    wall: body.south,
    u0: x - 4.6,
    u1: x + 4.6,
    y: 2.65,
    count: 5,
    w: 0.88,
    h: 2.15,
  });
  addDoor(b, mats, { face: "e", wall: body.east, u: z + 1.4, y: plinthH + 1.15, w: 1.2, h: 2.25 });
  addWindow(b, mats, { face: "e", wall: body.east, u: z - 1.6, y: 2.55, w: 0.85, h: 1.9 });
  addDoor(b, mats, { face: "w", wall: body.west, u: z + 1.2, y: plinthH + 1.15, w: 1.15, h: 2.25 });
  addWindow(b, mats, { face: "w", wall: body.west, u: z - 1.7, y: 2.55, w: 0.85, h: 1.9 });

  for (const sx of [-4.15, 4.15]) {
    const cx = x + sx;
    const cz = z - 1.7;
    const stackH = 4.25;
    addPrism(b, mats.brickDark, cx, roofY - 0.12, cz, 1.28, stackH, 1.28);
    const top = roofY - 0.12 + stackH;
    addPrism(b, mats.concreteDeep, cx, top, cz, 1.55, 0.14, 1.55);
    addPrism(b, mats.soot, cx, top - 0.48, cz, 1.32, 0.36, 1.32);
    addPrism(b, mats.roofDark, cx, top + 0.14, cz, 0.58, 0.32, 0.58);
  }
}

function insetBox(spec, inset) {
  const w = spec.w - inset * 2;
  const d = spec.d - inset * 2;
  return {
    w,
    d,
    south: spec.z - d / 2,
    north: spec.z + d / 2,
    west: spec.x - w / 2,
    east: spec.x + w / 2,
  };
}

function createMaterials() {
  const plasterMap = paintPlaster([206, 192, 174]);
  const brickMap = paintBrick();
  const concreteMap = paintConcrete([168, 163, 154]);
  const metalMap = paintMetal();
  const woodMap = paintWood();
  const patinaMap = paintPlaster([126, 158, 150]);

  const plaster = pbr(0xffffff, plasterMap, 0.9, 0.02, 2.2);
  const plasterDeep = pbr(0xd7cdc0, plasterMap, 0.9, 0.02, 2.2);
  const brick = pbr(0xffffff, brickMap, 0.84, 0.04, 1);
  const brickDark = pbr(0xc8b4ac, brickMap, 0.86, 0.04, 1);
  const concrete = pbr(0xffffff, concreteMap, 0.9, 0.05, 1);
  const concreteDeep = pbr(0xb7b2aa, concreteMap, 0.92, 0.06, 1);
  const metal = pbr(0xffffff, metalMap, 0.46, 0.56, 1);
  const metalDark = pbr(0x9aa3ab, metalMap, 0.5, 0.48, 1);
  const wood = pbr(0xffffff, woodMap, 0.78, 0.06, 0.75);
  const trim = pbr(0xf0e4d2, null, 0.55, 0.06, 1);
  const roof = pbr(0x2c2825, null, 0.86, 0.14, 1, { flatShading: true, side: THREE.DoubleSide });
  const roofDark = pbr(0x211e1c, null, 0.8, 0.2, 1, { flatShading: true });
  const soot = pbr(0x1a1816, null, 0.95, 0.04, 1);
  const patina = pbr(0xffffff, patinaMap, 0.48, 0.52, 1.3);
  const patinaDeep = pbr(0xc5d5cf, patinaMap, 0.42, 0.58, 1.3);
  const glass = new THREE.MeshStandardMaterial({
    color: 0x16343c,
    roughness: 0.16,
    metalness: 0.68,
    emissive: 0x0e242c,
    emissiveIntensity: 0.42,
    dithering: true,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  glass.userData.tile = 1;

  return {
    plaster,
    plasterDeep,
    brick,
    brickDark,
    concrete,
    concreteDeep,
    metal,
    metalDark,
    wood,
    trim,
    roof,
    roofDark,
    soot,
    patina,
    patinaDeep,
    glass,
  };
}

function pbr(color, map, roughness, metalness, tile, extra) {
  const mat = new THREE.MeshStandardMaterial({
    color,
    roughness,
    metalness,
    dithering: true,
    ...(map ? { map } : {}),
    ...extra,
  });
  mat.userData.tile = tile;
  return mat;
}

function canvasTexture(canvas) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

function paintPlaster(base) {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  const image = ctx.createImageData(size, size);
  const data = image.data;
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const n =
        Math.sin((x * Math.PI * 2) / size) * Math.sin((y * Math.PI * 2) / size) * 4 +
        Math.sin((x * Math.PI * 6) / size + (y * Math.PI * 4) / size) * 2;
      const i = (y * size + x) * 4;
      data[i] = base[0] + n;
      data[i + 1] = base[1] + n * 0.86;
      data[i + 2] = base[2] + n * 0.7;
      data[i + 3] = 255;
    }
  }
  ctx.putImageData(image, 0, 0);
  return canvasTexture(canvas);
}

function paintBrick() {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#3e3530";
  ctx.fillRect(0, 0, size, size);
  const period = 64;
  const brickW = 60;
  const brickH = 13;
  for (let row = 0; row < 16; row += 1) {
    const y = row * 16;
    const shift = row % 2 === 0 ? 0 : 32;
    for (let i = -1; i <= 4; i += 1) {
      const col = ((i % 4) + 4) % 4;
      const n = Math.abs((col * 13 + row * 7) % 17);
      const r = 138 + n * 2;
      const g = 78 + (n % 8);
      const b = 68 + (n % 6);
      ctx.fillStyle = `rgb(${r},${g},${b})`;
      ctx.fillRect(i * period + shift, y + 2, brickW, brickH);
      ctx.fillStyle = "rgba(255,236,214,0.08)";
      ctx.fillRect(i * period + shift, y + 2, brickW, 1);
    }
  }
  return canvasTexture(canvas);
}

function paintConcrete(base) {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  const image = ctx.createImageData(size, size);
  const data = image.data;
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const n = Math.sin((x * Math.PI * 8) / size) * Math.sin((y * Math.PI * 5) / size) * 6;
      const i = (y * size + x) * 4;
      data[i] = base[0] + n;
      data[i + 1] = base[1] + n;
      data[i + 2] = base[2] + n * 0.9;
      data[i + 3] = 255;
    }
  }
  ctx.putImageData(image, 0, 0);
  ctx.strokeStyle = "rgba(55, 50, 44, 0.45)";
  ctx.lineWidth = 2;
  for (let y = 32; y < size; y += 64) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(size, y);
    ctx.stroke();
  }
  ctx.fillStyle = "rgba(40, 36, 32, 0.55)";
  for (let y = 32; y < size; y += 64) {
    for (let x = 24; x < size; x += 80) {
      ctx.beginPath();
      ctx.arc(x + (y / 64) % 2 === 0 ? 0 : 18, y, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  return canvasTexture(canvas);
}

function paintMetal() {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#556068";
  ctx.fillRect(0, 0, size, size);
  const panel = 64;
  for (let x = 0; x < size; x += panel) {
    const alt = (x / panel) % 2 === 0 ? 0 : 10;
    ctx.fillStyle = `rgb(${86 + alt},${96 + alt},${106 + alt})`;
    ctx.fillRect(x, 0, panel - 3, size);
    ctx.fillStyle = "rgba(214, 224, 230, 0.28)";
    ctx.fillRect(x, 0, 2, size);
  }
  ctx.strokeStyle = "rgba(20, 24, 28, 0.25)";
  ctx.lineWidth = 1;
  for (let y = 48; y < size; y += 96) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(size, y);
    ctx.stroke();
  }
  return canvasTexture(canvas);
}

function paintWood() {
  const size = 128;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#4a382e";
  ctx.fillRect(0, 0, size, size);
  for (let x = 0; x < size; x += 16) {
    const n = (x / 16) % 3;
    ctx.fillStyle = n === 0 ? "#3a2c24" : n === 1 ? "#5a4638" : "#433028";
    ctx.fillRect(x, 0, 15, size);
    ctx.fillStyle = "rgba(0,0,0,0.18)";
    ctx.fillRect(x + 14, 0, 2, size);
  }
  return canvasTexture(canvas);
}
