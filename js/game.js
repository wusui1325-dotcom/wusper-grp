import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

const CAR_URL = new URL("../assets/vehicles/car.glb", import.meta.url).href;
const WHEEL_RADIUS = 0.334;
const MAX_SPEED = 28;
const MAX_REVERSE = 9;
const ACCEL = 16;
const BRAKE = 28;
const COAST = 4;
const MAX_STEER = 0.55;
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
  renderer.toneMappingExposure = 1.05;
  renderer.setClearColor(0x0b0d10, 1);
  renderer.domElement.tabIndex = -1;
  stage.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x0b0d10, 0.012);
  scene.background = new THREE.Color(0x0b0d10);

  const camera = new THREE.PerspectiveCamera(55, 1, 0.1, 600);
  const camPos = new THREE.Vector3(0, 4.2, -7.5);
  const camTarget = new THREE.Vector3();
  const desiredCam = new THREE.Vector3();
  const lookAt = new THREE.Vector3();
  const _steerQ = new THREE.Quaternion();
  const _spinQ = new THREE.Quaternion();
  const _yAxis = new THREE.Vector3(0, 1, 0);
  const _xAxis = new THREE.Vector3(1, 0, 0);

  const hemi = new THREE.HemisphereLight(0xc9b89a, 0x1a1410, 0.7);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xf0e2c4, 1.35);
  sun.position.set(-18, 28, 10);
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

  const world = makeWorld();
  scene.add(world.group);
  const colliders = world.colliders;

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
    camPos.set(0, 4.2, -7.5);
    camera.position.copy(camPos);
    camera.lookAt(0, 1.1, 0);
    if (speedEl) speedEl.textContent = "0";
  }

  function tick() {
    raf = 0;
    const dt = Math.min(clock.getDelta(), 0.05);
    if (running && car.ready) {
      stepDrive(dt);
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
    const steerInput = (keys.has("left") ? 1 : 0) - (keys.has("right") ? 1 : 0);

    if (accel) {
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
    let hitWall = false;

    for (const box of colliders) {
      const hit = overlapObbAabb(x, z, car.heading, box);
      if (!hit) continue;
      x += hit.nx * hit.depth;
      z += hit.nz * hit.depth;
      const into = forwardX * hit.nx + forwardZ * hit.nz;
      if (into * Math.sign(car.speed || 1) > 0) {
        hitWall = true;
      }
    }

    const radius = Math.hypot(x, z);
    if (radius > WORLD_LIMIT) {
      const scale = WORLD_LIMIT / radius;
      const nx = x / radius;
      const nz = z / radius;
      x *= scale;
      z *= scale;
      const into = forwardX * nx + forwardZ * nz;
      if (into * Math.sign(car.speed || 1) > 0) {
        hitWall = true;
      }
    }

    if (hitWall) {
      car.speed *= 0.28;
    }
    car.root.position.x = x;
    car.root.position.z = z;
  }

  function stepCamera(dt) {
    const back = 7.4;
    const height = 3.1;
    const lead = 3.2;
    desiredCam.set(
      car.root.position.x - Math.sin(car.heading) * back,
      car.root.position.y + height,
      car.root.position.z - Math.cos(car.heading) * back
    );
    const ease = 1 - Math.exp(-dt * 4.2);
    camPos.lerp(desiredCam, ease);
    lookAt.set(
      car.root.position.x + Math.sin(car.heading) * lead,
      car.root.position.y + 1.05,
      car.root.position.z + Math.cos(car.heading) * lead
    );
    camTarget.lerp(lookAt, ease);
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
    ["throttle", "brake", "left", "right"].forEach((action) => keys.delete(action));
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
  ctx.fillStyle = "#1a1612";
  ctx.fillRect(0, 0, 512, 512);
  ctx.strokeStyle = "rgba(201, 165, 106, 0.08)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(256, 0);
  ctx.lineTo(256, 512);
  ctx.moveTo(0, 256);
  ctx.lineTo(512, 256);
  ctx.stroke();
  ctx.strokeStyle = "rgba(246, 239, 224, 0.04)";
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

  // Central yard markings — original lot, not a city street grid.
  const yard = new THREE.Mesh(
    new THREE.CircleGeometry(28, 48),
    new THREE.MeshStandardMaterial({
      color: 0x161412,
      roughness: 0.95,
      metalness: 0.02,
    })
  );
  yard.rotation.x = -Math.PI / 2;
  yard.position.y = 0.02;
  yard.receiveShadow = true;
  group.add(yard);

  const layouts = [
    { x: -42, z: 18, w: 22, d: 12, h: 9 },
    { x: -44, z: 42, w: 16, d: 18, h: 14 },
    { x: 40, z: 16, w: 18, d: 14, h: 8 },
    { x: 46, z: 44, w: 14, d: 22, h: 16 },
    { x: -18, z: 58, w: 28, d: 10, h: 7 },
    { x: 16, z: 62, w: 20, d: 10, h: 11 },
    { x: -40, z: -22, w: 20, d: 14, h: 10 },
    { x: -46, z: -48, w: 14, d: 20, h: 18 },
    { x: 38, z: -20, w: 16, d: 12, h: 8 },
    { x: 44, z: -46, w: 22, d: 16, h: 13 },
    { x: -14, z: -60, w: 24, d: 10, h: 9 },
    { x: 18, z: -58, w: 18, d: 10, h: 7 },
    { x: -72, z: 8, w: 12, d: 30, h: 15 },
    { x: 74, z: -6, w: 12, d: 28, h: 12 },
    { x: -8, z: 92, w: 36, d: 14, h: 8 },
    { x: 10, z: -92, w: 32, d: 12, h: 10 },
    { x: -78, z: -36, w: 16, d: 16, h: 22 },
    { x: 80, z: 36, w: 14, d: 18, h: 20 },
  ];

  const palettes = [0x1c1a16, 0x241f18, 0x171614, 0x2a241b, 0x1a1814];
  const facade = makeFacadeTexture();
  const colliders = [];

  layouts.forEach((spec, i) => {
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(spec.w, spec.h, spec.d),
      new THREE.MeshStandardMaterial({
        color: palettes[i % palettes.length],
        map: facade,
        roughness: 0.86,
        metalness: 0.08,
      })
    );
    body.position.set(spec.x, spec.h / 2, spec.z);
    body.castShadow = true;
    body.receiveShadow = true;
    group.add(body);

    const roof = new THREE.Mesh(
      new THREE.BoxGeometry(spec.w * 0.96, 0.45, spec.d * 0.96),
      new THREE.MeshStandardMaterial({
        color: 0x12110f,
        roughness: 0.9,
        metalness: 0.05,
      })
    );
    roof.position.set(spec.x, spec.h + 0.2, spec.z);
    roof.castShadow = true;
    group.add(roof);

    colliders.push({
      minX: spec.x - spec.w / 2,
      maxX: spec.x + spec.w / 2,
      minZ: spec.z - spec.d / 2,
      maxZ: spec.z + spec.d / 2,
    });
  });

  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(WORLD_LIMIT + 1.2, 0.7, 8, 96),
    new THREE.MeshStandardMaterial({
      color: 0x2a241b,
      roughness: 0.85,
      metalness: 0.06,
    })
  );
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.35;
  ring.receiveShadow = true;
  group.add(ring);

  return { group, colliders };
}

function makeFacadeTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#2a241b";
  ctx.fillRect(0, 0, 256, 256);
  ctx.fillStyle = "rgba(12, 10, 8, 0.85)";
  for (let y = 16; y < 240; y += 28) {
    for (let x = 14; x < 240; x += 22) {
      ctx.fillRect(x, y, 12, 18);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  tex.anisotropy = 4;
  return tex;
}

function clamp01(value) {
  return Math.min(1, Math.max(0, value));
}
