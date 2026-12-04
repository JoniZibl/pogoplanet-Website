/* ==========================================================================
   POGO PLANET – leaderboards page: level boards, endless boards, combo
   records, player search and the profile panel.
   ========================================================================== */
(function () {
  "use strict";
  const G = Pogo.ASSET;
  const $ = (id) => document.getElementById(id);
  const esc = (s) => PP.esc(s);
  const params = new URLSearchParams(location.search);
  const MEDAL = ["rank_gold", "rank_silver", "rank_bronze"];
  const PAGE = 50;
  const ENDLESS = [["Easy", "#5f8f62"], ["Normal", "#2f7d86"], ["Hard", "#8f4b8f"]];

  let tab = "w1", board = null, rows = [], shown = 0, comboOk = null;

  const avatar = (hat) => '<span class="av">' + (hat >= 0 ? '<img src="' + Pogo.hatSrc(hat) + '" alt="" loading="lazy">' : "") + "</span>";
  const fmtDate = (ts) => {
    if (!ts) return "";
    const d = typeof ts === "number" ? new Date(ts) : new Date(ts);
    if (isNaN(d)) return "";
    return d.toLocaleDateString(PP.lang === "de" ? "de-DE" : "en-GB", { day: "numeric", month: "short", year: "numeric" });
  };
  const setParam = (k, v) => {
    const p = new URLSearchParams(location.search);
    ["level", "endless", "combo", "player", "q"].forEach((x) => { if (x !== k && (k === "level" || k === "endless" || k === "combo") && (x === "level" || x === "endless" || x === "combo")) p.delete(x); });
    if (v == null) p.delete(k); else p.set(k, v);
    history.replaceState(null, "", location.pathname + (p.toString() ? "?" + p : ""));
  };

  /* ---------------- tabs + level list ---------------- */
  function tabsDef() {
    const t = LB.WORLDS.map((w) => ({ id: "w" + w.id, label: PP.t("World ", "Welt ") + w.id, color: w.color }));
    t.push({ id: "endless", label: PP.t("Endless", "Endlos"), color: "#b8323a" });
    if (comboOk) t.push({ id: "combo", label: "Combo", color: "#f2b631" });
    return t;
  }
  function renderTabs() {
    $("world-tabs").innerHTML = tabsDef().map((t) =>
      '<button type="button" role="tab" data-tab="' + t.id + '" aria-selected="' + (t.id === tab) + '" style="--tc:' + t.color + '">' + esc(t.label) + "</button>").join("");
  }
  function renderList() {
    const list = $("level-list");
    let items = [];
    if (tab.startsWith("w")) {
      const w = LB.WORLDS[+tab.slice(1) - 1];
      items = w.levels.map(([scene, name], i) => ({ kind: "level", key: scene, img: "levels/" + scene + ".webp", title: name, sub: "Level " + (i + 1) }));
    } else if (tab === "endless") {
      items = ENDLESS.map(([d]) => ({ kind: "endless", key: d, img: "levels/Endless_" + d + ".webp", title: PP.t("Endless ", "Endlos ") + d, sub: PP.t("Meters", "Meter") }));
    } else if (tab === "combo") {
      items = [{ kind: "combo", key: "all", img: "levels/LevelEasy_4.webp", title: PP.t("Perfect Tap combo", "Perfect-Tap-Combo"), sub: PP.t("Longest streak", "Längste Serie") }];
    }
    list.innerHTML = items.map((it) =>
      '<li><button type="button" data-kind="' + it.kind + '" data-key="' + it.key + '" aria-current="' + (board && board.kind === it.kind && board.key === it.key) + '">' +
      '<img src="' + G + it.img + '" alt="" loading="lazy"><span><b>' + esc(it.title) + "</b><small>" + esc(it.sub) + "</small></span></button></li>").join("");
  }
  $("world-tabs").addEventListener("click", (e) => {
    const b = e.target.closest("button[data-tab]");
    if (!b) return;
    tab = b.dataset.tab;
    renderTabs(); renderList();
    const first = $("level-list").querySelector("button");
    if (first) first.click();
  });
  $("level-list").addEventListener("click", (e) => {
    const b = e.target.closest("button[data-kind]");
    if (b) openBoard(b.dataset.kind, b.dataset.key);
  });

  /* ---------------- board ---------------- */
  async function openBoard(kind, key, keepUrl) {
    board = { kind, key };
    renderList();
    if (!keepUrl) setParam(kind, key);
    const L = kind === "level" ? LB.byScene[key] : null;
    $("board-img").src = G + (kind === "level" ? "levels/" + key + ".webp" : kind === "endless" ? "levels/Endless_" + key + ".webp" : "levels/LevelEasy_4.webp");
    $("board-sub").textContent = L ? PP.t("World ", "Welt ") + L.world + " · Level " + L.n : kind === "endless" ? PP.t("Endless run", "Endlos-Lauf") : PP.t("All levels", "Alle Level");
    $("board-name").textContent = L ? L.name : kind === "endless" ? PP.t("Endless ", "Endlos ") + key : PP.t("Perfect Tap combo", "Perfect-Tap-Combo");
    $("board-count").textContent = "";
    $("rows").innerHTML = '<li class="loading">' + PP.t("Loading…", "Lädt…") + "</li>";
    $("more").hidden = true;
    rows = [];
    drawPodium([]);
    try {
      rows = kind === "level" ? await LB.level(key) : kind === "endless" ? await LB.endless(key) : (await LB.combos()) || [];
    } catch (err) {
      $("rows").innerHTML = '<li class="empty">' + PP.t("The leaderboard is taking a break. Try again in a moment.", "Die Rangliste macht gerade Pause. Versuch es gleich nochmal.") + "</li>";
      return;
    }
    if (board.kind !== kind || board.key !== key) return;
    $("board-count").textContent = rows.length + " " + PP.t(rows.length === 1 ? "player" : "players", "Spieler");
    shown = 0;
    $("rows").innerHTML = rows.length ? "" : '<li class="empty">' + PP.t("No entries yet – be the first!", "Noch keine Einträge – sei der Erste!") + "</li>";
    drawPodium(rows.slice(0, 3));
    more();
  }
  const value = (r) => board.kind === "level" ? PP.fmtTime(r.time) : board.kind === "endless" ? Math.floor(r.meters) + " m" : r.combo + "×";
  function more() {
    const next = rows.slice(shown, shown + PAGE);
    const me = params.get("player");
    $("rows").insertAdjacentHTML("beforeend", next.map((r) =>
      '<li class="' + (r.uid === me ? "me" : "") + '"><span class="rk">' + (r.rank <= 3 ? '<img src="' + G + "ui/" + MEDAL[r.rank - 1] + '.webp" alt="' + r.rank + '">' : r.rank) + "</span>" +
      avatar(r.hat == null ? -1 : r.hat) +
      '<button class="nm" type="button" data-uid="' + esc(r.uid) + '">' + esc(r.name) + "</button>" +
      '<span class="dt">' + fmtDate(r.ts) + '</span><span class="tm">' + value(r) + "</span></li>").join(""));
    shown += next.length;
    $("more").hidden = shown >= rows.length;
  }
  $("more").addEventListener("click", more);
  $("rows").addEventListener("click", (e) => { const b = e.target.closest(".nm"); if (b) openProfile(b.dataset.uid); });

  /* ---------------- podium (top 3 as real pogos) ---------------- */
  const podiumPogos = [new Pogo({ hat: -1, stick: "c20" }), new Pogo({ hat: -1, stick: "c1" }), new Pogo({ hat: -1, stick: "c27" })];
  let podiumTop = [];
  function drawPodium(top) {
    podiumTop = top;
    top.forEach((r, i) => podiumPogos[i].setHat(r.hat == null ? -1 : r.hat));
  }
  (function podiumLoop() {
    const c = $("podium"), ctx = c.getContext("2d");
    function frame(t) {
      requestAnimationFrame(frame);
      const r = c.getBoundingClientRect();
      if (!r.width || r.bottom < 0 || r.top > innerHeight) return;
      const d = Math.min(2, devicePixelRatio || 1);
      if (c.width !== Math.round(r.width * d)) { c.width = Math.round(r.width * d); c.height = Math.round(r.height * d); }
      ctx.setTransform(d, 0, 0, d, 0, 0);
      ctx.clearRect(0, 0, r.width, r.height);
      const w = r.width, h = r.height;
      const order = [1, 0, 2];               // silver, gold, bronze
      const heights = [70, 46, 30];
      const colW = Math.min(170, w / 3.4);
      ctx.font = (w < 420 ? 12 : 15) + "px Bungee, sans-serif";
      ctx.textAlign = "center";
      order.forEach((idx, col) => {
        const cx = w / 2 + (col - 1) * (colW + 10);
        const top = h - heights[idx];
        ctx.fillStyle = ["#f2b631", "#b9c3c9", "#d08a4c"][idx];
        ctx.fillRect(cx - colW / 2, top, colW, heights[idx]);
        ctx.fillStyle = "rgba(0,0,0,.15)"; ctx.fillRect(cx - colW / 2, h - 8, colW, 8);
        ctx.fillStyle = "#102131"; ctx.fillText(String(idx + 1), cx, top + 26);
        const row = podiumTop[idx];
        if (!row) return;
        const p = podiumPogos[idx];
        const u = (t / 1000 / Pogo.HOP_T + idx * 0.31) % 1, hop = Pogo.hop01(u);
        p.hop(u);
        const s = (idx === 0 ? 0.33 : 0.28) * h / 250;
        const maxHop = Pogo.HOP_H * s * (idx === 0 ? 0.5 : 0.35);
        p.draw(ctx, cx, top - hop * maxHop, 0, s, false);
        ctx.fillStyle = "#102131";
        let name = row.name;
        while (name.length > 3 && ctx.measureText(name).width > colW + 6) name = name.slice(0, -2) + "…";
        // fixed above the highest point of the hop (hat included), never clipped
        ctx.fillText(name, cx, Math.max(16, top - (Pogo.HEIGHT + 70) * s - maxHop - 6));
      });
    }
    requestAnimationFrame(frame);
  })();

  /* ---------------- search ---------------- */
  let searchToken = 0;
  async function search(q) {
    q = q.trim();
    const out = $("search-results");
    if (q.length < 2) { out.innerHTML = ""; return; }
    const my = ++searchToken;
    setParam("q", q);
    out.innerHTML = '<div class="search-status">' + PP.t("Searching all 53 levels…", "Durchsuche alle 53 Level…") + ' <span class="bar"><i id="sbar"></i></span></div>';
    const list = await LB.search(q, (d, t) => { const b = $("sbar"); if (b && my === searchToken) b.style.width = (d / t * 100) + "%"; });
    if (my !== searchToken) return;
    if (!list.length) { out.innerHTML = '<div class="search-status">' + PP.t("No player found with that name.", "Kein Spieler mit diesem Namen gefunden.") + "</div>"; return; }
    out.innerHTML = list.slice(0, 24).map((p) =>
      '<button class="player-chip" type="button" data-uid="' + esc(p.uid) + '">' + avatar(p.hat) + "<span>" + esc(p.name) +
      " <small>· " + p.runs.length + " " + PP.t("levels", "Level") + "</small></span></button>").join("");
    if (list.length === 1) openProfile(list[0].uid, list[0]);
  }
  $("search-form").addEventListener("submit", (e) => { e.preventDefault(); search($("q").value); });
  $("search-results").addEventListener("click", (e) => { const b = e.target.closest(".player-chip"); if (b) openProfile(b.dataset.uid); });

  /* ---------------- profile panel ---------------- */
  const dlg = $("profile");
  const pfPogo = new Pogo({ hat: -1, stick: "c1" });
  let pfToken = 0, pfOpen = false;
  $("pf-close").addEventListener("click", () => dlg.close());
  dlg.addEventListener("click", (e) => { if (e.target === dlg) dlg.close(); });
  dlg.addEventListener("close", () => { pfOpen = false; setParam("player", null); });

  (function pfLoop() {
    const c = $("pf-canvas"), ctx = c.getContext("2d");
    function frame(t) {
      requestAnimationFrame(frame);
      if (!pfOpen) return;
      const r = c.getBoundingClientRect();
      if (!r.width) return;
      const d = Math.min(2, devicePixelRatio || 1);
      if (c.width !== Math.round(r.width * d)) { c.width = Math.round(r.width * d); c.height = Math.round(r.height * d); }
      ctx.setTransform(d, 0, 0, d, 0, 0);
      ctx.clearRect(0, 0, r.width, r.height);
      ctx.fillStyle = "#1a2622"; ctx.fillRect(0, r.height - 26, r.width, 26);
      ctx.fillStyle = "#2c4537"; ctx.fillRect(0, r.height - 26, r.width, 4);
      const u = (t / 1000 / Pogo.HOP_T) % 1, ps = (r.height - 70) / Pogo.HEIGHT;
      pfPogo.hop(u);
      pfPogo.draw(ctx, r.width / 2 + 10, r.height - 26 - Pogo.hop01(u) * Math.min(Pogo.HOP_H * ps, 60), 0, ps, false);
    }
    requestAnimationFrame(frame);
  })();

  function stat(v, label) { return "<div><b>" + v + "</b><small>" + label + "</small></div>"; }
  async function openProfile(uid, known) {
    const my = ++pfToken;
    setParam("player", uid);
    $("pf-name").textContent = (known && known.name) || "…";
    $("pf-tag").textContent = PP.t("PLAYER PROFILE", "SPIELERPROFIL");
    $("pf-badges").innerHTML = "";
    $("pf-stats").innerHTML = "";
    $("pf-runs").innerHTML = '<div class="search-status">' + PP.t("Collecting runs…", "Sammle Läufe…") + ' <span class="bar"><i id="pbar"></i></span></div>';
    $("pf-note").textContent = "";
    pfPogo.setHat(known && known.hat >= 0 ? known.hat : -1);
    if (!dlg.open) dlg.showModal();
    pfOpen = true;

    const runEls = new Map();
    const data = await LB.player(uid, (d, t) => { const b = $("pbar"); if (b && my === pfToken) b.style.width = (d / t * 100) + "%"; }, (run) => {
      if (my !== pfToken) return;
      const el = runEls.get(run.scene);
      if (el) {
        el.querySelector(".lr").textContent = run.rank ? PP.t("Rank ", "Platz ") + run.rank + " / " + run.of : "";
        el.classList.toggle("top1", run.rank === 1);
      }
      updateRankStats(data);
    });
    if (my !== pfToken) return;
    const prof = data.profile;
    const name = (prof && prof.name) || data.name || (known && known.name) || "Pogo";
    const hat = prof && typeof prof.hat === "number" ? prof.hat : data.hat;
    $("pf-name").textContent = name;
    pfPogo.setHat(hat >= 0 ? hat : -1);

    // badges
    const b = [];
    if (prof && prof.rank) b.push("<span>" + esc(String(prof.rank)) + "</span>");
    if (prof && prof.firstJoin) b.push("<span>" + PP.t("Since ", "Dabei seit ") + fmtDate(prof.firstJoin) + "</span>");
    $("pf-badges").innerHTML = b.join("");

    // stats
    const s = [];
    s.push(stat(data.runs.length + "<small>/53</small>", PP.t("Levels finished", "Level geschafft")));
    s.push('<div id="st-gold"><b>–</b><small>' + PP.t("1st places", "1. Plätze") + "</small></div>");
    s.push('<div id="st-top10"><b>–</b><small>' + PP.t("Top-10 times", "Top-10-Zeiten") + "</small></div>");
    if (prof) {
      if (prof.gold != null) s.push(stat((prof.gold || 0) + " / " + (prof.silver || 0) + " / " + (prof.bronze || 0), PP.t("Gold / silver / bronze", "Gold / Silber / Bronze")));
      if (prof.loops != null) s.push(stat(Number(prof.loops).toLocaleString(), PP.t("Loops", "Loopings")));
      if (prof.deaths != null) s.push(stat(Number(prof.deaths).toLocaleString(), PP.t("Deaths", "Tode")));
      if (prof.playedSeconds != null) s.push(stat(Math.round(prof.playedSeconds / 3600) + " h", PP.t("Play time", "Spielzeit")));
      if (prof.hatsUnlocked != null) s.push(stat(prof.hatsUnlocked + " / " + (prof.hatsTotal || 190), PP.t("Hats", "Hüte")));
      if (prof.sticksUnlocked != null) s.push(stat(prof.sticksUnlocked + " / " + (prof.sticksTotal || "?"), "Sticks"));
      if (prof.maps != null) s.push(stat(prof.maps, PP.t("Maps built", "Gebaute Maps")));
      if (prof.progress != null) s.push(stat(Math.round(prof.progress) + "%", PP.t("Progress", "Fortschritt")));
    }
    $("pf-stats").innerHTML = s.join("");

    // runs by world
    if (!data.runs.length) {
      $("pf-runs").innerHTML = '<p class="pf-note">' + PP.t("No level times on the leaderboards yet.", "Noch keine Level-Zeiten in den Ranglisten.") + "</p>";
    } else {
      $("pf-runs").innerHTML = LB.WORLDS.map((w) => {
        const rs = data.runs.filter((r) => LB.byScene[r.scene].world === w.id);
        if (!rs.length) return "";
        return '<div class="pf-world" style="--wc:' + w.color + '"><h3>' + PP.t("World ", "Welt ") + w.id + " · " + rs.length + "/" + w.levels.length + "</h3><ol>" +
          rs.map((r) => '<li data-scene="' + r.scene + '"><span class="ln">' + esc(LB.byScene[r.scene].name) + '</span><span class="lt">' + PP.fmtTime(r.time) + '</span><span class="lr">' + PP.t("Rank …", "Platz …") + "</span></li>").join("") +
          "</ol></div>";
      }).join("");
      $("pf-runs").querySelectorAll("li[data-scene]").forEach((li) => runEls.set(li.dataset.scene, li));
    }
    $("pf-note").textContent = prof ? "" : PP.t("More stats (loops, deaths, play time, medals) appear here once the player's profile is public.", "Mehr Werte (Loopings, Tode, Spielzeit, Medaillen) erscheinen hier, sobald das Profil öffentlich ist.");
    updateRankStats(data);
  }
  function updateRankStats(data) {
    if (!data) return;
    const ranked = data.runs.filter((r) => r.rank);
    const g = document.querySelector("#st-gold b"), t = document.querySelector("#st-top10 b");
    if (g) g.textContent = ranked.length ? ranked.filter((r) => r.rank === 1).length : "…";
    if (t) t.textContent = ranked.length ? ranked.filter((r) => r.rank <= 10).length : "…";
  }

  /* ---------------- hero decoration ---------------- */
  (function heroPogos() {
    const c = $("hero-pogos"), ctx = c.getContext("2d");
    const ps = [new Pogo({ hat: 183, stick: "phoenix" }), new Pogo({ hat: 172, stick: "c20" }), new Pogo({ hat: 60, stick: "c14" })];
    let on = true;
    new IntersectionObserver((e) => { on = e[0].isIntersecting; }).observe(c);
    function frame(t) {
      requestAnimationFrame(frame);
      if (!on) return;
      const r = c.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1);
      if (c.width !== Math.round(r.width * d)) { c.width = Math.round(r.width * d); c.height = Math.round(r.height * d); }
      ctx.setTransform(d, 0, 0, d, 0, 0);
      ctx.clearRect(0, 0, r.width, r.height);
      // stand on the top edge of the board panel that overlaps the hero
      const board = document.getElementById("board");
      const ground = board ? Math.min(r.height - 4, board.getBoundingClientRect().top - r.top + 2) : r.height - 4;
      ps.forEach((p, i) => {
        const u = (t / 1000 / Pogo.HOP_T + i * 0.37) % 1, hop = Pogo.hop01(u);
        const s = Math.max(20, ground - 20) / (Pogo.HEIGHT + Pogo.HOP_H) * (1 - i * 0.1);
        p.hop(u);
        p.draw(ctx, r.width * (0.22 + i * 0.28), ground - hop * Pogo.HOP_H * s, 0, s, i === 2);
      });
    }
    requestAnimationFrame(frame);
  })();

  /* ---------------- boot ---------------- */
  document.addEventListener("DOMContentLoaded", async () => {
    const lvl = params.get("level"), end = params.get("endless"), q = params.get("q"), player = params.get("player");
    if (lvl && LB.byScene[lvl]) tab = "w" + LB.byScene[lvl].world;
    if (end) tab = "endless";
    renderTabs(); renderList();
    if (end) openBoard("endless", end, true);
    else openBoard("level", lvl && LB.byScene[lvl] ? lvl : "LevelEasy_0a", !lvl);
    if (q) { $("q").value = q; search(q); }
    if (player) openProfile(player);
    comboOk = !!(await LB.combos());
    if (params.get("combo") && comboOk) { tab = "combo"; openBoard("combo", "all", true); }
    renderTabs();
    PP.onLang(() => { renderTabs(); renderList(); if (board) openBoard(board.kind, board.key, true); });
  });
})();
