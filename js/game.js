import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { addBuildings } from "./buildings.js?v=penalty1";
import { addRoads } from "./roads.js?v=penalty1";
import { createTraffic } from "./npcs.js?v=penalty1";
import { createObjective } from "./objective.js?v=penalty1";

const CAR_URL = new URL("../assets/vehicles/car.glb", import.meta.url).href;
const WHEEL_RADIUS = 0.334;
const MAX_SPEED = 28;
const MAX_REVERSE = 9;
const ACCEL = 16;
const BRAKE = 28;
const COAST = 4;
const MAX_STEER = 0.55;
const HANDBRAKE = 54;
const CAR_HALF_LENGTH = 2.28;
const CAR_HALF_WIDTH = 1.08;
const WORLD_LIMIT = 188;

const stage = document.getElementById("game-stage");
if (!stage || !window.GrpShell) {
  // Shell not ready; nothing to mount.
} else {
  boot();
}

function boot() {
  const clock = new THREE.Clock(false);
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.28;
  renderer.setClearColor(0x8fb4d4, 1);
  renderer.domElement.tabIndex = -1;
  stage.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x9bb5c8, 0.0045);
  scene.background = new THREE.Color(0x8fb4d4);

  const camera = new THREE.PerspectiveCamera(55, 1, 0.1, 600);
  const camPos = new THREE.Vector3(0, 4.2, -7.5);
  const camTarget = new THREE.Vector3();
  const desiredCam = new THREE.Vector3();
  const lookAt = new THREE.Vector3();
  let camHeading = 0;
  const _steerQ = new THREE.Quaternion();
  const _spinQ = new THREE.Quaternion();
  const _yAxis = new THREE.Vector3(0, 1, 0);
  const _xAxis = new THREE.Vector3(1, 0, 0);

  const hemi = new THREE.HemisphereLight(0xdce8f2, 0x6a5844, 1.15);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xfff1d6, 1.85);
  sun.position.set(-22, 42, 18);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.near = 2;
  sun.shadow.camera.far = 140;
  sun.shadow.camera.left = -50;
  sun.shadow.camera.right = 50;
  sun.shadow.camera.top = 50;
  sun.shadow.camera.bottom = -50;
  sun.shadow.bias = -0.0004;
  scene.add(sun);
  const fill = new THREE.DirectionalLight(0xb9c8dc, 0.48);
  fill.position.set(22, 18, -16);
  scene.add(fill);

  const world = makeWorld();
  scene.add(world.group);
  const colliders = world.colliders;
  const buildingStart = world.buildingStart;
  let objective = createObjective({
    scene,
    getVolume: currentVolume,
  });

  const keys = new Set();
  const car = {
    ready: false,
    root: new THREE.Group(),
    heading: 0,
    speed: 0,
    steer: 0,
    spin: 0,
    wheels: [],
  };
  scene.add(car.root);

  let audio = null;
  let traffic = null;
  let running = false;
  let raf = 0;
  let failed = false;
  const speedEl = makeSpeedReadout();

  applyQuality(currentQuality());
  resize();
  window.addEventListener("resize", resize);

  const loader = new GLTFLoader();
  loader.load(
    CAR_URL,
    (gltf) => {
      const model = gltf.scene;
      model.traverse((obj) => {
        if (obj.isMesh) {
          obj.castShadow = true;
          obj.receiveShadow = true;
        }
      });
      car.root.add(model);
      car.wheels = collectWheels(model);
      car.ready = true;
      if (!traffic) {
        traffic = createTraffic({
          scene,
          sourceModel: model,
          collectWheels,
        });
      }
      resetCar();
    },
    undefined,
    () => {
      failed = true;
      showError("車模載入失敗");
    }
  );

  window.addEventListener("keydown", onKeyDown);
  window.addEventListener("keyup", onKeyUp);
  bindTouch();

  window.GrpShell.onScreen((name, prev) => {
    if (name === "game") {
      startSession(prev !== "game");
    } else if (prev === "game") {
      stopSession();
    }
  });

  if (window.GrpSettings && window.GrpSettings.onChange) {
    window.GrpSettings.onChange((next) => {
      applyQuality(next.quality);
      if (audio) audio.setVolume(next.masterVolume);
    });
  }

  if (window.GrpShell.getScreen() === "game") {
    startSession(true);
  }

  function startSession(fresh) {
    if (failed) return;
    if (fresh) resetCar();
    ensureAudio();
    running = true;
    clock.start();
    clock.elapsedTime = 0;
    clock.getDelta();
    resize();
    if (!raf) raf = requestAnimationFrame(tick);
    renderer.domElement.focus({ preventScroll: true });
  }

  function stopSession() {
    running = false;
    clock.stop();
    if (audio) audio.setRunning(false, 0);
    keys.clear();
    clearTouch();
    if (speedEl) speedEl.textContent = "0";
  }

  function resetCar() {
    car.heading = 0;
    car.speed = 0;
    car.steer = 0;
    car.spin = 0;
    car.root.position.set(0, 0, 0);
    car.root.rotation.set(0, 0, 0);
    camHeading = 0;
    camPos.set(0, 3.4, -8.2);
    camTarget.set(0, 1.15, 4);
    camera.position.copy(camPos);
    camera.lookAt(camTarget);
    if (speedEl) speedEl.textContent = "0";
    if (traffic) traffic.reset();
    if (objective) objective.reset();
  }

  function tick() {
    raf = 0;
    const dt = Math.min(clock.getDelta(), 0.05);
    if (running && car.ready) {
      stepDrive(dt);
      if (traffic) traffic.step(dt, car.root.position);
      if (objective) objective.step(dt, car.root.position, car.heading);
      stepCamera(dt);
      if (audio) audio.setRunning(true, car.speed);
      if (speedEl) {
        speedEl.textContent = String(Math.round(Math.abs(car.speed) * 3.6));
      }
    }
    renderer.render(scene, camera);
    if (running) raf = requestAnimationFrame(tick);
  }

  function stepDrive(dt) {
    const accel = keys.has("throttle") ? 1 : 0;
    const brake = keys.has("brake") ? 1 : 0;
    const handbrake = keys.has("handbrake") ? 1 : 0;
    const steerInput = (keys.has("left") ? 1 : 0) - (keys.has("right") ? 1 : 0);

    if (handbrake) {
      const bleed = HANDBRAKE + (Math.abs(steerInput) ? 10 : 0);
      if (car.speed > 0) car.speed = Math.max(0, car.speed - bleed * dt);
      else if (car.speed < 0) car.speed = Math.min(0, car.speed + bleed * dt);
    } else if (accel) {
      car.speed += ACCEL * dt;
    } else if (brake) {
      if (car.speed > 0.3) {
        car.speed -= BRAKE * dt;
      } else {
        car.speed -= ACCEL * 0.7 * dt;
      }
    } else {
      const drag = COAST + Math.abs(car.speed) * 0.12;
      if (car.speed > 0) car.speed = Math.max(0, car.speed - drag * dt);
      else if (car.speed < 0) car.speed = Math.min(0, car.speed + drag * dt);
    }
    car.speed = Math.max(-MAX_REVERSE, Math.min(MAX_SPEED, car.speed));

    const speedAbs = Math.abs(car.speed);
    const steerLimit = MAX_STEER * (1 - Math.min(speedAbs / MAX_SPEED, 1) * 0.62);
    const steerTarget = steerInput * steerLimit;
    car.steer += (steerTarget - car.steer) * Math.min(1, dt * 8);

    if (speedAbs > 0.05) {
      const turn = Math.tan(car.steer) * (car.speed / 2.875);
      car.heading += turn * dt;
    }
    if (handbrake && speedAbs > 1.2 && steerInput) {
      car.heading += steerInput * (0.95 + speedAbs * 0.08) * dt;
    }

    car.root.rotation.y = car.heading;
    const forwardX = Math.sin(car.heading);
    const forwardZ = Math.cos(car.heading);
    car.root.position.x += forwardX * car.speed * dt;
    car.root.position.z += forwardZ * car.speed * dt;
    resolveCollisions(forwardX, forwardZ);

    car.spin += (car.speed * dt) / WHEEL_RADIUS;
    for (const wheel of car.wheels) {
      const steerAngle = wheel.front ? car.steer : 0;
      _steerQ.setFromAxisAngle(_yAxis, steerAngle);
      _spinQ.setFromAxisAngle(_xAxis, car.spin);
      wheel.object.quaternion.copy(wheel.base).premultiply(_spinQ).premultiply(_steerQ);
    }
  }

  function resolveCollisions(forwardX, forwardZ) {
    let x = car.root.position.x;
    let z = car.root.position.z;
    let speed = car.speed;
    let hitBuilding = false;
    let hitNpc = false;

    for (let pass = 0; pass < 3; pass += 1) {
      let moved = false;
      for (let i = 0; i < colliders.length; i += 1) {
        const hit = overlapObbAabb(x, z, car.heading, colliders[i]);
        if (!hit) continue;
        if (i >= buildingStart) hitBuilding = true;
        x += hit.nx * hit.depth;
        z += hit.nz * hit.depth;
        const nDot = forwardX * hit.nx + forwardZ * hit.nz;
        const vn = speed * nDot;
        if (vn < 0) {
          speed -= vn * nDot;
        }
        moved = true;
      }
      if (traffic) {
        for (const box of traffic.getColliders()) {
          const hit = overlapObbAabb(x, z, car.heading, box);
          if (!hit) continue;
          hitNpc = true;
          x += hit.nx * hit.depth;
          z += hit.nz * hit.depth;
          const nDot = forwardX * hit.nx + forwardZ * hit.nz;
          const vn = speed * nDot;
          if (vn < 0) {
            speed -= vn * nDot;
          }
          moved = true;
        }
      }
      if (!moved) break;
    }

    const radius = Math.hypot(x, z);
    if (radius > WORLD_LIMIT) {
      const nx = x / radius;
      const nz = z / radius;
      x *= WORLD_LIMIT / radius;
      z *= WORLD_LIMIT / radius;
      const nDot = forwardX * nx + forwardZ * nz;
      const vn = speed * nDot;
      if (vn > 0) {
        speed -= vn * nDot;
      }
    }

    if (Math.abs(speed) < 0.15) speed = 0;
    car.speed = speed;
    car.root.position.x = x;
    car.root.position.z = z;
    if (objective) objective.noteCollision(hitBuilding, hitNpc);
  }

  function stepCamera(dt) {
    let yaw = car.heading - camHeading;
    while (yaw > Math.PI) yaw -= Math.PI * 2;
    while (yaw < -Math.PI) yaw += Math.PI * 2;
    camHeading += yaw * (1 - Math.exp(-dt * 2.7));

    const speedAbs = Math.abs(car.speed);
    const back = 8.2;
    const height = 3.4;
    const lead = 3.6 + Math.min(speedAbs, 20) * 0.06;
    desiredCam.set(
      car.root.position.x - Math.sin(camHeading) * back,
      car.root.position.y + height,
      car.root.position.z - Math.cos(camHeading) * back
    );
    camPos.lerp(desiredCam, 1 - Math.exp(-dt * 3.1));
    lookAt.set(
      car.root.position.x + Math.sin(camHeading) * lead,
      car.root.position.y + 1.15,
      car.root.position.z + Math.cos(camHeading) * lead
    );
    camTarget.lerp(lookAt, 1 - Math.exp(-dt * 6.2));
    camera.position.copy(camPos);
    camera.lookAt(camTarget);
  }

  function collectWheels(root) {
    const named = [];
    root.traverse((obj) => {
      const name = (obj.name || "").toLowerCase();
      if (name.startsWith("wheel_")) named.push(obj);
    });
    return named.map((object) => {
      const pos = new THREE.Vector3();
      object.getWorldPosition(pos);
      root.worldToLocal(pos);
      // Classify by position, not node name: this file's fl/fr labels are swapped.
      return {
        object,
        base: object.quaternion.clone(),
        front: pos.z > 0,
        right: pos.x > 0,
      };
    });
  }

  function currentQuality() {
    return (window.GrpSettings && window.GrpSettings.get().quality) || "high";
  }

  function applyQuality(quality) {
    const q = quality || "high";
    const cap = q === "high" ? 2 : q === "medium" ? 1.25 : 1;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, cap));
    const shadows = q !== "low";
    renderer.shadowMap.enabled = shadows;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    sun.castShadow = shadows;
    const map = q === "high" ? 2048 : 1024;
    if (sun.shadow.mapSize.x !== map) {
      sun.shadow.mapSize.set(map, map);
      if (sun.shadow.map) {
        sun.shadow.map.dispose();
        sun.shadow.map = null;
      }
    }
    resize();
  }

  function resize() {
    const width = Math.max(1, stage.clientWidth || window.innerWidth);
    const height = Math.max(1, stage.clientHeight || window.innerHeight);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
  }

  function onKeyDown(event) {
    if (window.GrpShell.getScreen() !== "game") return;
    mapKey(event, true);
  }

  function onKeyUp(event) {
    mapKey(event, false);
  }

  function mapKey(event, down) {
    const code = event.code;
    let action = null;
    if (code === "KeyW" || code === "ArrowUp") action = "throttle";
    else if (code === "KeyS" || code === "ArrowDown") action = "brake";
    else if (code === "KeyA" || code === "ArrowLeft") action = "left";
    else if (code === "KeyD" || code === "ArrowRight") action = "right";
    else if (code === "Space" || code === "ShiftLeft" || code === "ShiftRight") action = "handbrake";
    if (!action) return;
    if (window.GrpShell.getScreen() === "game") event.preventDefault();
    if (down) keys.add(action);
    else keys.delete(action);
  }

  function bindTouch() {
    const pad = document.getElementById("game-touch");
    if (!pad) return;
    const coarse = window.matchMedia("(hover: none), (pointer: coarse)").matches;
    if (coarse) pad.hidden = false;
    pad.querySelectorAll("button[data-touch]").forEach((btn) => {
      const action = btn.getAttribute("data-touch");
      if (!action) return;
      const setHeld = (on) => {
        if (on) keys.add(action);
        else keys.delete(action);
        btn.classList.toggle("is-held", on);
      };
      btn.addEventListener("pointerdown", (event) => {
        event.preventDefault();
        btn.setPointerCapture(event.pointerId);
        setHeld(true);
      });
      const end = (event) => {
        event.preventDefault();
        setHeld(false);
      };
      btn.addEventListener("pointerup", end);
      btn.addEventListener("pointercancel", end);
      btn.addEventListener("lostpointercapture", () => setHeld(false));
    });
  }

  function clearTouch() {
    ["throttle", "brake", "handbrake", "left", "right"].forEach((action) => keys.delete(action));
    const pad = document.getElementById("game-touch");
    if (!pad) return;
    pad.querySelectorAll("button[data-touch]").forEach((btn) => {
      btn.classList.remove("is-held");
    });
  }

  function makeSpeedReadout() {
    const shell = document.querySelector("#screen-game .game-shell");
    if (!shell) return null;
    const el = document.createElement("p");
    el.className = "game-shell__speed";
    el.setAttribute("aria-label", "時速");
    el.innerHTML = '<span data-speed-value>0</span><span class="game-shell__speed-unit"> km/h</span>';
    shell.appendChild(el);
    const value = el.querySelector("[data-speed-value]");
    return {
      set textContent(text) {
        if (value) value.textContent = text;
      },
    };
  }

  function ensureAudio() {
    if (audio) {
      audio.resume();
      audio.setVolume(currentVolume());
      return;
    }
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const master = ctx.createGain();
    master.connect(ctx.destination);
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    osc.type = "sawtooth";
    osc.frequency.value = 40;
    filter.type = "lowpass";
    filter.frequency.value = 280;
    gain.gain.value = 0;
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    osc.start();
    audio = {
      setVolume(value) {
        master.gain.value = clamp01(value / 100) * 0.22;
      },
      setRunning(on, speed) {
        const abs = Math.abs(speed);
        const idle = on ? 0.04 : 0;
        const level = on ? idle + Math.min(abs / MAX_SPEED, 1) * 0.16 : 0;
        gain.gain.setTargetAtTime(level, ctx.currentTime, 0.08);
        osc.frequency.setTargetAtTime(40 + abs * 6.5, ctx.currentTime, 0.1);
        filter.frequency.setTargetAtTime(280 + abs * 18, ctx.currentTime, 0.1);
      },
      resume() {
        if (ctx.state === "suspended") ctx.resume();
      },
    };
    audio.setVolume(currentVolume());
    audio.resume();
  }

  function currentVolume() {
    return (window.GrpSettings && window.GrpSettings.get().masterVolume) || 80;
  }

  function showError(message) {
    const note = document.createElement("p");
    note.className = "game-shell__error";
    note.textContent = message;
    stage.appendChild(note);
  }
}

