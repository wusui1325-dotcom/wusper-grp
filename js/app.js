(function () {
  const screens = document.querySelectorAll("[data-screen]");

  function showScreen(name) {
    screens.forEach((el) => {
      const on = el.dataset.screen === name;
      el.classList.toggle("is-active", on);
      el.classList.remove("is-entering");
      if (on) {
        el.removeAttribute("hidden");
        void el.offsetWidth;
        el.classList.add("is-entering");
      } else {
        el.setAttribute("hidden", "");
      }
    });
  }

  window.GrpShell = { showScreen };

  const enterMenu = document.getElementById("enter-menu");
  if (enterMenu) {
    enterMenu.addEventListener("click", () => {
      window.GrpShell.showScreen("menu");
      const menu = document.getElementById("screen-menu");
      if (menu) {
        menu.focus({ preventScroll: true });
      }
    });
  }
})();
