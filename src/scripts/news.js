/* ==========================================================================
   POGO PLANET – news page: renders the devlog from PP_NEWS (news-data.js)
   in the current language, with a dated table of contents and deep links.
   ========================================================================== */
(function () {
  "use strict";
  const G = "../assets/game/";
  const $ = (id) => document.getElementById(id);
  let first = true;

  const fmt = (d) => new Date(d + "T12:00:00").toLocaleDateString(PP.lang === "de" ? "de-DE" : "en-GB", { day: "numeric", month: "long", year: "numeric" });

  function render() {
    const list = $("news-list"), toc = $("toc-list");
    if (!list || !window.PP_NEWS) return;
    list.innerHTML = PP_NEWS.map((n) => {
      const t = n[PP.lang] || n.en;
      const contain = n.imgFit === "contain";
      return '<article class="news-item paper" id="' + n.id + '">' +
        '<div class="ni-img"' + (contain ? ' style="background:#2b1d2a"' : "") + '>' +
          '<img src="' + G + n.img + '" alt="" loading="lazy"' + (contain ? ' style="object-fit:contain;padding:22px"' : "") + ">" +
          '<span class="tag">' + PP.esc(n.tag) + "</span></div>" +
        '<div class="ni-body"><time datetime="' + n.date + '">' + fmt(n.date) + "</time>" +
          "<h2>" + t.title + "</h2>" +
          '<p class="teaser">' + t.teaser + "</p>" +
          t.body.map((p) => "<p>" + p + "</p>").join("") +
          '<button class="btn btn--cream btn--sm share" type="button" data-share="' + n.id + '">' +
            PP.t("Copy link", "Link kopieren") + "</button>" +
        "</div></article>";
    }).join("");
    toc.innerHTML = PP_NEWS.map((n) => {
      const t = n[PP.lang] || n.en;
      return '<li><a href="#' + n.id + '"><small>' + fmt(n.date) + "</small>" + t.title + "</a></li>";
    }).join("");

    if (first && location.hash) {
      first = false;
      const el = document.getElementById(decodeURIComponent(location.hash.slice(1)));
      if (el) requestAnimationFrame(() => el.scrollIntoView({ block: "start" }));
    }
    first = false;
    spy();
  }

  function spy() {
    const items = [...document.querySelectorAll(".news-item")];
    const y = window.scrollY + 160;
    let cur = items[0];
    items.forEach((it) => { if (it.getBoundingClientRect().top + window.scrollY <= y) cur = it; });
    document.querySelectorAll("#toc-list a").forEach((a) => a.classList.toggle("is-active", !!cur && a.getAttribute("href") === "#" + cur.id));
  }

  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-share]");
    if (!b) return;
    const url = location.href.split("#")[0] + "#" + b.dataset.share;
    const done = () => { b.textContent = PP.t("Copied!", "Kopiert!"); setTimeout(() => { b.textContent = PP.t("Copy link", "Link kopieren"); }, 1600); };
    if (navigator.clipboard) navigator.clipboard.writeText(url).then(done, () => { location.hash = b.dataset.share; });
    else location.hash = b.dataset.share;
  });

  document.addEventListener("DOMContentLoaded", () => {
    render();
    PP.onLang(render);
    window.addEventListener("scroll", spy, { passive: true });
  });
})();
