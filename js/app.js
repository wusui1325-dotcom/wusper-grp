(function () {
  const screens = document.querySelectorAll("[data-screen]");

  function showScreen(name) {
    screens.forEach((el) => {
      const on = el.dataset.screen === name;
      el.classList.toggle("is-active", on);
      if (on) {
        el.removeAttribute("hidden");
      } else {
        el.setAttribute("hidden", "");
      }
    });
  }

  window.GrpShell = { showScreen };
})();
