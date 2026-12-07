import * as THREE from "three";

// Short route, then cargo, then a final return to the spawn court.
// A HUD arrow points toward the current marker. Markers have no colliders.
// Timed runs add seconds when the car first hits a building or an NPC car.

export const MARKER = { x: 0, z: 57 };
export const MARKER_EAST = { x: 19.2, z: 57 };
export const MARKER_HOME = { x: 0, z: 0 };
export const MARKER_PICKUP = { x: -25.05, z: -19.0 };
export const MARKER_DROP = { x: 9.825, z: -18.9 };

const GOLD_ARRIVE = 5.8;
const EAST_ARRIVE = 5.0;
const HOME_ARRIVE = 5.8;
const PICKUP_ARRIVE = 3.1;
const DROP_ARRIVE = 2.6;
const HOLD = 1.15;
const PENALTY_BUILDING = 2;
const PENALTY_NPC = 3;

const TEXT = {
  gold: "開到北街盡頭的金色標記",
  goldDone: "已到達標記點",
  east: "開到東側燈塔附近的標記",
  eastDone: "已到達東側標記",
  home: "開回起點附近的標記",
  homeDone: "已回到起點",
  pick: "開進南側西邊的屋子取貨",
  pickDone: "已取貨",
  drop: "把貨開到南側東邊的屋子交貨",
  dropDone: "已交貨",
  returnHome: "開回起點石庭",
  allDone: "已完成全部路線",
};

