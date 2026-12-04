/* ==========================================================================
   POGO PLANET – text pages: table of contents built from the visible
   language, scroll spy, and anchors that work in both languages
   (legal.html#imprint also lands on "Impressum" when the page is German).
   ========================================================================== */
(function () {
  "use strict";
  const toc = document.getElementById("toc-list");
  const visible = (el) => el && el.offsetParent !== null;

  // headings come in pairs across languages: same data-pair, different id
  function partner(el) {
    if (!el || visible(el) || !el.dataset.pair) return el;
    return [...document.querySelectorAll('[data-pair="' + el.dataset.pair + '"]')].find(visible) || el;
  }

  function jumpToHash(smooth) {
    const id = decodeURIComponent(location.hash.slice(1));
    if (!id) return;
    const target = partner(document.getElementById(id));
    if (target) target.scrollIntoView({ behavior: smooth ? "smooth" : "auto", block: "start" });
  }

  let heads = [];
  function buildToc() {
    if (!toc) return;
    heads = [...document.querySelectorAll(".doc h2[id], .doc h3[id][data-toc]")].filter(visible);
    toc.innerHTML = heads.map((h) => {
      const label = h.dataset.toc || h.textContent;
      return '<li class="' + (h.tagName === "H3" ? "toc-sub" : "") + '"><a href="#' + h.id + '">' + PP.esc(label) + "</a></li>";
    }).join("");
    spy();
  }

  function spy() {
    if (!toc) return;
    const y = window.scrollY + 140;
    let cur = heads[0];
    heads.forEach((h) => { if (h.getBoundingClientRect().top + window.scrollY <= y) cur = h; });
    toc.querySelectorAll("a").forEach((a) => a.classList.toggle("is-active", cur && a.getAttribute("href") === "#" + cur.id));
  }

  document.addEventListener("DOMContentLoaded", () => {
    buildToc();
    // wait a frame so fonts/layout settle before jumping to a translated anchor
    requestAnimationFrame(() => jumpToHash(false));
    PP.onLang(() => { buildToc(); });
    window.addEventListener("hashchange", () => jumpToHash(true));
    window.addEventListener("scroll", spy, { passive: true });
  });
})();