function overlapObbAabb(x, z, heading, box) {
  const hx = CAR_HALF_LENGTH;
  const hz = CAR_HALF_WIDTH;
  const c = Math.cos(heading);
  const s = Math.sin(heading);
  const axes = [
    { x: s, z: c },
    { x: c, z: -s },
    { x: 1, z: 0 },
    { x: 0, z: 1 },
  ];
  const carCorners = [
    { x: x + s * hx + c * hz, z: z + c * hx - s * hz },
    { x: x + s * hx - c * hz, z: z + c * hx + s * hz },
    { x: x - s * hx + c * hz, z: z - c * hx - s * hz },
    { x: x - s * hx - c * hz, z: z - c * hx + s * hz },
  ];
  const boxCorners = [
    { x: box.minX, z: box.minZ },
    { x: box.maxX, z: box.minZ },
    { x: box.minX, z: box.maxZ },
    { x: box.maxX, z: box.maxZ },
  ];

  let minDepth = Infinity;
  let nx = 0;
  let nz = 0;

  for (const axis of axes) {
    const len = Math.hypot(axis.x, axis.z) || 1;
    const ax = axis.x / len;
    const az = axis.z / len;
    let carMin = Infinity;
    let carMax = -Infinity;
    for (const p of carCorners) {
      const proj = p.x * ax + p.z * az;
      if (proj < carMin) carMin = proj;
      if (proj > carMax) carMax = proj;
    }
    let boxMin = Infinity;
    let boxMax = -Infinity;
    for (const p of boxCorners) {
      const proj = p.x * ax + p.z * az;
      if (proj < boxMin) boxMin = proj;
      if (proj > boxMax) boxMax = proj;
    }
    const overlap = Math.min(carMax, boxMax) - Math.max(carMin, boxMin);
    if (overlap <= 0) return null;
    if (overlap < minDepth) {
      minDepth = overlap;
      const center = (carMin + carMax) * 0.5 - (boxMin + boxMax) * 0.5;
      const sign = center >= 0 ? 1 : -1;
      nx = ax * sign;
      nz = az * sign;
    }
  }
  return { nx, nz, depth: minDepth + 0.02 };
}

