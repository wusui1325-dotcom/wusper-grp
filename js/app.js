(function () {
  const screens = document.querySelectorAll("[data-screen]");
  const listeners = [];
  let current = "start";

  function showScreen(name) {
    if (!name) return;
    const prev = current;
    current = name;
    screens.forEach((el) => {
      const on = el.dataset.screen === name;
      el.classList.toggle("is-active", on);
      if (on) {
        el.removeAttribute("hidden");
      } else {
        el.setAttribute("hidden", "");
      }
    });
    listeners.forEach((fn) => fn(name, prev));
  }

  window.GrpShell = {
    showScreen,
    getScreen() {
      return current;
    },
    onScreen(fn) {
      listeners.push(fn);
    },
  };

  const enterMenu = document.getElementById("enter-menu");
  if (enterMenu) {
    enterMenu.addEventListener("click", () => {
      window.GrpShell.showScreen("menu");
    });
  }

  const newGame = document.querySelector('[data-menu-item="new-game"]');
  if (newGame) {
    newGame.addEventListener("click", () => {
      window.GrpShell.showScreen("game");
    });
  }

  const openSettings = document.querySelector('[data-menu-item="settings"]');
  if (openSettings) {
    openSettings.addEventListener("click", () => {
      window.GrpShell.showScreen("settings");
    });
  }

  const settingsBack = document.getElementById("settings-back");
  if (settingsBack) {
    settingsBack.addEventListener("click", () => {
      window.GrpShell.showScreen("menu");
      if (openSettings) openSettings.focus();
    });
  }

  const gameBack = document.getElementById("game-back");
  if (gameBack) {
    gameBack.addEventListener("click", () => {
      window.GrpShell.showScreen("menu");
      if (newGame) newGame.focus();
    });
  }

  document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") return;
    if (event.repeat) return;
    const screen = window.GrpShell.getScreen();
    if (screen === "game" || screen === "settings") {
      event.preventDefault();
      window.GrpShell.showScreen("menu");
    } else if (screen === "menu") {
      event.preventDefault();
      window.GrpShell.showScreen("start");
    }
  });
})();
