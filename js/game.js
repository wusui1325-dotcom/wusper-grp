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

  const hemi = new THREE.HemisphereLight(0xc9b89a, 0x1a1410, 0.7);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xf0e2c4, 1.35);
  sun.position.set(-18, 28, 10);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.near = 2;
  sun.shadow.camera.far = 80;
  sun.shadow.camera.left = -30;
  sun.shadow.camera.right = 30;
  sun.shadow.camera.top = 30;
  sun.shadow.camera.bottom = -30;
  sun.shadow.bias = -0.0004;
  scene.add(sun);

  const ground = makeGround();
  scene.add(ground);

  const keys = new Set();
  const car = {
    ready: false,
    root: new THREE.Group(),
    heading: 0,
    speed: 0,
    steer: 0,
    wheels: [],
  };
  scene.add(car.root);

  let audio = null;
  let running = false;
  let raf = 0;
  let failed = false;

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
  }

  function resetCar() {
    car.heading = 0;
    car.speed = 0;
    car.steer = 0;
    car.root.position.set(0, 0, 0);
    car.root.rotation.set(0, 0, 0);
    camPos.set(0, 4.2, -7.5);
    camera.position.copy(camPos);
    camera.lookAt(0, 1.1, 0);
  }

  function tick() {
    raf = 0;
    const dt = Math.min(clock.getDelta(), 0.05);
    if (running && car.ready) {
      stepDrive(dt);
      stepCamera(dt);
      if (audio) audio.setRunning(true, car.speed);
    }
    renderer.render(scene, camera);
    if (running) raf = requestAnimationFrame(tick);
  }

  function stepDrive(dt) {
    const accel = keys.has("throttle") ? 1 : 0;
    const brake = keys.has("brake") ? 1 : 0;
    const steerInput = (keys.has("left") ? 1 : 0) - (keys.has("right") ? 1 : 0);

    const speedLimit = accel ? MAX_SPEED : MAX_REVERSE;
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
      const turn = car.steer * (car.speed / Math.max(speedLimit, 1)) * 2.2;
      car.heading += turn * dt;
    }

    car.root.rotation.y = car.heading;
    const forwardX = Math.sin(car.heading);
    const forwardZ = Math.cos(car.heading);
    car.root.position.x += forwardX * car.speed * dt;
    car.root.position.z += forwardZ * car.speed * dt;

    const spin = (car.speed * dt) / WHEEL_RADIUS;
    for (const wheel of car.wheels) {
      wheel.object.rotation.y = wheel.front ? car.steer : 0;
      wheel.object.rotation.x -= spin;
    }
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
    const source = named.length ? named : [];
    const wheels = source.map((object) => {
      const pos = new THREE.Vector3();
      object.getWorldPosition(pos);
      root.worldToLocal(pos);
      object.rotation.order = "YXZ";
      // Classify by position, not node name: this file's fl/fr labels are swapped.
      return {
        object,
        front: pos.z > 0,
        right: pos.x > 0,
      };
    });
    return wheels;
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

function makeGround() {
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
  return group;
}

function clamp01(value) {
  return Math.min(1, Math.max(0, value));
}
