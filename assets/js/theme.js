/* Dark is the default look. The Light / Dark button in the top bar switches it, and the choice is remembered on this
   device. Charts read their colours once when the page loads, so switching reloads the page. ?theme=light also works. */
(function () {
  var KEY = "hillstrom-email-theme", root = document.documentElement, t = null;
  try { t = new URLSearchParams(location.search).get("theme") || localStorage.getItem(KEY); } catch (e) { /* no storage: the link carries it */ }
  if (t === "light") root.dataset.theme = "light";
  document.addEventListener("DOMContentLoaded", function () {
    var b = document.getElementById("themeBtn"); if (!b) return;
    var light = root.dataset.theme === "light", next = light ? "dark" : "light";
    b.textContent = light ? "Dark" : "Light"; b.title = "Switch to " + next + " mode"; b.setAttribute("aria-label", b.title);
    b.addEventListener("click", function () {
      try { localStorage.setItem(KEY, next); } catch (e) { /* ignore */ }
      var u = new URL(location.href); u.searchParams.set("theme", next); location.href = u.toString();
    });
  });
})();
