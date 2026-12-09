(function () {
  var m = document.querySelector('meta[name="color-scheme"]');
  var o;
  try { o = localStorage.getItem("theme"); } catch (e) {}
  if (o !== "light" && o !== "dark") o = null;
  m.content = o || "light dark";
  document.documentElement.dataset.theme = o || (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
})();
