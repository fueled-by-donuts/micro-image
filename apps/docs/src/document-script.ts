/**
 * What runs on a page that ships no React runtime: the colour theme, the copy buttons,
 * and the section in view. It runs in <head>, so the theme is set before the first paint.
 *
 * Copy buttons carry `data-copy`, and copy the <code> of the nearest `data-code`. The
 * links in `data-on-this-page` get `aria-current` while their section is being read.
 */
export const documentScript = `(function () {
  var root = document.documentElement;
  var saved;
  try { saved = localStorage.getItem("theme"); } catch (e) {}
  var light = saved ? saved === "light" : matchMedia("(prefers-color-scheme: light)").matches;
  root.classList.toggle("dark", !light);

  document.addEventListener("click", function (event) {
    var button = event.target.closest("[data-theme-toggle], [data-copy]");
    if (!button) return;
    if (button.hasAttribute("data-theme-toggle")) {
      var dark = root.classList.toggle("dark");
      try { localStorage.setItem("theme", dark ? "dark" : "light"); } catch (e) {}
      return;
    }
    var code = button.closest("[data-code]").querySelector("code");
    // a page on plain HTTP has no clipboard
    var copying = navigator.clipboard
      ? navigator.clipboard.writeText(code.textContent)
      : Promise.reject();
    copying.then(function () {
      button.setAttribute("data-copied", "");
      setTimeout(function () { button.removeAttribute("data-copied"); }, 1600);
    }, function () {
      // leave the code selected for the reader to copy
      getSelection().selectAllChildren(code);
    });
  });

  // measured any earlier, Firefox lays the page out before its stylesheet is there
  addEventListener("load", function () {
    var links = document.querySelectorAll("[data-on-this-page] a");
    if (!links.length) return;
    var marked;
    function mark() {
      var current;
      for (var i = 0; i < links.length; i++) {
        var heading = document.getElementById(links[i].hash.slice(1));
        var top = heading.getBoundingClientRect().top;
        if (top < innerHeight / 3) current = links[i];
        // near the end of a page, the heading a link leads to can't scroll that far up
        if (heading.matches(":target") && top >= 0 && top < innerHeight) {
          current = links[i];
          break;
        }
      }
      if (current === marked) return;
      if (marked) marked.removeAttribute("aria-current");
      if (current) current.setAttribute("aria-current", "location");
      marked = current;
    }
    addEventListener("scroll", mark, { passive: true });
    addEventListener("hashchange", mark);
    mark();
  });
})();`;
