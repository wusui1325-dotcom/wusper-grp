(function () {
  const STORAGE_KEY = "grp.settings";
  const defaults = { masterVolume: 80 };

  function clampVolume(value) {
    const n = Number(value);
    if (!Number.isFinite(n)) return defaults.masterVolume;
    return Math.min(100, Math.max(0, Math.round(n)));
  }

  function loadSettings() {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return { masterVolume: defaults.masterVolume };
      const data = JSON.parse(raw);
      return { masterVolume: clampVolume(data.masterVolume) };
    } catch (err) {
      return { masterVolume: defaults.masterVolume };
    }
  }

  function saveSettings(next) {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  }

  const state = loadSettings();

  window.GrpSettings = {
    get() {
      return { masterVolume: state.masterVolume };
    },
  };

  const settingsItem = document.querySelector('[data-menu-item="settings"]');
  if (settingsItem) {
    settingsItem.addEventListener("click", () => {
      if (!window.GrpShell) return;
      window.GrpShell.showScreen("settings");
      const volume = document.getElementById("setting-master-volume");
      if (volume) {
        volume.focus();
      } else {
        const title = document.getElementById("settings-title");
        if (title) {
          title.setAttribute("tabindex", "-1");
          title.focus();
        }
      }
    });
  }

  const back = document.getElementById("settings-back");
  if (back) {
    back.addEventListener("click", () => {
      if (!window.GrpShell) return;
      window.GrpShell.showScreen("menu");
      if (settingsItem) settingsItem.focus();
    });
  }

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
      saveSettings(state);
    });
  }

  const fullscreen = document.querySelector("[data-setting='fullscreen']");

  function isFullscreen() {
    return Boolean(document.fullscreenElement);
  }

  function syncFullscreenSwitch() {
    if (fullscreen) fullscreen.checked = isFullscreen();
  }

  if (fullscreen) {
    syncFullscreenSwitch();
    document.addEventListener("fullscreenchange", syncFullscreenSwitch);
    fullscreen.addEventListener("change", () => {
      const want = fullscreen.checked;
      const go = want && !isFullscreen()
        ? document.documentElement.requestFullscreen()
        : !want && isFullscreen()
          ? document.exitFullscreen()
          : Promise.resolve();
      Promise.resolve(go).catch(() => {
        syncFullscreenSwitch();
      });
    });
  }
})();
