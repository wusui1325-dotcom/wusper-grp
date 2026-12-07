import * as THREE from "three";

// Simple on-road traffic for the first block. Routes follow the
// centre lines in js/roads.js, offset into the left-hand lane.
// Not a city, and not a second driving system.

const LANE = 2.2;
const HALF_LENGTH = 2.28;
const HALF_WIDTH = 1.08;
const WHEEL_RADIUS = 0.334;
const BRAKE = 16;
const ACCEL = 8;
const SPAWN_CLEAR = 18;

const PAINTS = [0xc45c4a, 0xd8c6a0, 0x3d5c4e, 0x2f3d52, 0x8a6a3b, 0x6e6c6a];
const _steerQ = new THREE.Quaternion();
const _spinQ = new THREE.Quaternion();
const _yAxis = new THREE.Vector3(0, 1, 0);
const _xAxis = new THREE.Vector3(1, 0, 0);

// Keep in sync with js/roads.js
const midZ = -1.1;
const northZ = 46;
const southZ = -32;
const eastX = 36;
const westX = -38;

export function createTraffic({ scene, sourceModel, collectWheels }) {
  const group = new THREE.Group();
  group.name = "npc-traffic";
  scene.add(group);

  const routes = buildRoutes();
  const plans = [
    { route: 0, at: 0.18, cruise: 8.4 },
    { route: 0, at: 0.62, cruise: 7.2 },
    { route: 1, at: 0.28, cruise: 8.8 },
    { route: 1, at: 0.78, cruise: 7.6 },
    { route: 2, at: 0.22, cruise: 6.8 },
    { route: 2, at: 0.72, cruise: 9.0 },
  ];

  const cars = plans.map((plan, index) => {
    const route = routes[plan.route];
    const model = tintClone(sourceModel, PAINTS[index % PAINTS.length]);
    const root = new THREE.Group();
    root.name = `npc-car-${index + 1}`;
    root.add(model);
    group.add(root);
    model.updateMatrixWorld(true);
    const start = placedDistance(route, plan.at);
    const npc = {
      root,
      wheels: collectWheels(model),
      route,
      start,
      s: start,
      cruise: plan.cruise,
      speed: plan.cruise,
      spin: 0,
      heading: 0,
      dirX: 0,
      dirZ: 1,
      x: 0,
      z: 0,
      box: { minX: 0, maxX: 0, minZ: 0, maxZ: 0 },
    };
    place(npc, npc.s, true);
    return npc;
  });

  function step(dt, player) {
    for (const npc of cars) {
      const gap = clearanceAhead(npc, cars, player);
      let target = npc.cruise;
      if (gap < 14) {
        const t = Math.max(0, (gap - 5.2) / 8.8);
        target = npc.cruise * t * t;
      }
      if (npc.speed > target) npc.speed = Math.max(target, npc.speed - BRAKE * dt);
      else npc.speed = Math.min(target, npc.speed + ACCEL * dt);
      if (npc.speed < 0.05) npc.speed = 0;

      npc.s += npc.speed * dt;
      place(npc, npc.s, false, dt);

      npc.spin += (npc.speed * dt) / WHEEL_RADIUS;
      const look = sample(npc.route, npc.s + 5.5);
      const toX = look.x - npc.x;
      const toZ = look.z - npc.z;
      const steer = Math.atan2(toX * -npc.dirZ + toZ * npc.dirX, Math.hypot(toX, toZ) || 1);
      for (const wheel of npc.wheels) {
        const angle = wheel.front ? Math.max(-0.4, Math.min(0.4, steer * 1.4)) : 0;
        _steerQ.setFromAxisAngle(_yAxis, angle);
        _spinQ.setFromAxisAngle(_xAxis, npc.spin);
        wheel.object.quaternion.copy(wheel.base).premultiply(_spinQ).premultiply(_steerQ);
      }
    }
  }

  function reset() {
    for (const npc of cars) {
      npc.s = npc.start;
      npc.speed = npc.cruise;
      npc.spin = 0;
      place(npc, npc.s, true);
    }
  }

  function getColliders() {
    return cars.map((npc) => npc.box);
  }

  return { step, reset, getColliders };
}

function buildRoutes() {
  return [
    closeLoop([
      corner(westX, southZ, 1, 1),
      corner(eastX, southZ, -1, 1),
      corner(eastX, northZ, -1, -1),
      corner(westX, northZ, 1, -1),
    ]),
    closeLoop([
      corner(eastX, southZ, 1, -1),
      corner(eastX, northZ, 1, 1),
      corner(westX, northZ, -1, 1),
      corner(westX, southZ, -1, -1),
    ]),
    closeLoop([
      corner(0, midZ, 1, 1),
      corner(eastX, midZ, -1, 1),
      corner(eastX, northZ, -1, -1),
      corner(0, northZ, 1, -1),
    ]),
  ];
}

