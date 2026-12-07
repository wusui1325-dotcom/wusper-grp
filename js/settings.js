(function () {
  const STORAGE_KEY = "grp.settings";
  const defaults = { masterVolume: 80, quality: "high" };
  const qualityValues = ["high", "medium", "low"];
  const listeners = [];

  function clampVolume(value) {
    const n = Number(value);
    if (!Number.isFinite(n)) return defaults.masterVolume;
    return Math.min(100, Math.max(0, Math.round(n)));
  }

  function normalizeQuality(value) {
    return qualityValues.includes(value) ? value : defaults.quality;
  }

  function loadSettings() {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return { ...defaults };
      const data = JSON.parse(raw);
      return {
        masterVolume: clampVolume(data.masterVolume),
        quality: normalizeQuality(data.quality),
      };
    } catch (err) {
      return { ...defaults };
    }
  }

  function saveSettings() {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    listeners.forEach((fn) => fn(getSnapshot()));
  }

  function getSnapshot() {
    return { masterVolume: state.masterVolume, quality: state.quality };
  }

  const state = loadSettings();

  window.GrpSettings = {
    get: getSnapshot,
    onChange(fn) {
      listeners.push(fn);
    },
  };

  const volume = document.querySelector("[data-setting='master-volume']");
  const volumeValue = document.querySelector("[data-setting-value='master-volume']");

  function renderVolume(value) {
    const next = clampVolume(value);
    if (volume) {
      volume.value = String(next);
      volume.setAttribute("aria-valuetext", String(next));
    }
    if (volumeValue) volumeValue.textContent = String(next);
    return next;
  }

  renderVolume(state.masterVolume);

  if (volume) {
    volume.addEventListener("input", () => {
      state.masterVolume = renderVolume(volume.value);
      saveSettings();
    });
  }

  const quality = document.querySelector("[data-setting='quality']");
  if (quality) {
    quality.value = state.quality;
    quality.addEventListener("change", () => {
      state.quality = normalizeQuality(quality.value);
      saveSettings();
    });
  }

  const fullscreen = document.querySelector("[data-setting='fullscreen']");

  function isFullscreen() {
    return Boolean(document.fullscreenElement || document.webkitFullscreenElement);
  }

  function requestFullscreen() {
    const el = document.documentElement;
    const fn = el.requestFullscreen || el.webkitRequestFullscreen;
    return fn ? fn.call(el) : Promise.resolve();
  }

  function exitFullscreen() {
    const fn = document.exitFullscreen || document.webkitExitFullscreen;
    return fn ? fn.call(document) : Promise.resolve();
  }

  function syncFullscreenSwitch() {
    if (fullscreen) fullscreen.checked = isFullscreen();
  }

  if (fullscreen) {
    syncFullscreenSwitch();
    document.addEventListener("fullscreenchange", syncFullscreenSwitch);
    document.addEventListener("webkitfullscreenchange", syncFullscreenSwitch);
    fullscreen.addEventListener("change", () => {
      const want = fullscreen.checked;
      const go = want && !isFullscreen()
        ? requestFullscreen()
        : !want && isFullscreen()
          ? exitFullscreen()
          : Promise.resolve();
      Promise.resolve(go).catch(() => {
        syncFullscreenSwitch();
      });
    });
  }
})();
