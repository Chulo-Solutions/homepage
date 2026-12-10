// Runs in <head> before paint. Also exposes the helpers script.js uses.
(function () {
  var m = document.querySelector('meta[name="color-scheme"]');
  var dark = matchMedia("(prefers-color-scheme: dark)");
  function override() {
    try { var t = localStorage.getItem("theme"); return t === "light" || t === "dark" ? t : null; } catch (e) { return null; }
  }
  function apply() {
    var o = override();
    if (m) m.content = o || "light dark";
    document.documentElement.dataset.theme = o || (dark.matches ? "dark" : "light");
  }
  window.chuloTheme = { override: override, apply: apply, dark: dark };
  apply();
})();
