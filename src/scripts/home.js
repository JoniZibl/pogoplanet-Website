/* ==========================================================================
   POGO PLANET – home page sections: worlds, mode art, hat machine,
   skaboo parade, live podium and news teaser.
   ========================================================================== */
(function () {
  "use strict";
  const G = (window.Pogo && Pogo.ASSET) || "src/assets/game/";
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const $ = (s, r) => (r || document).querySelector(s);

  let meta = window.PP_META || null;
  const onMeta = (fn) => { if (meta) fn(meta); else document.addEventListener("pp:meta", (e) => { meta = e.detail; fn(meta); }, { once: true }); };
  if (!meta) fetch(G + "meta.json").then((r) => r.json()).then((m) => { if (!meta) { meta = m; window.PP_META = m; document.dispatchEvent(new CustomEvent("pp:meta", { detail: m })); } }).catch(() => {});

  document.addEventListener("DOMContentLoaded", () => {
    worlds();
    modeArt();
    modeArt2();
    skaboos();
    podium();
    news();
    onMeta(hats);
    PP.onLang(() => { renderWorld(currentWorld, true); renderPodium(); news(); });
  });

  /* ---------------- WORLDS ---------------- */
  const WORLD_INFO = [
    { tag: "EASY", color: "#3fa06f",
      en: ["World 1", "Sunny forest", "Learn to bounce among mossy stumps, red toadstools and your very first Skaboos – then face the Big Sucker."],
      de: ["Welt 1", "Sonniger Wald", "Lerne springen zwischen moosigen Stümpfen, roten Fliegenpilzen und deinen ersten Skaboos – dann wartet der Big Sucker."] },
    { tag: "NORMAL", color: "#2f9aa5",
      en: ["World 2", "Moonlit woods", "Lanterns, hidden eyes and haunted roots. The night is dark and the jumps get longer."],
      de: ["Welt 2", "Mondwald", "Laternen, versteckte Augen und Spukwurzeln. Die Nacht ist dunkel, die Sprünge werden länger."] },
    { tag: "HARD", color: "#b06bc0",
      en: ["World 3", "Twilight ruins", "Crumbling towers, spikes and glowing crystals. The boss here throws anti-gravity at you."],
      de: ["Welt 3", "Zwielicht-Ruinen", "Bröckelnde Türme, Stacheln und glühende Kristalle. Der Boss hier wirft mit Anti-Gravitation."] },
    { tag: "INSANE", color: "#e0573a",
      en: ["World 4", "Inferno", "Three levels. Lava, thorns and zero mercy. Only for pogos with nerves of steel."],
      de: ["Welt 4", "Inferno", "Drei Level. Lava, Dornen und null Gnade. Nur für Pogos mit Nerven aus Stahl."] },
  ];
  let currentWorld = 1;
  function renderWorld(w, force) {
    if (w === currentWorld && !force) return;
    const prev = currentWorld;
    currentWorld = w;
    const info = WORLD_INFO[w - 1];
    const L = window.LB ? LB.WORLDS[w - 1] : null;
    const tx = PP.lang === "de" ? info.de : info.en;
    const card = $("#world-card");
    if (!card) return;
    card.style.setProperty("--wc", info.color);
    card.innerHTML =
      '<span class="wtag">' + tx[0].toUpperCase() + " · " + info.tag + "</span>" +
      "<h3>" + tx[1] + "</h3><p>" + tx[2] + "</p>" +
      '<div class="wstats"><span>' + (L ? L.levels.length : "") + " " + PP.t("levels", "Level") + "</span><span>1 Boss</span></div>";
    document.querySelectorAll(".worlds-bg img").forEach((img) => img.classList.toggle("is-on", +img.dataset.w === w));
    document.querySelectorAll(".world-dots button").forEach((b) => b.setAttribute("aria-current", String(+b.dataset.goto === w)));
    const planet = $("#world-planet");
    if (prev !== w) {
      planet.classList.add("is-swap");
      setTimeout(() => {
        planet.onload = () => planet.classList.remove("is-swap");
        planet.src = G + "worlds/deco_planet" + w + ".webp";
      }, 220);
    }
    strip(w);
  }
  function strip(w) {
    const el = $("#level-strip");
    if (!el || !window.LB || el.dataset.w === String(w)) return;
    el.dataset.w = w;
    const lv = LB.WORLDS[w - 1].levels;
    let items = lv.map(([scene, name]) => '<figure><img src="' + G + "levels/" + scene + '.webp" alt="" loading="lazy"><figcaption>' + PP.esc(name) + "</figcaption></figure>");
    while (items.length < 12) items = items.concat(items);
    el.innerHTML = items.join("") + items.join("");
  }
  // Worlds: a carousel – switches by itself, swipe / arrows / chips / keys
  function worlds() {
    const section = $("#worlds"), stageEl = $("#worlds-stage");
    if (!section || !stageEl) return;
    const DUR = 7000;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    section.style.setProperty("--wdur", DUR + "ms");
    renderWorld(1, true);
    let timer = 0, inView = false, hold = false;
    const restartBar = () => {
      const b = document.querySelector('.world-dots button[aria-current="true"] .wd-bar');
      if (b) { b.style.animation = "none"; void b.offsetWidth; b.style.animation = ""; }
    };
    const go = (w, dir) => {
      w = ((w - 1 + 4) % 4) + 1;
      const st = $(".world-stage");
      st.classList.remove("slide-l", "slide-r"); void st.offsetWidth;
      st.classList.add(dir < 0 ? "slide-r" : "slide-l");
      renderWorld(w);
      restartBar();
      schedule();
    };
    const schedule = () => {
      clearTimeout(timer);
      const run = inView && !hold && !reduce && !document.hidden;
      section.classList.toggle("is-paused", !run);
      if (run) timer = setTimeout(() => go(currentWorld + 1, 1), DUR);
    };
    new IntersectionObserver((en) => { inView = en[0].isIntersecting; if (inView) restartBar(); schedule(); }, { threshold: 0.35 }).observe(section);
    document.addEventListener("visibilitychange", schedule);
    // pause while the pointer rests on the card or something has focus inside
    stageEl.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse") { hold = true; schedule(); } });
    stageEl.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse") { hold = false; restartBar(); schedule(); } });
    document.querySelectorAll(".world-dots button").forEach((b) => b.addEventListener("click", () => {
      const w = +b.dataset.goto; if (w !== currentWorld) go(w, w > currentWorld ? 1 : -1);
    }));
    document.querySelectorAll(".world-arrow").forEach((b) => b.addEventListener("click", () => go(currentWorld + +b.dataset.dir, +b.dataset.dir)));
    section.addEventListener("keydown", (e) => {
      if (e.key === "ArrowRight") { go(currentWorld + 1, 1); e.preventDefault(); }
      if (e.key === "ArrowLeft") { go(currentWorld - 1, -1); e.preventDefault(); }
    });
    // horizontal swipe; vertical movement stays normal page scrolling (touch-action: pan-y)
    let sx = 0, sy = 0, down = false;
    stageEl.addEventListener("pointerdown", (e) => {
      if (e.target.closest("button, a")) return;
      down = true; sx = e.clientX; sy = e.clientY;
    });
    stageEl.addEventListener("pointerup", (e) => {
      if (!down) return; down = false;
      const dx = e.clientX - sx, dy = e.clientY - sy;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.3) go(currentWorld + (dx < 0 ? 1 : -1), dx < 0 ? 1 : -1);
    });
    stageEl.addEventListener("pointercancel", () => { down = false; });
  }

  /* ---------------- MODE ART (drawn with the real rig) ---------------- */
  function stage(host, drawFn) {
    const c = document.createElement("canvas");
    host.appendChild(c);
    const ctx = c.getContext("2d");
    let dim = null, on = false;
    const fit = () => {
      const r = host.getBoundingClientRect(), d = Math.min(2, window.devicePixelRatio || 1);
      c.width = Math.round(r.width * d); c.height = Math.round(r.height * d);
      dim = { w: r.width, h: r.height, d };
    };
    fit();
    window.addEventListener("resize", fit);
    new IntersectionObserver((e) => { on = e[0].isIntersecting; if (on) fit(); }).observe(host);
    const loop = (t) => {
      requestAnimationFrame(loop);
      if (!on || !dim.w) return;
      ctx.setTransform(dim.d, 0, 0, dim.d, 0, 0);
      drawFn(ctx, dim.w, dim.h, reduced ? 0 : t);
    };
    requestAnimationFrame(loop);
  }
  function modeArt() {
    const fightHost = $("#fight-art"), editorHost = $("#editor-art");
    if (fightHost) {
      const pogos = [
        { p: new Pogo({ hat: 178, stick: "c14" }), x: 0.17, ph: 0, a: -0.35, col: "#b8323a" },
        { p: new Pogo({ hat: 120, stick: "c27" }), x: 0.39, ph: 1.3, a: 0.25, col: "#4aa3df" },
        { p: new Pogo({ hat: 60, stick: "c5" }), x: 0.61, ph: 2.4, a: -0.15, col: "#f2b631" },
        { p: new Pogo({ hat: 183, stick: "phoenix" }), x: 0.83, ph: 3.1, a: 0.4, col: "#3fa06f" },
      ];
      stage(fightHost, (ctx, w, h, t) => {
        const g = ctx.createLinearGradient(0, 0, 0, h);
        g.addColorStop(0, "#d9725a"); g.addColorStop(1, "#7c2a26");
        ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = "rgba(255,220,160,.25)"; ctx.beginPath(); ctx.arc(w * 0.5, h * 0.3, h * 0.17, 0, 7); ctx.fill();
        ctx.fillStyle = "#2a1215";
        ctx.fillRect(w * 0.06, h * 0.84, w * 0.88, h * 0.2);
        ctx.fillRect(0, h * 0.62, w * 0.07, h * 0.4); ctx.fillRect(w * 0.93, h * 0.62, w * 0.07, h * 0.4);
        const s = h * 0.48 / Pogo.HEIGHT;
        pogos.forEach((o, i) => {
          const tt = t / 1000 * 1.7 + o.ph;
          const hop = Math.abs(Math.sin(tt));
          o.p.crouch = Math.max(0, 1 - hop * 4);
          const ang = o.a + Math.sin(tt * 0.7) * 0.25 * (i % 2 ? 1 : -1);
          const x = w * o.x + Math.sin(tt * 0.5) * 8, y = h * 0.84 - hop * h * 0.16;
          o.p.draw(ctx, x, y, ang, s, i % 2 === 1);
          ctx.fillStyle = o.col;
          const my = y - Pogo.HEIGHT * s - 10;
          ctx.beginPath(); ctx.moveTo(x - 7, my - 9); ctx.lineTo(x + 7, my - 9); ctx.lineTo(x, my); ctx.fill();
        });
      });
    }
    if (editorHost) {
      const pieces = [[19, 0.13, 0.78, 0.55], [45, 0.33, 0.78, 0.16], [64, 0.86, 0.66, 0.44], [66, 0.7, 0.66, 0.2], [53, 0.42, 0.78, 0.18], [12, 0.6, 0.66, 0.2]];
      const imgs = pieces.map((p) => Pogo.img(G + "deko/w1/" + String(p[0]).padStart(2, "0") + ".webp"));
      const pogo = new Pogo({ hat: 172, stick: "c33" });
      stage(editorHost, (ctx, w, h, t) => {
        ctx.fillStyle = "#8fa486"; ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = "rgba(16,33,49,.12)"; ctx.lineWidth = 1;
        const gs = h / 8;
        for (let x = 0; x < w; x += gs) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke(); }
        for (let y = 0; y < h; y += gs) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }
        ctx.fillStyle = "#1a2622";
        ctx.fillRect(0, h * 0.78, w * 0.5, h); ctx.fillRect(w * 0.6, h * 0.66, w * 0.4, h);
        pieces.forEach((p, i) => {
          const im = imgs[i];
          if (!im.complete || !im.naturalWidth) return;
          const ph = h * p[3], pw = ph * im.naturalWidth / im.naturalHeight;
          ctx.drawImage(im, w * p[1] - pw / 2, h * p[2] - ph, pw, ph);
        });
        const k = (Math.sin(t / 900) + 1) / 2;
        const bx = w * (0.44 + 0.05 * k), by = h * (0.3 - 0.06 * k);
        ctx.fillStyle = "#1a2622"; ctx.fillRect(bx, by, w * 0.14, h * 0.1);
        ctx.setLineDash([6, 5]); ctx.strokeStyle = "#f7c548"; ctx.lineWidth = 2.5;
        ctx.strokeRect(bx - 5, by - 5, w * 0.14 + 10, h * 0.1 + 10); ctx.setLineDash([]);
        ctx.fillStyle = "#fff"; ctx.strokeStyle = "#102131"; ctx.lineWidth = 2;
        const cx = bx + w * 0.12, cy = by + h * 0.08;
        ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx, cy + 20); ctx.lineTo(cx + 5, cy + 15); ctx.lineTo(cx + 13, cy + 15); ctx.closePath(); ctx.fill(); ctx.stroke();
        const hop = Math.abs(Math.sin(t / 420));
        pogo.crouch = Math.max(0, 1 - hop * 4);
        pogo.draw(ctx, w * 0.25, h * 0.78 - hop * h * 0.15, 0.12, h * 0.42 / Pogo.HEIGHT, false);
      });
    }
  }

  /* ---- the other four mode cards, same style: real rig, real game art ---- */
  const HEART = "#BE3144";
  function cover(ctx, im, w, h, ox) {
    if (!im.complete || !im.naturalWidth) return false;
    const s = Math.max(w / im.naturalWidth, h / im.naturalHeight);
    const iw = im.naturalWidth * s, ih = im.naturalHeight * s;
    ctx.drawImage(im, (w - iw) / 2 + (ox || 0), (h - ih) / 2, iw, ih);
    return true;
  }
  function heart(ctx, x, y, r, fill) {
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.moveTo(x, y + r * 0.9);
    ctx.bezierCurveTo(x - r * 1.4, y - r * 0.1, x - r * 0.7, y - r * 1.1, x, y - r * 0.35);
    ctx.bezierCurveTo(x + r * 0.7, y - r * 1.1, x + r * 1.4, y - r * 0.1, x, y + r * 0.9);
    ctx.fill();
  }
  function chip(ctx, x, y, text, bg, fg, size) {
    ctx.font = (size || 11) + "px Bungee, sans-serif";
    const tw = ctx.measureText(text).width, ph = (size || 11) * 1.9, pw = tw + ph * 0.8;
    ctx.fillStyle = bg;
    ctx.beginPath(); ctx.roundRect(x, y, pw, ph, ph / 2); ctx.fill();
    ctx.fillStyle = fg; ctx.textAlign = "left"; ctx.textBaseline = "middle";
    ctx.fillText(text, x + ph * 0.4, y + ph / 2 + 1);
    return pw;
  }
  const hop01 = (u) => 4 * u * (1 - u);          // parabola 0 → 1 → 0

  function modeArt2() {
    // ---------- CAMPAIGN: hop through a world's levels up to the boss
    const camp = $("#campaign-art");
    if (camp) {
      const bg = Pogo.img(G + "worlds/bg1.webp"), boss = Pogo.img(G + "skaboo/RedSkabooBig.webp");
      const pogo = new Pogo({ hat: 157, stick: "c20" });
      const N = 6, HOP = 0.85;
      stage(camp, (ctx, w, h, t) => {
        if (!cover(ctx, bg, w, h)) { ctx.fillStyle = "#7f9b7c"; ctx.fillRect(0, 0, w, h); }
        ctx.fillStyle = "rgba(16,33,49,.28)"; ctx.fillRect(0, 0, w, h);
        const node = (i) => [w * (0.24 + 0.56 * i / (N - 1)), h * (0.8 - 0.1 * Math.sin(i * 1.25))];
        const cyc = t / 1000 / HOP, total = N + 1.5;   // hops + a pause at the boss
        const k = cyc % total, i0 = Math.min(N - 1, Math.floor(k)), u = k - Math.floor(k);
        const hard = Math.floor(cyc / total) % 2 === 1;
        // path
        ctx.setLineDash([3, 7]); ctx.lineCap = "round"; ctx.lineWidth = 3; ctx.strokeStyle = "rgba(255,255,255,.65)";
        ctx.beginPath();
        for (let i = 0; i < N; i++) { const p = node(i); i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]); }
        const bp = [w * 0.91, h * 0.7];
        ctx.lineTo(bp[0], bp[1]); ctx.stroke(); ctx.setLineDash([]);
        // level nodes
        for (let i = 0; i < N; i++) {
          const p = node(i), done = i < i0 || (i === i0 && k >= N - 1), cur = i === i0;
          const r = h * 0.06;
          ctx.fillStyle = "rgba(0,0,0,.35)"; ctx.beginPath(); ctx.ellipse(p[0], p[1] + r * 0.5, r * 1.15, r * 0.5, 0, 0, 7); ctx.fill();
          ctx.fillStyle = done ? "#3fa06f" : cur ? "#f7c548" : "#1d2a33";
          ctx.strokeStyle = "#102131"; ctx.lineWidth = 3;
          ctx.beginPath(); ctx.arc(p[0], p[1], r, 0, 7); ctx.fill(); ctx.stroke();
          ctx.fillStyle = done || cur ? "#102131" : "rgba(255,255,255,.7)";
          ctx.font = Math.round(r * 1.05) + "px Bungee, sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
          ctx.fillText(done ? "✓" : String(i + 1), p[0], p[1] + 1);
        }
        // boss
        const bob = Math.sin(t / 300) * 3, bs = h * 0.3;
        if (boss.complete && boss.naturalWidth) ctx.drawImage(boss, bp[0] - bs / 2, bp[1] - bs * 0.95 + bob, bs, bs);
        chip(ctx, bp[0] - h * 0.13, bp[1] + h * 0.04, "BOSS", "#b8323a", "#fff", Math.max(9, h * 0.055));
        // the pogo
        let x, y, ang = 0;
        if (k < N - 1) {
          const a = node(i0), b = node(i0 + 1);
          x = a[0] + (b[0] - a[0]) * u; y = a[1] + (b[1] - a[1]) * u - hop01(u) * h * 0.2;
          if (i0 === 2) ang = u * Math.PI * 2;                      // one loop per run
          pogo.crouch = Math.max(0, 1 - u * 8, (u - 0.88) * 8);
        } else {
          const a = node(N - 1); x = a[0]; y = a[1] - hop01((k * 1.6) % 1) * h * 0.08; pogo.crouch = 0;
        }
        const s = h * 0.34 / Pogo.HEIGHT;
        pogo.draw(ctx, x, y - h * 0.04, ang, s, false);
        // hearts HUD: NORMAL 9 / HARDCORE 3
        const n = hard ? 3 : 9, hr = h * 0.035;
        const cw = chip(ctx, 10, 10, hard ? "HARDCORE" : "NORMAL", hard ? "#b8323a" : "rgba(16,33,49,.8)", "#fff", Math.max(9, h * 0.05));
        for (let j = 0; j < n; j++) heart(ctx, 10 + cw + 10 + hr + j * hr * 2.4, 10 + h * 0.048, hr, HEART);
      });
    }

    // ---------- RACE: a pack of pogos fighting for first place
    const race = $("#race-art");
    if (race) {
      const far = [1, 5, 8, 12].map((n) => Pogo.img(G + "deko/w2/" + String(n).padStart(2, "0") + ".webp"));
      const racers = [
        { hat: 178, stick: "c14", c: "#f2b631" }, { hat: 120, stick: "c27", c: "#4aa3df" },
        { hat: 157, stick: "c20", c: "#3fa06f" }, { hat: 60, stick: "c5", c: "#b05ce0" },
        { hat: 183, stick: "phoenix", c: "#e4572e" },
      ].map((r, i) => ({ ...r, p: new Pogo({ hat: r.hat, stick: r.stick }), ph: i * 0.37, sp: 0.9 + (i % 3) * 0.07, lane: i }));
      stage(race, (ctx, w, h, t) => {
        const sec = t / 1000;
        const g = ctx.createLinearGradient(0, 0, 0, h);
        g.addColorStop(0, "#f0b46a"); g.addColorStop(1, "#c46a4a");
        ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = "rgba(255,240,200,.5)"; ctx.beginPath(); ctx.arc(w * 0.8, h * 0.28, h * 0.12, 0, 7); ctx.fill();
        // parallax silhouettes
        ctx.globalAlpha = 0.35;
        for (let i = 0; i < 9; i++) {
          const im = far[i % far.length]; if (!im.complete || !im.naturalWidth) continue;
          const ih = h * (0.35 + (i % 3) * 0.1), iw = ih * im.naturalWidth / im.naturalHeight;
          const x = ((i * w * 0.27 - sec * w * 0.06) % (w * 1.4) + w * 1.4) % (w * 1.4) - w * 0.2;
          ctx.drawImage(im, x, h * 0.86 - ih, iw, ih);
        }
        ctx.globalAlpha = 1;
        // track
        const gy = h * 0.86;
        ctx.fillStyle = "#3a1d1a"; ctx.fillRect(0, gy, w, h - gy);
        ctx.fillStyle = "#5c2f27"; ctx.fillRect(0, gy, w, 4);
        ctx.fillStyle = "rgba(255,255,255,.18)";
        for (let x = -((sec * w * 0.45) % 40); x < w; x += 40) ctx.fillRect(x, gy + 10, 18, 3);
        // finish line every few seconds
        const fx = w * 1.2 - ((sec * w * 0.45) % (w * 3.2));
        if (fx > -20 && fx < w + 20) {
          for (let j = 0; j < 6; j++) for (let q = 0; q < 2; q++) { ctx.fillStyle = (j + q) % 2 ? "#fff" : "#102131"; ctx.fillRect(fx + q * 6, gy - h * 0.5 + j * 6, 6, 6); }
          ctx.fillStyle = "#102131"; ctx.fillRect(fx - 2, gy - h * 0.5, 3, h * 0.5);
        }
        // racers: overtaking each other, sorted for the place badges
        const s = h * 0.3 / Pogo.HEIGHT;
        const pos = racers.map((r) => ({ r, x: w * (0.2 + r.lane * 0.15) + Math.sin(sec * 0.5 * r.sp + r.ph * 7) * w * 0.06 }));
        const order = [...pos].sort((a, b) => b.x - a.x);
        pos.sort((a, b) => a.r.lane - b.r.lane).forEach((o) => {
          const r = o.r, u = (sec * r.sp * 1.25 + r.ph) % 1;
          r.p.crouch = Math.max(0, 1 - u * 8, (u - 0.9) * 10);
          const y = gy - hop01(u) * h * 0.16;
          r.p.draw(ctx, o.x, y, -0.32 + Math.sin(u * Math.PI) * 0.08, s, false);
          const place = order.indexOf(o) + 1;
          const by = y - Pogo.HEIGHT * s - 12;
          ctx.fillStyle = r.c; ctx.strokeStyle = "#102131"; ctx.lineWidth = 2.5;
          ctx.beginPath(); ctx.arc(o.x - 6, by, 9, 0, 7); ctx.fill(); ctx.stroke();
          ctx.fillStyle = "#fff"; ctx.font = "10px Bungee, sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
          ctx.fillText(String(place), o.x - 6, by + 1);
        });
        chip(ctx, 10, 10, "GRAND PRIX · CUP 2", "rgba(16,33,49,.8)", "#f7c548", Math.max(9, h * 0.05));
      });
    }

    // ---------- ONLINE: friends hopping around one planet
    const onl = $("#online-art");
    if (onl) {
      const planet = Pogo.img(G + "worlds/deco_planet2.webp");
      const friends = [
        { name: "YOU", hat: 157, stick: "c20", a: -0.55, c: "#7fe0a8" },
        { name: "MIA", hat: 176, stick: "c27", a: 0.05, c: "#4aa3df" },
        { name: "LEO", hat: 60, stick: "c5", a: 0.62, c: "#f7c548" },
      ].map((f, i) => ({ ...f, p: new Pogo({ hat: f.hat, stick: f.stick }), ph: i * 0.31 }));
      const stars = Array.from({ length: 40 }, (_, i) => [((i * 97) % 100) / 100, ((i * 53) % 60) / 100, (i % 3) + 1]);
      stage(onl, (ctx, w, h, t) => {
        const sec = t / 1000;
        const g = ctx.createLinearGradient(0, 0, 0, h);
        g.addColorStop(0, "#1b2f52"); g.addColorStop(1, "#3c3f7a");
        ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
        stars.forEach(([x, y, z], i) => { ctx.globalAlpha = 0.35 + 0.35 * Math.sin(sec * 2 + i); ctx.fillStyle = "#fff"; ctx.fillRect(x * w, y * h, z * 0.8, z * 0.8); });
        ctx.globalAlpha = 1;
        const R = h * 0.62, cx = w * 0.5, cy = h + R * 0.3, rot = sec * 0.12;
        if (planet.complete && planet.naturalWidth) {
          ctx.save(); ctx.translate(cx, cy); ctx.rotate(rot);
          const ps = R * 2 / 0.74; ctx.drawImage(planet, -ps / 2, -ps / 2, ps, ps * planet.naturalHeight / planet.naturalWidth);
          ctx.restore();
        } else { ctx.fillStyle = "#2e5a46"; ctx.beginPath(); ctx.arc(cx, cy, R, 0, 7); ctx.fill(); }
        const s = h * 0.34 / Pogo.HEIGHT, tags = [];
        friends.forEach((f) => {
          const u = (sec * 1.15 + f.ph) % 1, a = f.a + Math.sin(sec * 0.25 + f.ph * 4) * 0.08;
          f.p.crouch = Math.max(0, 1 - u * 8, (u - 0.9) * 10);
          const r = R * 0.97 + hop01(u) * h * 0.09;
          const x = cx + Math.sin(a) * r, y = cy - Math.cos(a) * r;
          f.p.draw(ctx, x, y, a, s, false);
          tags.push([x, y - Pogo.HEIGHT * s * 1.15, f]);
        });
        // network lines between the players
        ctx.setLineDash([2, 6]); ctx.strokeStyle = "rgba(127,224,168,.6)"; ctx.lineWidth = 2;
        ctx.beginPath(); tags.forEach((tg, i) => i ? ctx.lineTo(tg[0], tg[1]) : ctx.moveTo(tg[0], tg[1])); ctx.stroke(); ctx.setLineDash([]);
        tags.forEach(([x, y, f]) => {
          ctx.font = "10px Bungee, sans-serif";
          const tw = ctx.measureText(f.name).width + 26;
          ctx.fillStyle = "rgba(16,33,49,.85)"; ctx.beginPath(); ctx.roundRect(x - tw / 2, y - 10, tw, 20, 10); ctx.fill();
          ctx.fillStyle = f.c; ctx.beginPath(); ctx.arc(x - tw / 2 + 10, y, 4 + Math.sin(sec * 4) * 0.8, 0, 7); ctx.fill();
          ctx.fillStyle = "#fff"; ctx.textAlign = "left"; ctx.textBaseline = "middle"; ctx.fillText(f.name, x - tw / 2 + 18, y + 1);
        });
        const fs = Math.max(9, h * 0.05);
        ctx.font = fs + "px Bungee, sans-serif";
        const code = "#PX7-42Q", cw2 = ctx.measureText(code).width + fs * 1.9 * 0.8;
        const cw = chip(ctx, w - cw2 - 10, h - fs * 1.9 - 10, code, "rgba(16,33,49,.8)", "#fff", fs);
        ctx.font = fs + "px Bungee, sans-serif";
        const lw = ctx.measureText("LOBBY 3/4").width + fs * 1.9 * 0.8;
        chip(ctx, w - cw - lw - 16, h - fs * 1.9 - 10, "LOBBY 3/4", "#3fa06f", "#fff", fs);
      });
    }

    // ---------- ENDLESS & QUESTS: run forever, collect XP, finish quests
    const end = $("#endless-art");
    if (end) {
      const bg = Pogo.img(G + "worlds/bg3.webp");
      const deco = [2, 4, 6, 8].map((n) => Pogo.img(G + "deko/w3/" + String(n).padStart(2, "0") + ".webp"));
      const pogo = new Pogo({ hat: 183, stick: "phoenix" });
      const orbs = [];
      let lastHop = -1;
      const quests = [["10 LOOPS", "10 LOOPS"], ["500 M", "500 M"], ["3 PERFECT TAPS", "3 PERFECT TAPS"]];
      const WHEEL = ["#f7c548", "#b8323a", "#4aa3df", "#3fa06f", "#b05ce0", "#e4572e"];
      stage(end, (ctx, w, h, t) => {
        const sec = t / 1000, speed = w * 0.22;
        ctx.save(); if (!cover(ctx, bg, w * 1.1, h, -((sec * 6) % (w * 0.1)))) { ctx.fillStyle = "#5a5f87"; ctx.fillRect(0, 0, w, h); } ctx.restore();
        ctx.fillStyle = "rgba(16,33,49,.25)"; ctx.fillRect(0, 0, w, h);
        const gy = h * 0.84;
        for (let i = 0; i < 6; i++) {
          const im = deco[i % 4]; if (!im.complete || !im.naturalWidth) continue;
          const ih = h * (0.22 + (i % 2) * 0.16), iw = ih * im.naturalWidth / im.naturalHeight;
          const x = ((i * w * 0.31 - sec * speed) % (w * 1.6) + w * 1.6) % (w * 1.6) - w * 0.3;
          ctx.drawImage(im, x, gy - ih + 2, iw, ih);
        }
        ctx.fillStyle = "#171a2c"; ctx.fillRect(0, gy, w, h - gy);
        ctx.fillStyle = "#2b2f4c"; ctx.fillRect(0, gy, w, 4);
        // the runner
        const HOPT = 0.62, n = Math.floor(sec / HOPT), u = (sec / HOPT) % 1;
        pogo.crouch = Math.max(0, 1 - u * 8, (u - 0.9) * 10);
        const x = w * 0.28, y = gy - hop01(u) * h * 0.28;
        const ang = n % 4 === 3 ? -u * Math.PI * 2 : -0.12;
        pogo.draw(ctx, x, y, ang, h * 0.44 / Pogo.HEIGHT, false);
        if (n !== lastHop) {                                  // landing: XP orbs fly to the bar
          lastHop = n;
          for (let j = 0; j < (n % 4 === 0 ? 5 : 2); j++) orbs.push({ x, y: gy - 6, t0: sec, d: 0.7 + j * 0.08 });
        }
        // XP bar
        const bx = w * 0.6, bw = w * 0.36, by = 14, bh = Math.max(10, h * 0.06);
        const fill = ((sec * 0.09) % 1);
        ctx.fillStyle = "rgba(16,33,49,.85)"; ctx.beginPath(); ctx.roundRect(bx, by, bw, bh, bh / 2); ctx.fill();
        ctx.fillStyle = "#7fe0a8"; ctx.beginPath(); ctx.roundRect(bx + 2, by + 2, Math.max(bh, (bw - 4) * fill), bh - 4, (bh - 4) / 2); ctx.fill();
        ctx.fillStyle = "#fff"; ctx.font = Math.round(bh * 0.8) + "px Bungee, sans-serif"; ctx.textAlign = "right"; ctx.textBaseline = "middle";
        ctx.fillText("XP", bx - 6, by + bh / 2 + 1);
        for (let j = orbs.length - 1; j >= 0; j--) {
          const o = orbs[j], q = (sec - o.t0) / o.d;
          if (q >= 1 || q < 0) { orbs.splice(j, 1); continue; }
          const tx = bx + (bw - 4) * fill, ty = by + bh / 2;
          const ox = o.x + (tx - o.x) * q, oy = o.y + (ty - o.y) * q - Math.sin(q * Math.PI) * h * 0.25;
          ctx.fillStyle = "#c8ff6a"; ctx.beginPath(); ctx.arc(ox, oy, 3.5, 0, 7); ctx.fill();
        }
        // distance
        const fs = Math.max(9, h * 0.05);
        chip(ctx, 10, 10, Math.floor(sec * 9) % 10000 + " M", "rgba(16,33,49,.85)", "#f7c548", fs);
        // quest toast
        const qi = Math.floor(sec / 5) % quests.length, qt = sec % 5;
        if (qt > 1.5 && qt < 4.3) {
          const slide = Math.min(1, (qt - 1.5) * 4, (4.3 - qt) * 4);
          ctx.globalAlpha = slide;
          chip(ctx, 10, 10 + fs * 2.4 + (1 - slide) * -10, "✓ QUEST · " + quests[qi][PP.lang === "de" ? 1 : 0], "#3fa06f", "#fff", fs);
          ctx.globalAlpha = 1;
        }
        // daily wheel
        const wr = h * 0.17, wx = w - wr - 12, wy = h - wr - 10, wa = sec * 1.4;
        for (let j = 0; j < 6; j++) {
          ctx.fillStyle = WHEEL[j]; ctx.beginPath(); ctx.moveTo(wx, wy);
          ctx.arc(wx, wy, wr, wa + j * Math.PI / 3, wa + (j + 1) * Math.PI / 3); ctx.fill();
        }
        ctx.strokeStyle = "#102131"; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(wx, wy, wr, 0, 7); ctx.stroke();
        ctx.fillStyle = "#102131"; ctx.beginPath(); ctx.arc(wx, wy, wr * 0.18, 0, 7); ctx.fill();
        ctx.beginPath(); ctx.moveTo(wx - 6, wy - wr - 6); ctx.lineTo(wx + 6, wy - wr - 6); ctx.lineTo(wx, wy - wr + 6); ctx.fill();
      });
    }
  }

  /* ---------------- HATS ---------------- */
  const RARITY = [
    { en: "Common", de: "Gewöhnlich", c: "#a9b4ba", w: 70 },
    { en: "Rare", de: "Selten", c: "#4aa3df", w: 22 },
    { en: "Epic", de: "Episch", c: "#b05ce0", w: 6.5 },
    { en: "Legendary", de: "Legendär", c: "#f5a524", w: 1.5 },
  ];
  function hats(m) {
    const pools = [[], [], [], []];
    m.hatRarity.forEach((r, i) => pools[r].push(i));
    pools.forEach((p, r) => { const el = document.getElementById("rc-" + r); if (el) el.textContent = p.length; });

    const wall = $("#hat-wall");
    if (wall && !wall.childElementCount) {
      const all = m.hatRarity.map((r, i) => i);
      const half = Math.ceil(all.length / 2);
      [all.slice(0, half), all.slice(half)].forEach((row) => {
        const div = document.createElement("div");
        div.className = "hat-row";
        const html = row.map((i) => '<span style="--c:' + RARITY[m.hatRarity[i]].c + '"><img src="' + Pogo.hatSrc(i) + '" alt="" loading="lazy"></span>').join("");
        div.innerHTML = html + html;
        wall.appendChild(div);
      });
    }

    // the machine rolls the rarity first, then a hat of that rarity (like the game)
    const reel = $("#machine-reel"), label = $("#machine-label"), glow = $("#machine-glow"), lever = $("#machine-lever"), go = $("#machine-go");
    if (!reel) return;
    let spinning = false, shown = 157;
    reel.innerHTML = '<div><img src="' + Pogo.hatSrc(shown) + '" alt=""></div>';
    function roll() {
      const total = RARITY.reduce((s, r) => s + r.w, 0);
      let x = Math.random() * total, r = 0;
      for (; r < 3; r++) { if (x < RARITY[r].w) break; x -= RARITY[r].w; }
      const pool = pools[r].length ? pools[r] : pools[0];
      return { r, hat: pool[Math.floor(Math.random() * pool.length)] };
    }
    function spin() {
      if (spinning) return;
      spinning = true;
      lever.classList.add("is-pulled");
      setTimeout(() => lever.classList.remove("is-pulled"), 380);
      glow.classList.remove("is-on");
      label.textContent = "…";
      const res = roll();
      const seq = [shown];
      for (let i = 0; i < 20; i++) seq.push(Math.floor(Math.random() * m.hatRarity.length));
      seq.push(res.hat);
      reel.style.transition = "none";
      reel.style.transform = "translateY(0)";
      reel.innerHTML = seq.map((i) => '<div><img src="' + Pogo.hatSrc(i) + '" alt=""></div>').join("");
      void reel.offsetHeight;
      const stepH = reel.firstElementChild.getBoundingClientRect().height;
      reel.style.transition = reduced ? "none" : "transform 2.1s cubic-bezier(.12,.75,.2,1.04)";
      reel.style.transform = "translateY(" + (-(seq.length - 1) * stepH) + "px)";
      setTimeout(() => {
        shown = res.hat;
        const R = RARITY[res.r];
        label.innerHTML = '<span><span class="rar" style="--c:' + R.c + '">' + PP.t(R.en, R.de).toUpperCase() + "</span>" + PP.t("Hat", "Hut") + " #" + (res.hat + 1) + "</span>";
        glow.style.setProperty("--glow", R.c);
        glow.classList.toggle("is-on", res.r >= 1);
        spinning = false;
      }, reduced ? 50 : 2150);
    }
    lever.addEventListener("click", spin);
    go.addEventListener("click", spin);
  }

  /* ---------------- SKABOO PARADE (rolling squares, squash on tap) ---------------- */
  function skaboos() {
    const host = $("#skaboo-parade");
    if (!host) return;
    // in-game sprite sizes in world units (from the Skaboo prefabs); the pogo is 0.95 tall
    // (collider widths; the coin Skaboo really is half the size of a red one)
    const SK = [
      ["RedSkaboo", 0.83], ["BluSkaboo", 0.91], ["GlueSkaboo", 0.5], ["TurSkaboo", 1.25],
      ["CoinSkaboo", 0.42], ["ExplodeSkaboo", 0.79], ["ZinkSkaboo", 1.42], ["SmallOraSkaboo", 1.12],
      ["CrystalSkaboo", 0.36], ["ScaleSkaboo", 1.15], ["RedSkabooSleep", 0.99], ["PurSkabooBig", 1.43],
    ];
    const SPEED = 38;
    const list = SK.map(([n, units]) => {
      const img = new Image();
      img.src = G + "skaboo/" + n + ".webp";
      img.alt = ""; img.draggable = false;
      host.appendChild(img);
      const o = { img, n, units, w: 0, h: 0, slot: 0, squash: 0, pop: 1, roll: n !== "CrystalSkaboo", bounceT: Math.random() * 6 };
      img.addEventListener("pointerdown", () => { if (o.squash <= 0 && o.pop >= 1) o.squash = 0.001; });
      return o;
    });
    let L = 0, W = 0;
    function layout() {
      W = host.clientWidth || window.innerWidth;
      const px = W < 600 ? 52 : 68;                         // pixels per world unit
      list.forEach((o) => {
        o.h = o.units * px;
        const im = o.img, ar = im.naturalWidth ? im.naturalWidth / im.naturalHeight : 1;
        o.w = o.h * ar;
        o.roll = o.n !== "CrystalSkaboo" && Math.abs(ar - 1) < 0.15;   // tall ones waddle instead
        im.style.height = o.h + "px"; im.style.width = o.w + "px";
      });
      // a rolling square sweeps ~1.21× its width: keep that much air between neighbours
      const need = list.reduce((sum, o) => sum + o.w * 1.25 + 26, 0);
      L = Math.max(need, W + 220);
      const extra = (L - need) / list.length;
      let x = 0;
      list.forEach((o) => { o.slot = x + o.w * 0.125; x += o.w * 1.25 + 26 + extra; });
    }
    list.forEach((o) => o.img.addEventListener("load", layout, { once: true }));
    layout();
    window.addEventListener("resize", layout);
    let on = false, last = performance.now(), travel = 0;
    new IntersectionObserver((e) => { on = e[0].isIntersecting; }).observe(host);
    function step(t) {
      requestAnimationFrame(step);
      const dt = Math.min(0.05, (t - last) / 1000); last = t;
      if (!on) return;
      if (!reduced) travel += SPEED * dt;
      list.forEach((o) => {
        // everyone moves at the same speed on a fixed loop: no overtaking, no overlap
        const x = ((o.slot + travel) % L + L) % L - (L - W) / 2 - 110;
        let y = 0, rot = 0, sx = 1, sy = 1;
        if (o.squash > 0) {
          o.squash += dt;
          const k = o.squash;
          if (k < 0.12) { sy = 1 - k / 0.12 * 0.75; sx = 1 + k / 0.12 * 0.5; }
          else if (k < 1.1) { sy = 0.25; sx = 1.5; o.img.style.opacity = String(Math.max(0, 1 - (k - 0.5) / 0.5)); }
          else { o.squash = 0; o.pop = 0; o.img.style.opacity = "1"; }
        } else {
          if (o.pop < 1) { o.pop = Math.min(1, o.pop + dt * 2.2); const e = 1 - Math.pow(1 - o.pop, 3); sx = sy = e; }
          if (o.roll) {
            const theta = (x / o.w) * (Math.PI / 2);
            const m = ((theta % (Math.PI / 2)) + Math.PI / 2) % (Math.PI / 2);
            rot = theta;
            y = -(o.w / 2) * (Math.SQRT2 * Math.cos(m - Math.PI / 4) - 1);
          } else if (!reduced) {
            o.bounceT += dt * 5;
            const big = o.n !== "CrystalSkaboo";
            y = -Math.abs(Math.sin(o.bounceT)) * (big ? 10 : 34);
            if (big) rot = Math.sin(o.bounceT) * 0.07;
          }
        }
        o.img.style.transformOrigin = o.squash > 0 || o.pop < 1 ? "50% 100%" : "50% 50%";
        o.img.style.transform = "translate(" + x + "px," + y + "px) rotate(" + rot + "rad) scale(" + sx + "," + sy + ")";
      });
    }
    requestAnimationFrame(step);
  }

  /* ---------------- LIVE PODIUM ---------------- */
  let podiumLevel = null, podiumRows = null;
  function renderPodium() {
    if (!podiumLevel) return;
    const L = podiumLevel;
    $("#podium-world").textContent = PP.t("World ", "Welt ") + L.world + " · Level " + L.n;
    $("#podium-name").textContent = L.name;
    const list = $("#podium-list");
    if (!podiumRows) return;
    if (!podiumRows.length) { list.innerHTML = '<li class="loading">' + PP.t("No times yet – be the first!", "Noch keine Zeiten – sei der Erste!") + "</li>"; return; }
    const medal = ["rank_gold", "rank_silver", "rank_bronze"];
    list.innerHTML = podiumRows.slice(0, 5).map((r, i) =>
      '<li><span class="rk">' + (i < 3 ? '<img src="' + G + "ui/" + medal[i] + '.webp" alt="' + (i + 1) + '">' : i + 1) + "</span>" +
      '<span class="av">' + (r.hat >= 0 ? '<img src="' + Pogo.hatSrc(r.hat) + '" alt="" loading="lazy">' : "") + "</span>" +
      '<a class="nm" href="src/pages/leaderboards.html?player=' + encodeURIComponent(r.uid) + '">' + PP.esc(r.name) + "</a>" +
      '<span class="tm">' + PP.fmtTime(r.time) + "</span></li>").join("");
  }
  function podium() {
    const card = $("#podium-card");
    if (!card || !window.LB) return;
    const picks = ["LevelEasy_1", "LevelEasy_2a", "LevelEasy_4a", "LevelEasy_6", "LevelEasy_8a", "LevelNormal_1", "LevelNormal_4"];
    const scene = picks[Math.floor(Math.random() * picks.length)];
    podiumLevel = LB.byScene[scene];
    $("#podium-level").src = G + "levels/" + scene + ".webp";
    renderPodium();
    let started = false;
    new IntersectionObserver((e, io) => {
      if (!e[0].isIntersecting || started) return;
      started = true; io.disconnect();
      LB.level(scene).then((rows) => { podiumRows = rows; renderPodium(); })
        .catch(() => { $("#podium-list").innerHTML = '<li class="loading">' + PP.t("Leaderboard is taking a break.", "Rangliste macht gerade Pause.") + "</li>"; });
    }, { rootMargin: "300px" }).observe(card);
  }

  /* ---------------- NEWS ---------------- */
  function news() {
    const host = $("#news-cards");
    if (!host || !window.PP_NEWS) return;
    const fmt = (d) => new Date(d + "T12:00:00").toLocaleDateString(PP.lang === "de" ? "de-DE" : "en-GB", { day: "numeric", month: "short", year: "numeric" });
    host.innerHTML = PP_NEWS.slice(0, 3).map((n) => {
      const t = n[PP.lang] || n.en;
      return '<a class="news-card" href="src/pages/news.html#' + n.id + '">' +
        '<div class="ph"><img src="' + G + n.img + '" alt="" loading="lazy"' + (n.imgFit === "contain" ? ' style="object-fit:contain;padding:18px;background:#2b1d2a"' : "") + "></div>" +
        '<div class="bd"><time datetime="' + n.date + '">' + fmt(n.date) + "</time><h3>" + t.title + "</h3><p>" + t.teaser + "</p></div></a>";
    }).join("");
  }
})();