function activeTarget(stage) {
  if (stage === 0) return MARKER;
  if (stage === 2) return MARKER_EAST;
  if (stage === 4 || stage === 10) return MARKER_HOME;
  if (stage === 6) return MARKER_PICKUP;
  if (stage === 8) return MARKER_DROP;
  return null;
}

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

  const pickup = buildCargoStop();
  pickup.group.position.set(MARKER_PICKUP.x, 0, MARKER_PICKUP.z);
  scene.add(pickup.group);

  const drop = buildCargoStop();
  drop.group.position.set(MARKER_DROP.x, 0, MARKER_DROP.z);
  scene.add(drop.group);

  const hud = ensureHud();
  const bearing = ensureBearing();
  let stage = 0;
  let time = 0;
  let hold = 0;
  const chimed = new Set();
  let runClock = 0;
  let runLive = false;
  let recorded = false;
  let penalty = 0;
  let touchingBuilding = false;
  let touchingNpc = false;
  let times = null;

  function applyStage() {
    gold.setComplete(stage >= 1);
    east.group.visible = stage >= 2;
    home.group.visible = stage >= 4;
    east.setComplete(stage >= 3);
    home.setComplete((stage >= 5 && stage < 10) || stage >= 11);
    pickup.group.visible = stage >= 6;
    drop.group.visible = stage >= 8;
    pickup.setComplete(stage >= 7);
    pickup.setCrateVisible(stage === 6);
    drop.setComplete(stage >= 9);
    drop.setCrateVisible(stage >= 9);

    if (stage === 0) setHud(hud, TEXT.gold, false);
    else if (stage === 1) setHud(hud, TEXT.goldDone, true);
    else if (stage === 2) setHud(hud, TEXT.east, false);
    else if (stage === 3) setHud(hud, TEXT.eastDone, true);
    else if (stage === 4) setHud(hud, TEXT.home, false);
    else if (stage === 5) setHud(hud, TEXT.homeDone, true);
    else if (stage === 6) setHud(hud, TEXT.pick, false);
    else if (stage === 7) setHud(hud, TEXT.pickDone, true);
    else if (stage === 8) setHud(hud, TEXT.drop, false);
    else if (stage === 9) setHud(hud, TEXT.dropDone, true);
    else if (stage === 10) setHud(hud, TEXT.returnHome, false);
    else setHud(hud, TEXT.allDone, true);
  }

  function tickRun(dt, pos) {
    if (stage >= 11) {
      if (!recorded) {
        recorded = true;
        runLive = false;
        const best = saveBest(runClock);
        setTimes(times, runClock, best, true, penalty);
      }
      return;
    }
    if (!runLive) {
      if (pos && Math.hypot(pos.x - MARKER_HOME.x, pos.z - MARKER_HOME.z) > 1.2) {
        runLive = true;
      } else {
        setTimes(times, 0, readBest(), false, penalty);
        return;
      }
    }
    runClock += dt;
    setTimes(times, runClock, readBest(), false, penalty);
  }

  function reset() {
    stage = 0;
    time = 0;
    hold = 0;
    chimed.clear();
    runClock = 0;
    runLive = false;
    recorded = false;
    penalty = 0;
    touchingBuilding = false;
    touchingNpc = false;
    applyStage();
    setBearing(bearing, null, null, null);
    setTimes(times, 0, readBest(), false, penalty);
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

  function noteCollision(hitBuilding, hitNpc) {
    if (!runLive || stage >= 11 || recorded) {
      touchingBuilding = !!hitBuilding;
      touchingNpc = !!hitNpc;
      return;
    }
    if (hitBuilding && !touchingBuilding) addPenalty(PENALTY_BUILDING);
    if (hitNpc && !touchingNpc) addPenalty(PENALTY_NPC);
    touchingBuilding = !!hitBuilding;
    touchingNpc = !!hitNpc;
  }

  function addPenalty(seconds) {
    penalty += seconds;
    runClock += seconds;
    setTimes(times, runClock, readBest(), false, penalty);
  }

  function step(dt, pos, heading) {
    time += dt;
    tickRun(dt, pos);
    gold.pulse(time, stage >= 1);
    if (east.group.visible) east.pulse(time, stage >= 3);
    if (home.group.visible) home.pulse(time, stage >= 11 ? true : stage >= 5 && stage < 10);
    if (pickup.group.visible) pickup.pulse(time, stage >= 7);
    if (drop.group.visible) drop.pulse(time, stage >= 9);

    if (stage === 1 || stage === 3 || stage === 5 || stage === 7 || stage === 9) {
      setBearing(bearing, null, null, null);
      hold += dt;
      if (hold >= HOLD) {
        hold = 0;
        stage += 1;
        applyStage();
      }
      return;
    }

    setBearing(bearing, pos, heading, activeTarget(stage));

    if (stage >= 11 || !pos) return;

    if (stage === 0 && Math.hypot(pos.x - MARKER.x, pos.z - MARKER.z) <= GOLD_ARRIVE) {
      reach(1, "gold", [523.25, 783.99]);
    } else if (stage === 2 && Math.hypot(pos.x - MARKER_EAST.x, pos.z - MARKER_EAST.z) <= EAST_ARRIVE) {
      reach(3, "east", [440, 659.25]);
    } else if (stage === 4 && Math.hypot(pos.x - MARKER_HOME.x, pos.z - MARKER_HOME.z) <= HOME_ARRIVE) {
      reach(5, "home", [523.25, 659.25, 880]);
    } else if (stage === 6 && Math.hypot(pos.x - MARKER_PICKUP.x, pos.z - MARKER_PICKUP.z) <= PICKUP_ARRIVE) {
      reach(7, "pick", [392, 523.25]);
    } else if (stage === 8 && Math.hypot(pos.x - MARKER_DROP.x, pos.z - MARKER_DROP.z) <= DROP_ARRIVE) {
      reach(9, "drop", [523.25, 659.25, 783.99]);
    } else if (stage === 10 && Math.hypot(pos.x - MARKER_HOME.x, pos.z - MARKER_HOME.z) <= HOME_ARRIVE) {
      reach(11, "returnHome", [523.25, 659.25, 880]);
    }
  }

  times = ensureTimes(() => reset());
  reset();
  return { step, reset, noteCollision };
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

function buildCargoStop() {
  const group = new THREE.Group();
  group.name = "objective-cargo";

  const ringMat = new THREE.MeshStandardMaterial({
    color: 0x6aaaa4,
    emissive: 0x3e8f88,
    emissiveIntensity: 0.5,
    metalness: 0.45,
    roughness: 0.36,
  });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(2.05, 0.07, 10, 40), ringMat);
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.06;
  ring.receiveShadow = true;
  group.add(ring);

  const pad = new THREE.Mesh(
    new THREE.CircleGeometry(1.75, 28),
    new THREE.MeshStandardMaterial({
      color: 0x2c3534,
      emissive: 0x16302e,
      emissiveIntensity: 0.18,
      metalness: 0.08,
      roughness: 0.86,
    })
  );
  pad.rotation.x = -Math.PI / 2;
  pad.position.y = 0.04;
  pad.receiveShadow = true;
  group.add(pad);

  const sealMat = new THREE.MeshStandardMaterial({
    color: 0x9fd9d2,
    emissive: 0x4eaaa2,
    emissiveIntensity: 0.62,
    metalness: 0.5,
    roughness: 0.3,
  });
  const seal = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), sealMat);
  seal.position.y = 1.55;
  seal.castShadow = true;
  group.add(seal);

  const beamMat = new THREE.MeshBasicMaterial({
    color: 0xbfeae4,
    transparent: true,
    opacity: 0.14,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.32, 2.7, 12, 1, true), beamMat);
  beam.position.y = 1.55;
  group.add(beam);

  const light = new THREE.PointLight(0xb7e4dc, 0.85, 8, 2);
  light.position.y = 1.6;
  group.add(light);

  const crate = buildCrate();
  crate.position.set(-1.15, 0, 0);
  group.add(crate);

  return {
    group,
    setComplete(on) {
      ringMat.color.set(on ? 0xd8f4f0 : 0x6aaaa4);
      ringMat.emissive.set(on ? 0xc5ebe6 : 0x3e8f88);
      sealMat.color.set(on ? 0xeffaf7 : 0x9fd9d2);
      beamMat.opacity = on ? 0.2 : 0.14;
    },
    setCrateVisible(on) {
      crate.visible = on;
    },
    pulse(time, isDone) {
      const wave = 0.5 + 0.5 * Math.sin(time * (isDone ? 1.4 : 3.1));
      ringMat.emissiveIntensity = (isDone ? 0.35 : 0.42) + wave * (isDone ? 0.16 : 0.32);
      sealMat.emissiveIntensity = (isDone ? 0.4 : 0.52) + wave * 0.26;
      seal.rotation.y = time * (isDone ? 0.35 : 0.7);
      beamMat.opacity = (isDone ? 0.12 : 0.1) + wave * 0.08;
      light.intensity = (isDone ? 0.55 : 0.8) + wave * 0.22;
    },
  };
}