function makeWorld() {
  const group = new THREE.Group();
  const size = 420;
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#7a7368";
  ctx.fillRect(0, 0, 512, 512);
  ctx.strokeStyle = "rgba(201, 165, 106, 0.16)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(256, 0);
  ctx.lineTo(256, 512);
  ctx.moveTo(0, 256);
  ctx.lineTo(512, 256);
  ctx.stroke();
  ctx.strokeStyle = "rgba(246, 239, 224, 0.08)";
  ctx.lineWidth = 1;
  for (let i = 0; i <= 512; i += 64) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 512);
    ctx.moveTo(0, i);
    ctx.lineTo(512, i);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(size / 8, size / 8);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  const mat = new THREE.MeshStandardMaterial({
    map: tex,
    color: 0xffffff,
    roughness: 0.92,
    metalness: 0.04,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(size, size), mat);
  mesh.rotation.x = -Math.PI / 2;
  mesh.receiveShadow = true;
  group.add(mesh);

  const colliders = [];
  addRoads(group, colliders);
  const buildingStart = colliders.length;
  addBuildings(group, colliders);

  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(WORLD_LIMIT + 1.2, 0.7, 8, 96),
    new THREE.MeshStandardMaterial({
      color: 0x5a5248,
      roughness: 0.85,
      metalness: 0.06,
    })
  );
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.35;
  ring.receiveShadow = true;
  group.add(ring);

  return { group, colliders, buildingStart };
}

function clamp01(value) {
  return Math.min(1, Math.max(0, value));
}
