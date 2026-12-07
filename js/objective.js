import * as THREE from "three";

// Short completable route: north gold marker, then a marker near the
// east way-beacon, then back near the spawn. Markers have no colliders.

export const MARKER = { x: 0, z: 57 };
export const MARKER_EAST = { x: 19.2, z: 57 };
export const MARKER_HOME = { x: 0, z: 0 };

const GOLD_ARRIVE = 5.8;
const EAST_ARRIVE = 5.0;
const HOME_ARRIVE = 5.8;
const HOLD = 1.15;

const TEXT = {
  gold: "開到北街盡頭的金色標記",
  goldDone: "已到達標記點",
  east: "開到東側燈塔附近的標記",
  eastDone: "已到達東側標記",
  home: "開回起點附近的標記",
  homeDone: "已完成這條路線",
};

export function createObjective({ scene, getVolume }) {
  const gold = buildMarker({ radius: 4.2, beam: 11, light: 2.1, lightRange: 20, sealY: 2.55 });
  gold.group.name = "objective-marker";
  gold.group.position.set(MARKER.x, 0, MARKER.z);
  scene.add(gold.group);

  const east = buildMarker({ radius: 3.2, beam: 8, light: 1.6, lightRange: 14, sealY: 2.15 });
  east.group.name = "objective-marker-east";
  east.group.position.set(MARKER_EAST.x, 0, MARKER_EAST.z);
  scene.add(east.group);

  const home = buildMarker({ radius: 3.2, beam: 8, light: 1.6, lightRange: 14, sealY: 2.15 });
  home.group.name = "objective-marker-home";
  home.group.position.set(MARKER_HOME.x, 0, MARKER_HOME.z);
  scene.add(home.group);

  const hud = ensureHud();
  let stage = 0;
  let time = 0;
  let hold = 0;
  const chimed = new Set();

  function applyStage() {
    gold.setComplete(stage >= 1);
    east.group.visible = stage >= 2;
    home.group.visible = stage >= 4;
    east.setComplete(stage >= 3);
    home.setComplete(stage >= 5);

    if (stage === 0) setHud(hud, TEXT.gold, false);
    else if (stage === 1) setHud(hud, TEXT.goldDone, true);
    else if (stage === 2) setHud(hud, TEXT.east, false);
    else if (stage === 3) setHud(hud, TEXT.eastDone, true);
    else if (stage === 4) setHud(hud, TEXT.home, false);
    else setHud(hud, TEXT.homeDone, true);
  }

  function reset() {
    stage = 0;
    time = 0;
    hold = 0;
    chimed.clear();
    applyStage();
  }

  function chime(key, notes) {
    if (chimed.has(key)) return;
    chimed.add(key);
    playChime(typeof getVolume === "function" ? getVolume() : 80, notes);
  }

  function reach(next, key, notes) {
    stage = next;
    hold = 0;
    applyStage();
    chime(key, notes);
  }

  function step(dt, pos) {
    time += dt;
    gold.pulse(time, stage >= 1);
    if (east.group.visible) east.pulse(time, stage >= 3);
    if (home.group.visible) home.pulse(time, stage >= 5);

    if (stage === 1 || stage === 3) {
      hold += dt;
      if (hold >= HOLD) {
        hold = 0;
        stage += 1;
        applyStage();
      }
      return;
    }
    if (stage >= 5 || !pos) return;

    if (stage === 0 && Math.hypot(pos.x - MARKER.x, pos.z - MARKER.z) <= GOLD_ARRIVE) {
      reach(1, "gold", [523.25, 783.99]);
    } else if (stage === 2 && Math.hypot(pos.x - MARKER_EAST.x, pos.z - MARKER_EAST.z) <= EAST_ARRIVE) {
      reach(3, "east", [440, 659.25]);
    } else if (stage === 4 && Math.hypot(pos.x - MARKER_HOME.x, pos.z - MARKER_HOME.z) <= HOME_ARRIVE) {
      reach(5, "home", [523.25, 659.25, 880]);
    }
  }

  reset();
  return { step, reset };
}

function buildMarker({ radius, beam, light, lightRange, sealY }) {
  const group = new THREE.Group();

  const ringMat = new THREE.MeshStandardMaterial({
    color: 0xc9a56a,
    emissive: 0xc9a56a,
    emissiveIntensity: 0.55,
    metalness: 0.55,
    roughness: 0.32,
  });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(radius, 0.08, 10, 48), ringMat);
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.06;
  ring.receiveShadow = true;
  group.add(ring);

  const pad = new THREE.Mesh(
    new THREE.CircleGeometry(radius - 0.5, 32),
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
  const seal = new THREE.Mesh(new THREE.OctahedronGeometry(0.55 * (radius / 4.2), 0), sealMat);
  seal.position.y = sealY;
  seal.castShadow = true;
  group.add(seal);

  const beamMat = new THREE.MeshBasicMaterial({
    color: 0xf0d7a0,
    transparent: true,
    opacity: 0.16,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const beamMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.16, 0.55 * (radius / 4.2), beam, 12, 1, true),
    beamMat
  );
  beamMesh.position.y = sealY + beam * 0.33;
  group.add(beamMesh);

  const point = new THREE.PointLight(0xffe2a8, light, lightRange, 2);
  point.position.y = sealY + 0.55;
  group.add(point);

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
      point.intensity = (isDone ? light * 0.67 : light * 0.86) + wave * (light * 0.24);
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

function playChime(volume, notes) {
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return;
  const ctx = new AudioCtx();
  const master = ctx.createGain();
  const level = Math.min(1, Math.max(0, (volume || 0) / 100)) * 0.12;
  master.gain.value = level;
  master.connect(ctx.destination);
  (notes || [523.25, 783.99]).forEach((freq, i) => {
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
  window.setTimeout(() => ctx.close(), 900);
}
