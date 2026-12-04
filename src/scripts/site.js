/* ==========================================================================
   POGO PLANET – shared page behaviour: header, mobile menu, EN/DE toggle,
   scroll reveals. Exposes window.PP for the page scripts.
   ========================================================================== */
(function () {
  "use strict";
  const root = document.documentElement;
  root.classList.remove("no-js");

  const KEY = "pp-lang";
  function initialLang() {
    try {
      const saved = localStorage.getItem(KEY);
      if (saved === "de" || saved === "en") return saved;
    } catch (e) { /* private mode */ }
    const nav = (navigator.languages && navigator.languages[0]) || navigator.language || "en";
    return /^de\b/i.test(nav) ? "de" : "en";
  }

  const listeners = [];
  const PP = {
    lang: initialLang(),
    t(en, de) { return PP.lang === "de" ? (de == null ? en : de) : en; },
    onLang(fn) { listeners.push(fn); },
    setLang(l) {
      PP.lang = l;
      root.lang = l;
      try { localStorage.setItem(KEY, l); } catch (e) { /* ignore */ }
      document.querySelectorAll(".lang button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.setLang === l)));
      document.querySelectorAll("[data-en]").forEach((el) => {
        const v = l === "de" && el.dataset.de != null ? el.dataset.de : el.dataset.en;
        if (el.hasAttribute("placeholder")) el.placeholder = v; else el.textContent = v;
      });
      document.querySelectorAll("[data-title-en]").forEach((el) => { document.title = l === "de" ? el.dataset.titleDe : el.dataset.titleEn; });
      listeners.forEach((fn) => fn(l));
    },
    fmtTime(sec) {
      if (sec == null || !isFinite(sec)) return "–";
      const m = Math.floor(sec / 60), s = sec - m * 60;
      return (m > 0 ? m + ":" + (s < 10 ? "0" : "") : "") + s.toFixed(2);
    },
    esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])); },
  };
  window.PP = PP;

  document.addEventListener("DOMContentLoaded", () => {
    PP.setLang(PP.lang);
    document.querySelectorAll(".lang button").forEach((b) => b.addEventListener("click", () => PP.setLang(b.dataset.setLang)));

    const header = document.querySelector(".site-header");
    const solid = () => header && header.classList.toggle("is-solid", window.scrollY > 40 || header.dataset.solid === "always");
    solid();
    window.addEventListener("scroll", solid, { passive: true });

    const toggle = document.querySelector(".menu-toggle");
    const nav = document.querySelector(".nav");
    if (toggle && nav) {
      toggle.addEventListener("click", () => {
        const open = nav.classList.toggle("is-open");
        toggle.setAttribute("aria-expanded", String(open));
      });
      nav.addEventListener("click", (e) => { if (e.target.closest("a")) { nav.classList.remove("is-open"); toggle.setAttribute("aria-expanded", "false"); } });
    }

    const io = "IntersectionObserver" in window ? new IntersectionObserver((entries) => {
      entries.forEach((en) => { if (en.isIntersecting) { en.target.classList.add("is-in"); io.unobserve(en.target); } });
    }, { rootMargin: "0px 0px -8% 0px" }) : null;
    document.querySelectorAll(".reveal").forEach((el) => io ? io.observe(el) : el.classList.add("is-in"));

    document.querySelectorAll("[data-year]").forEach((el) => { el.textContent = new Date().getFullYear(); });
  });
})();
