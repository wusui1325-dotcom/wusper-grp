import * as THREE from "three";

// First completable goal: drive to a marked point at the north end of the
// main street. The marker has no collider, so it does not change driving.

export const MARKER = { x: 0, z: 57 };
const ARRIVE = 5.8;

const IDLE = "開到北街盡頭的金色標記";
const DONE = "已到達標記點";

export function createObjective({ scene, getVolume }) {
  const marker = buildMarker();
  marker.group.position.set(MARKER.x, 0, MARKER.z);
  scene.add(marker.group);

  const hud = ensureHud();
  let done = false;
  let time = 0;
  let chimed = false;

  function reset() {
    done = false;
    time = 0;
    chimed = false;
    setHud(hud, IDLE, false);
    marker.setComplete(false);
  }

  function step(dt, pos) {
    time += dt;
    marker.pulse(time, done);
    if (done || !pos) return;
    if (Math.hypot(pos.x - MARKER.x, pos.z - MARKER.z) <= ARRIVE) {
      done = true;
      setHud(hud, DONE, true);
      marker.setComplete(true);
      if (!chimed) {
        chimed = true;
        playChime(typeof getVolume === "function" ? getVolume() : 80);
      }
    }
  }

  reset();
  return { step, reset };
}

function buildMarker() {
  const group = new THREE.Group();
  group.name = "objective-marker";

  const ringMat = new THREE.MeshStandardMaterial({
    color: 0xc9a56a,
    emissive: 0xc9a56a,
    emissiveIntensity: 0.55,
    metalness: 0.55,
    roughness: 0.32,
  });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(4.2, 0.08, 10, 48), ringMat);
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.06;
  ring.receiveShadow = true;
  group.add(ring);

  const pad = new THREE.Mesh(
    new THREE.CircleGeometry(3.7, 32),
    new THREE.MeshStandardMaterial({
      color: 0x3a342c,
      emissive: 0x2a2116,
      emissiveIntensity: 0.2,
      metalness: 0.08,
      roughness: 0.86,
    })
  );
  pad.rotation.x = -Math.PI / 2;
  pad.position.y = 0.04;
  pad.receiveShadow = true;
  group.add(pad);

  const sealMat = new THREE.MeshStandardMaterial({
    color: 0xe8c37a,
    emissive: 0xd4a24c,
    emissiveIntensity: 0.7,
    metalness: 0.62,
    roughness: 0.28,
  });
  const seal = new THREE.Mesh(new THREE.OctahedronGeometry(0.55, 0), sealMat);
  seal.position.y = 2.55;
  seal.castShadow = true;
  group.add(seal);

  const beamMat = new THREE.MeshBasicMaterial({
    color: 0xf0d7a0,
    transparent: true,
    opacity: 0.16,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.55, 11, 12, 1, true), beamMat);
  beam.position.y = 6.2;
  group.add(beam);

  const light = new THREE.PointLight(0xffe2a8, 2.1, 20, 2);
  light.position.y = 3.1;
  group.add(light);

  return {
    group,
    setComplete(on) {
      ringMat.color.set(on ? 0xf6efe0 : 0xc9a56a);
      ringMat.emissive.set(on ? 0xf0e6d4 : 0xc9a56a);
      sealMat.color.set(on ? 0xfff8ea : 0xe8c37a);
      beamMat.opacity = on ? 0.22 : 0.16;
    },
    pulse(time, isDone) {
      const wave = 0.5 + 0.5 * Math.sin(time * (isDone ? 1.4 : 3.1));
      ringMat.emissiveIntensity = (isDone ? 0.4 : 0.45) + wave * (isDone ? 0.18 : 0.35);
      sealMat.emissiveIntensity = (isDone ? 0.45 : 0.55) + wave * 0.28;
      seal.rotation.y = time * (isDone ? 0.35 : 0.7);
      beamMat.opacity = (isDone ? 0.14 : 0.11) + wave * 0.1;
      light.intensity = (isDone ? 1.4 : 1.8) + wave * 0.5;
    },
  };
}

function ensureHud() {
  let el = document.querySelector("#screen-game .game-shell__objective");
  if (el) return el;
  const shell = document.querySelector("#screen-game .game-shell");
  if (!shell) return null;
  el = document.createElement("p");
  el.className = "game-shell__objective";
  el.setAttribute("role", "status");
  shell.appendChild(el);
  return el;
}

function setHud(el, text, done) {
  if (!el) return;
  el.textContent = text;
  el.classList.toggle("is-done", done);
}

function playChime(volume) {
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return;
  const ctx = new AudioCtx();
  const master = ctx.createGain();
  const level = Math.min(1, Math.max(0, (volume || 0) / 100)) * 0.12;
  master.gain.value = level;
  master.connect(ctx.destination);
  const notes = [523.25, 783.99];
  notes.forEach((freq, i) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.value = freq;
    const t0 = ctx.currentTime + i * 0.12;
    gain.gain.setValueAtTime(0, t0);
    gain.gain.linearRampToValueAtTime(1, t0 + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.38);
    osc.connect(gain);
    gain.connect(master);
    osc.start(t0);
    osc.stop(t0 + 0.4);
  });
  window.setTimeout(() => ctx.close(), 800);
}