function buildCrate() {
  const crate = new THREE.Group();
  crate.name = "objective-crate";
  const wood = new THREE.MeshStandardMaterial({
    color: 0x8a6a3b,
    emissive: 0x2a1c0c,
    emissiveIntensity: 0.12,
    metalness: 0.08,
    roughness: 0.78,
  });
  const band = new THREE.MeshStandardMaterial({
    color: 0x4a5f5c,
    metalness: 0.35,
    roughness: 0.48,
  });
  const box = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.4, 0.5), wood);
  box.position.y = 0.22;
  box.castShadow = true;
  box.receiveShadow = true;
  crate.add(box);
  const strap = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.06, 0.12), band);
  strap.position.y = 0.3;
  crate.add(strap);
  return crate;
}


function ensureBearing() {
  let el = document.querySelector("#screen-game .game-shell__bearing");
  if (el) return el;
  const shell = document.querySelector("#screen-game .game-shell");
  if (!shell) return null;
  el = document.createElement("div");
  el.className = "game-shell__bearing is-idle";
  el.setAttribute("aria-hidden", "true");
  el.innerHTML =
    '<span class="game-shell__bearing-disc"></span><span class="game-shell__bearing-arrow"></span>';
  shell.appendChild(el);
  return el;
}

function setBearing(el, pos, heading, target) {
  if (!el) return;
  if (!pos || !target || heading == null || !Number.isFinite(heading)) {
    el.classList.add("is-idle");
    return;
  }
  const dx = target.x - pos.x;
  const dz = target.z - pos.z;
  if (dx * dx + dz * dz < 0.36) {
    el.classList.add("is-idle");
    return;
  }
  const deg = ((Math.atan2(dx, dz) - heading) * 180) / Math.PI;
  el.classList.remove("is-idle");
  el.style.transform = `translateX(-50%) rotate(${deg}deg)`;
}


const BEST_KEY = "grp.bestTime";

function readBest() {
  try {
    const n = Number(window.localStorage.getItem(BEST_KEY));
    return Number.isFinite(n) && n > 0 ? n : 0;
  } catch (err) {
    return 0;
  }
}

function saveBest(seconds) {
  const prev = readBest();
  const best = prev && seconds >= prev ? prev : seconds;
  try {
    window.localStorage.setItem(BEST_KEY, String(best));
  } catch (err) {
    // Ignore quota or private-mode failures; the current run still shows.
  }
  return best;
}

function formatTime(seconds) {
  const t = Math.max(0, seconds);
  const m = Math.floor(t / 60);
  const s = (t - m * 60).toFixed(1).padStart(4, "0");
  return `${m}:${s}`;
}

function ensureTimes(onRerun) {
  let root = document.querySelector("#screen-game .game-shell__times");
  if (!root) {
    const shell = document.querySelector("#screen-game .game-shell");
    if (!shell) return null;
    root = document.createElement("div");
    root.className = "game-shell__times";
    root.innerHTML =
      '<p class="game-shell__time" role="status"></p>' +
      '<p class="game-shell__penalty" hidden></p>' +
      '<p class="game-shell__best"></p>' +
      '<button type="button" class="game-shell__rerun">再跑一輪</button>';
    shell.appendChild(root);
  }
  if (!root.querySelector(".game-shell__penalty")) {
    const best = root.querySelector(".game-shell__best");
    const penaltyEl = document.createElement("p");
    penaltyEl.className = "game-shell__penalty";
    penaltyEl.hidden = true;
    if (best) root.insertBefore(penaltyEl, best);
    else root.appendChild(penaltyEl);
  }
  const btn = root.querySelector(".game-shell__rerun");
  if (btn) {
    btn.onclick = (event) => {
      event.preventDefault();
      onRerun();
    };
  }
  return {
    root,
    time: root.querySelector(".game-shell__time"),
    penalty: root.querySelector(".game-shell__penalty"),
    best: root.querySelector(".game-shell__best"),
    btn,
  };
}

function setTimes(ui, current, best, done, added = 0) {
  if (!ui) return;
  ui.root.classList.toggle("is-done", done);
  ui.root.classList.toggle("is-idle", !done && current <= 0);
  if (ui.time) {
    ui.time.textContent = done ? `完成 ${formatTime(current)}` : current > 0 ? formatTime(current) : "";
  }
  if (ui.penalty) {
    ui.penalty.hidden = !done;
    ui.penalty.textContent = done ? `碰撞加罰 +${Math.max(0, added).toFixed(1)} 秒` : "";
  }
  if (ui.best) {
    ui.best.textContent = best > 0 ? `最佳 ${formatTime(best)}` : "";
  }
  if (ui.btn) ui.btn.hidden = !done;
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