function corner(x, z, alongX, alongZ) {
  return { x: x + alongX * LANE, z: z + alongZ * LANE };
}

function closeLoop(points) {
  const segs = [];
  let length = 0;
  for (let i = 0; i < points.length; i += 1) {
    const a = points[i];
    const b = points[(i + 1) % points.length];
    const d = Math.hypot(b.x - a.x, b.z - a.z);
    segs.push({ a, b, d, acc: length });
    length += d;
  }
  return { segs, length };
}

function sample(route, s) {
  const length = route.length;
  let u = ((s % length) + length) % length;
  for (const seg of route.segs) {
    if (u <= seg.acc + seg.d + 1e-6) {
      const t = seg.d < 1e-6 ? 0 : (u - seg.acc) / seg.d;
      return {
        x: seg.a.x + (seg.b.x - seg.a.x) * t,
        z: seg.a.z + (seg.b.z - seg.a.z) * t,
        dirX: seg.d < 1e-6 ? 0 : (seg.b.x - seg.a.x) / seg.d,
        dirZ: seg.d < 1e-6 ? 1 : (seg.b.z - seg.a.z) / seg.d,
      };
    }
  }
  const last = route.segs[route.segs.length - 1];
  return { x: last.b.x, z: last.b.z, dirX: 0, dirZ: 1 };
}

function placedDistance(route, at) {
  let s = at * route.length;
  for (let i = 0; i < 8; i += 1) {
    const p = sample(route, s);
    if (Math.hypot(p.x, p.z) >= SPAWN_CLEAR) return s;
    s += 12;
  }
  return s;
}

function place(npc, s, snap, dt = 0.016) {
  const now = sample(npc.route, s);
  const look = sample(npc.route, s + 6);
  npc.x = now.x;
  npc.z = now.z;
  npc.dirX = now.dirX;
  npc.dirZ = now.dirZ;
  const target = Math.atan2(look.x - now.x, look.z - now.z);
  if (snap) {
    npc.heading = target;
  } else {
    let dh = target - npc.heading;
    while (dh > Math.PI) dh -= Math.PI * 2;
    while (dh < -Math.PI) dh += Math.PI * 2;
    npc.heading += dh * Math.min(1, dt * 5.2);
  }
  npc.root.position.set(now.x, 0, now.z);
  npc.root.rotation.set(0, npc.heading, 0);
  const c = Math.cos(npc.heading);
  const sn = Math.sin(npc.heading);
  const extX = Math.abs(sn) * HALF_LENGTH + Math.abs(c) * HALF_WIDTH;
  const extZ = Math.abs(c) * HALF_LENGTH + Math.abs(sn) * HALF_WIDTH;
  npc.box.minX = now.x - extX;
  npc.box.maxX = now.x + extX;
  npc.box.minZ = now.z - extZ;
  npc.box.maxZ = now.z + extZ;
}

function clearanceAhead(npc, cars, player) {
  const look = 10 + npc.speed * 1.15;
  let gap = look;
  const check = (x, z, radius) => {
    const dx = x - npc.x;
    const dz = z - npc.z;
    const along = dx * npc.dirX + dz * npc.dirZ;
    const side = Math.abs(dx * -npc.dirZ + dz * npc.dirX);
    if (along > 1.15 && along < look && side < 2.55) {
      gap = Math.min(gap, along - radius);
    }
  };
  if (player) check(player.x, player.z, 2.5);
  for (const other of cars) {
    if (other === npc) continue;
    check(other.x, other.z, 2.5);
  }
  return gap;
}

function tintClone(source, paint) {
  const model = source.clone(true);
  const paintColor = new THREE.Color(paint);
  model.traverse((obj) => {
    if (!obj.isMesh) return;
    obj.castShadow = true;
    obj.receiveShadow = true;
    const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
    const cloned = mats.map((mat) => (mat ? mat.clone() : mat));
    obj.material = Array.isArray(obj.material) ? cloned : cloned[0];
    const name = (obj.name || "").toLowerCase();
    if (/wheel|tire|tyre|glass|window|lamp|light|chrome|disc|caliper|plate/.test(name)) {
      return;
    }
    for (const mat of cloned) {
      if (!mat || !mat.color) continue;
      const lum = (mat.color.r + mat.color.g + mat.color.b) / 3;
      if (lum < 0.18) continue;
      mat.color.multiply(paintColor);
    }
  });
  return model;
}
