/* ==========================================================================
   POGO PLANET – playable mini level with the game's real physics.
   The player is the actual rigid body from UniversalPlayer.prefab
   (pogo-physics.js: colliders, mass, inertia, damping, solver, 60 Hz),
   driven by the PogoController rules:
     spin = rb.MoveRotation(120°/s × input), input ramps 6/s and decays 5/s,
     tip touching ground = velocity := stick direction × 10
       (impacts below 6 u/s soften it down to ×0.3),
     PerfectTapBoost: tap ≤ 0.10 s released ≤ 0.15 s before contact,
       ×1.3, combo 3 ×1.5, 6 ×1.7, 9 ×1.9,
     head trigger touching ground = death, respawn after 1 s.
   Input like the game: right half / left mouse / any key = tilt right,
   left half / right mouse / ← A = tilt left.
   ========================================================================== */
(function () {
  "use strict";
  const canvas = document.getElementById("playground");
  if (!canvas || !window.PogoPhysics) return;
  const ctx = canvas.getContext("2d");
  const G = (window.Pogo && Pogo.ASSET) || "src/assets/game/";
  const $ = (id) => document.getElementById(id);
  const hudTime = $("pg-time"), hudCombo = $("pg-combo"), hudBest = $("pg-best"), overlay = $("pg-overlay"), startBtn = $("pg-start");

  // ---------------- game constants (PogoController / PerfectTapBoost on UniversalPlayer)
  const DT = PogoPhysics.DT;
  const BOUNCE = 10, DYN_MAX = 6, DYN_MIN = 0.3;
  const ROT_SPEED = 120 * Math.PI / 180, ROT_ACC = 6, ROT_DECAY = 5;
  const TAP_MAX = 0.10, PRE_CONTACT = 0.15, BLOCKER_R = 0.32;
  const perfectMul = (combo) => combo >= 9 ? 1.9 : combo >= 6 ? 1.7 : combo >= 3 ? 1.5 : 1.3;
  const VIEW_H = 6.2;                     // game camera is 7.42 tall; a touch closer for the small frame
  const RIG = 0.864 / 340;                // world units per rig unit
  const RIG_ORIGIN = [0, -0.515];         // where the rig's stick tip sits in player space
  const RESPAWN = 1.0;
  const DEBUG = /pgdebug/.test(location.search);

  // ---------------- level "First Hop" (units, y up, x right). [x, y, w, h]
  const solids = [
    [-6, -12, 14, 12],
    [11, -12, 6, 12.8],
    [17, -12, 4, 14],
    [25, -12, 5, 13],
    [38, -12, 6, 12],
    [44, -12, 14, 12],
    [50, -12, 3.5, 13.6],
    [58, -12, 4, 13.5],
    [62, -12, 12, 12.6],
    [-12, -12, 6, 30],
    [74, -12, 6, 30],
  ];
  const skaboo = [32.2, 2.4, 1.5, 1.5];   // blue skaboo: solid & bouncy like ground
  solids.push(skaboo);
  const checkpoints = [[0, 0], [27, 1], [41, 0]];
  const FLAG = [69, 0.6];

  // decoration: [sprite, x, groundY, height, layer(0 = behind, 1 = front)]
  const decoItems = [
    [19, -3.5, 0, 3.2, 0], [12, 3.8, 0, 1.3, 0], [45, 6.4, 0, 0.6, 1], [0, 1.4, 0, 0.5, 1],
    [21, 13.5, 0.8, 2.8, 0], [49, 12, 0.8, 0.55, 1], [64, 19.2, 2, 1.4, 0], [3, 18, 2, 0.5, 1],
    [20, 27.5, 1, 2.9, 0], [46, 29, 1, 0.45, 1], [56, 26, 1, 0.9, 1],
    [22, 40.5, 0, 2.6, 0], [11, 42.5, 0, 1, 1], [60, 39, 0, 1.2, 0],
    [9, 45.5, 0, 0.8, 1], [53, 53, 0, 0.7, 1], [19, 55.5, 0, 3.1, 0], [36, 52, 0, 0.6, 1],
    [47, 60, 1.5, 0.5, 1], [21, 63.5, 0.6, 2.7, 0], [10, 66, 0.6, 0.9, 1], [67, 72, 0.6, 1.4, 0],
  ];
  const bgItems = [];
  {
    let s = 11; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    for (let x = -20; x < 120; x += 3 + r() * 4) bgItems.push([[17, 18, 23, 24, 21, 22][Math.floor(r() * 6)], x, 3 + r() * 3, r() > 0.5]);
  }
  const deko = (n) => Pogo.img(G + "deko/w1/" + String(n).padStart(2, "0") + ".webp");
  const skabooImg = Pogo.img(G + "skaboo/BluSkaboo.webp");
  const sleepyImg = Pogo.img(G + "skaboo/RedSkabooSleep.webp");

  // ---------------- state
  const pogo = new Pogo({ hat: 157, stick: "c20" });
  const body = new PogoPhysics.Body(solids);
  const S = {
    running: false, finished: false,
    rotIn: 0, revIn: 0,
    pressR: false, pressL: false,
    pressStart: 0, lastTapUp: -9, combo: 0, lastPerfect: -9, simT: 0,
    dead: false, deadT: 0, cp: 0, head: null,
    t: 0, camX: 0, camY: 2,
    airAccum: 0, lastA: 0,
    shake: 0, particles: [], popups: [],
  };
  let best = null;
  try { best = parseFloat(localStorage.getItem("pp-best-firsthop2")) || null; } catch (e) { /* ignore */ }
  const showBest = () => { hudBest.textContent = best ? (PP.t("Best ", "Best ") + PP.fmtTime(best)) : ""; };
  showBest();

  function spawn(cpIndex) {
    const c = checkpoints[cpIndex];
    body.reset(c[0], c[1] + 0.56, 0);       // tip just above the ground, like a respawn
    S.rotIn = 0; S.revIn = 0; S.dead = false; S.head = null; S.combo = 0; S.airAccum = 0; S.lastA = 0;
    pogo.crouch = 0; pogo.tuck = 0; pogo.headless = false;
  }
  function restart() {
    S.cp = 0; spawn(0); S.t = 0; S.finished = false; S.running = true; S.pressR = S.pressL = false;
    S.camX = body.x; S.camY = 2.4;
    overlay.classList.add("is-hidden");
    hudCombo.textContent = "";
  }

  // ---------------- input
  const now = () => S.simT;                 // Time.time of the simulation
  function down(side) {
    if (!S.running) return;
    if (side === "L") S.pressL = true; else { if (!S.pressR) S.pressStart = now(); S.pressR = true; }
  }
  function up(side) {
    if (side === "L") { S.pressL = false; return; }
    if (S.pressR) {
      const dur = now() - S.pressStart;
      if (dur > 0 && dur <= TAP_MAX) S.lastTapUp = now();
    }
    S.pressR = false;
  }
  const activePointers = new Map();
  canvas.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    canvas.focus({ preventScroll: true });
    if (!S.running) { restart(); }
    const r = canvas.getBoundingClientRect();
    let side = "R";
    if (e.pointerType === "mouse") side = e.button === 2 ? "L" : "R";
    else side = (e.clientX - r.left) < r.width / 2 ? "L" : "R";
    activePointers.set(e.pointerId, side);
    canvas.setPointerCapture(e.pointerId);
    down(side);
  });
  const release = (e) => { const side = activePointers.get(e.pointerId); if (side) { activePointers.delete(e.pointerId); up(side); } };
  canvas.addEventListener("pointerup", release);
  canvas.addEventListener("pointercancel", release);
  canvas.addEventListener("contextmenu", (e) => e.preventDefault());
  canvas.addEventListener("keydown", (e) => {
    if (e.repeat) { if (e.code === "Space") e.preventDefault(); return; }
    if (e.code === "KeyR") { restart(); return; }
    if (e.code === "Tab" || e.code === "Escape") return;
    e.preventDefault();
    if (!S.running) { restart(); }
    down(e.code === "ArrowLeft" || e.code === "KeyA" ? "L" : "R");
  });
  canvas.addEventListener("keyup", (e) => { up(e.code === "ArrowLeft" || e.code === "KeyA" ? "L" : "R"); });
  canvas.addEventListener("blur", () => { S.pressL = S.pressR = false; });
  startBtn && startBtn.addEventListener("click", () => { restart(); canvas.focus({ preventScroll: true }); });

  // ---------------- helpers
  function popup(text, x, y, color) { S.popups.push({ text, x, y, t: 0, color: color || "#fff" }); }
  function dust(x, y, n, color) {
    for (let i = 0; i < n; i++) S.particles.push({ x, y, vx: (Math.random() - 0.5) * 3, vy: Math.random() * 2.2, t: 0, life: 0.5 + Math.random() * 0.4, c: color || "#e9e2cf" });
  }
  const headPos = () => body.toWorld(PogoPhysics.HEAD[0], PogoPhysics.HEAD[1]);
  function nearGround(p, r) {
    for (const q of solids) {
      const cx = Math.max(q[0], Math.min(p[0], q[0] + q[2])), cy = Math.max(q[1], Math.min(p[1], q[1] + q[3]));
      if ((p[0] - cx) ** 2 + (p[1] - cy) ** 2 < r * r) return true;
    }
    return false;
  }

  // HeadCollision: the head comes off, the body crumples, respawn after 1 s
  function die() {
    if (S.dead) return;
    S.dead = true; S.deadT = 0; S.shake = 0.35;
    S.combo = 0; hudCombo.textContent = "";
    S.rotIn = S.revIn = 0;
    const h = headPos();
    S.head = { x: h[0], y: h[1], vx: body.vx * 0.4 + (Math.random() - 0.5) * 2, vy: 3 + Math.random(), a: -body.a, w: (Math.random() - 0.5) * 14 };
    pogo.headless = true;
    dust(h[0], h[1], 18, "#102131");
  }

  // PogoController.DoBounce + PerfectTapBoost.ComputeMultiplier
  function bounce(impact) {
    let strength = BOUNCE;
    if (impact < DYN_MAX) strength *= DYN_MIN + (1 - DYN_MIN) * (impact / DYN_MAX);
    const timed = (S.simT - S.lastTapUp) <= PRE_CONTACT;
    const perfect = timed && !nearGround(headPos(), BLOCKER_R);
    let mul = 1;
    if (perfect) {
      if (S.simT - S.lastPerfect > 0.08) { S.combo++; S.lastPerfect = S.simT; }
      mul = perfectMul(S.combo);
      hudCombo.textContent = "PERFECT ×" + mul.toFixed(1) + (S.combo > 1 ? "  " + S.combo + "×" : "");
      hudCombo.classList.remove("pop"); void hudCombo.offsetWidth; hudCombo.classList.add("pop");
    } else if (S.combo) {
      S.combo = 0; hudCombo.textContent = "";
    }
    body.launch(strength * mul);
    pogo.crouch = Math.min(1, 0.35 + impact / 9);
    const tip = body.toWorld(0.0123, -0.52);
    dust(tip[0], tip[1], perfect ? 10 : 5, perfect ? "#ffd864" : "#e9e2cf");
  }

  function physics() {
    S.simT += DT;
    if (S.dead) {
      S.deadT += DT;
      body.step(0);                          // the body keeps tumbling, no more bounces
      const h = S.head;
      h.vy -= PogoPhysics.GRAV * DT; h.x += h.vx * DT; h.y += h.vy * DT; h.a += h.w * DT;
      for (const q of solids) {
        if (h.x > q[0] && h.x < q[0] + q[2] && h.y - 0.09 < q[1] + q[3] && h.y > q[1] + q[3] - 0.3 && h.vy < 0) {
          h.y = q[1] + q[3] + 0.09; h.vy *= -0.45; h.vx *= 0.7; h.w *= 0.6;
        }
      }
      if (S.deadT >= RESPAWN) spawn(S.cp);
      return;
    }
    // FixedUpdate: rotation input -> one MoveRotation per step
    S.rotIn = S.pressR ? Math.min(1, S.rotIn + ROT_ACC * DT) : S.rotIn + (0 - S.rotIn) * ROT_DECAY * DT;
    S.revIn = S.pressL ? Math.min(1, S.revIn + ROT_ACC * DT) : S.revIn + (0 - S.revIn) * ROT_DECAY * DT;
    let d = 0;
    if (S.rotIn > 0.001) d -= ROT_SPEED * S.rotIn * DT;
    if (S.revIn > 0.001) d += ROT_SPEED * S.revIn * DT;

    const r = body.step(d);
    if (r.tipBegin) bounce(r.tipBegin.impact);

    // loops (only counted in the air)
    if (!r.grounded) {
      S.airAccum += Math.abs(body.a - S.lastA);
      if (S.airAccum >= Math.PI * 2) { S.airAccum -= Math.PI * 2; popup("+1 LOOP", body.x, body.y + 1.2, "#ffd864"); }
    } else S.airAccum = 0;
    S.lastA = body.a;

    if (r.headHit || body.y < -9) { die(); return; }

    // checkpoints
    for (let i = S.cp + 1; i < checkpoints.length; i++) {
      if (body.x > checkpoints[i][0] - 0.5) { S.cp = i; popup(PP.t("CHECKPOINT", "CHECKPOINT"), checkpoints[i][0], checkpoints[i][1] + 2.4, "#7fe0a8"); }
    }
    // finish
    if (S.running && !S.finished && Math.abs(body.x - FLAG[0]) < 0.8 && body.y < FLAG[1] + 2.5) {
      S.finished = true; S.running = false;
      const newBest = !best || S.t < best;
      if (newBest) { best = S.t; try { localStorage.setItem("pp-best-firsthop2", String(best)); } catch (e) { /* ignore */ } }
      showBest();
      overlay.querySelector(".pg-title").textContent = PP.fmtTime(S.t) + (newBest ? " ★" : "");
      overlay.querySelector(".pg-sub").textContent = newBest ? PP.t("New best time! The real game has 53 more levels.", "Neue Bestzeit! Das echte Spiel hat noch 53 Level mehr.") : PP.t("Nice run! The real game has 53 more levels.", "Starker Lauf! Das echte Spiel hat noch 53 Level mehr.");
      startBtn.textContent = PP.t("Again", "Nochmal");
      overlay.classList.remove("is-hidden");
      dust(FLAG[0], FLAG[1] + 1, 30, "#ffd864");
    }
  }

  // idle demo before the first run: hop in place, balancing like a player would
  function demoInput() {
    const home = checkpoints[0][0] + 3;
    // where the stick will end up once the input has faded out (decay 5/s)
    const coast = (S.revIn - S.rotIn) * ROT_SPEED / ROT_DECAY;
    const want = Math.max(-0.12, Math.min(0.12, body.vx * 0.06 + (body.x - home) * 0.03));
    const err = body.a + coast - want;
    S.pressR = err > 0.015; S.pressL = err < -0.015;
  }

  // ---------------- rendering
  let W = 0, H = 0, dpr = 1, ppu = 60;
  function resize() {
    const r = canvas.getBoundingClientRect();
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = r.width; H = r.height;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    ppu = H / VIEW_H;
  }
  resize();
  window.addEventListener("resize", resize);

  function drawImageAt(img, x, gy, h, flip) {
    if (!img.complete || !img.naturalWidth) return;
    const w = h * img.naturalWidth / img.naturalHeight;
    ctx.save();
    ctx.translate(x, gy);
    ctx.scale(flip ? -1 : 1, -1);
    ctx.drawImage(img, -w / 2, -h, w, h);
    ctx.restore();
  }

  function render() {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    // sky like world 1
    const sky = ctx.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, "#aab896"); sky.addColorStop(0.6, "#8ea386"); sky.addColorStop(1, "#738d7c");
    ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
    // sun
    const sunX = W * 0.78 - S.camX * 2, sunY = H * 0.2;
    ctx.fillStyle = "rgba(247,197,72,.18)"; ctx.beginPath(); ctx.arc(sunX, sunY, H * 0.11, 0, 7); ctx.fill();
    ctx.fillStyle = "#f7c548"; ctx.beginPath(); ctx.arc(sunX, sunY, H * 0.07, 0, 7); ctx.fill();

    const shx = S.shake > 0 ? (Math.random() - 0.5) * 10 * S.shake : 0, shy = S.shake > 0 ? (Math.random() - 0.5) * 10 * S.shake : 0;

    // far parallax silhouettes
    ctx.save();
    ctx.globalAlpha = 0.38;
    ctx.translate(W / 2 - S.camX * ppu * 0.35 + shx * 0.3, H * 0.86 + (S.camY - 2.4) * ppu * 0.3);
    ctx.scale(ppu, ppu);
    for (const b of bgItems) drawImageAt(deko(b[0]), b[1], 0, b[2], b[3]);
    ctx.restore();

    // world
    ctx.save();
    ctx.translate(W / 2 - S.camX * ppu + shx, H * 0.5 + S.camY * ppu + shy);
    ctx.scale(ppu, -ppu);

    for (const d of decoItems) if (d[4] === 0) drawImageAt(deko(d[0]), d[1], d[2], d[3]);

    // platforms
    for (const r of solids) {
      if (r === skaboo) continue;
      ctx.fillStyle = "#1a2622";
      ctx.fillRect(r[0], r[1], r[2], r[3]);
      ctx.fillStyle = "#2c4537";
      ctx.fillRect(r[0], r[1] + r[3] - 0.12, r[2], 0.12);
    }
    // skaboo block
    if (skabooImg.complete && skabooImg.naturalWidth) {
      ctx.save(); ctx.translate(skaboo[0], skaboo[1] + skaboo[3]); ctx.scale(1, -1);
      ctx.drawImage(skabooImg, 0, 0, skaboo[2], skaboo[3]); ctx.restore();
    }
    // sleepy red skaboo (harmless)
    drawImageAt(sleepyImg, 49.5, 0, 0.9);

    // checkpoints + flag
    checkpoints.forEach((c, i) => {
      if (i === 0) return;
      ctx.fillStyle = "#102131"; ctx.fillRect(c[0] - 0.04, c[1], 0.08, 1.3);
      ctx.fillStyle = i <= S.cp ? "#3fa06f" : "#b8323a";
      ctx.beginPath(); ctx.moveTo(c[0] + 0.04, c[1] + 1.3); ctx.lineTo(c[0] + 0.55, c[1] + 1.12); ctx.lineTo(c[0] + 0.04, c[1] + 0.94); ctx.fill();
    });
    ctx.fillStyle = "#102131"; ctx.fillRect(FLAG[0] - 0.06, FLAG[1], 0.12, 2.6);
    const wave = Math.sin(performance.now() / 200) * 0.06;
    ctx.fillStyle = "#f3ead6";
    ctx.beginPath(); ctx.moveTo(FLAG[0] + 0.06, FLAG[1] + 2.6); ctx.lineTo(FLAG[0] + 1.2, FLAG[1] + 2.3 + wave); ctx.lineTo(FLAG[0] + 0.06, FLAG[1] + 1.95); ctx.fill();
    ctx.fillStyle = "#102131"; ctx.beginPath(); ctx.arc(FLAG[0] + 0.45, FLAG[1] + 2.28, 0.09, 0, 7); ctx.fill();

    // particles
    for (const p of S.particles) {
      ctx.globalAlpha = Math.max(0, 1 - p.t / p.life);
      ctx.fillStyle = p.c; ctx.beginPath(); ctx.arc(p.x, p.y, 0.07, 0, 7); ctx.fill();
    }
    ctx.globalAlpha = 1;

    // the pogo (rig draws with y down; flip back)
    ctx.save();
    const tip = body.toWorld(RIG_ORIGIN[0], RIG_ORIGIN[1]);
    ctx.translate(tip[0], tip[1]);
    ctx.scale(1, -1);
    pogo.draw(ctx, 0, 0, -body.a, RIG, false);
    ctx.restore();
    if (DEBUG) {
      ctx.lineWidth = 0.008; ctx.strokeStyle = "#ff2d55";
      for (const sh of PogoPhysics.SHAPES) {
        ctx.beginPath();
        if (sh.circ) { const p = body.toWorld(sh.circ[0], sh.circ[1]); ctx.arc(p[0], p[1], sh.circ[2], 0, 7); }
        else sh.verts.forEach((v, i) => { const p = body.toWorld(v[0], v[1]); i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]); });
        ctx.closePath(); ctx.stroke();
      }
      const h = headPos(); ctx.beginPath(); ctx.arc(h[0], h[1], PogoPhysics.HEAD_R, 0, 7); ctx.stroke();
    }
    if (S.head) {
      ctx.save();
      ctx.translate(S.head.x, S.head.y);
      ctx.scale(1, -1);
      pogo.drawHead(ctx, 0, 0, S.head.a, RIG);
      ctx.restore();
    }

    for (const d of decoItems) if (d[4] === 1) drawImageAt(deko(d[0]), d[1], d[2], d[3]);
    ctx.restore();

    // popups (screen space)
    ctx.font = "16px Bungee, sans-serif"; ctx.textAlign = "center";
    for (const p of S.popups) {
      const sx = W / 2 + (p.x - S.camX) * ppu, sy = H * 0.5 - (p.y - S.camY) * ppu - p.t * 40;
      ctx.globalAlpha = Math.max(0, 1 - p.t / 1.1);
      ctx.fillStyle = "#102131"; ctx.fillText(p.text, sx, sy + 3);
      ctx.fillStyle = p.color; ctx.fillText(p.text, sx, sy);
    }
    ctx.globalAlpha = 1;
  }

  // ---------------- loop
  let last = performance.now(), acc = 0, visible = false;
  const STEP = 1 / 60;
  new IntersectionObserver((en) => { visible = en[0].isIntersecting; }, { threshold: 0.05 }).observe(canvas);
  spawn(0); S.camX = 3; S.camY = 2.4;
  canvas._pg = S;

  function frame(t) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.1, (t - last) / 1000);
    last = t;
    if (!visible) return;
    if (S.running) {
      acc += dt;
      while (acc >= STEP) { physics(); if (!S.dead && !S.finished) S.t += STEP; acc -= STEP; }
      hudTime.textContent = PP.fmtTime(S.t);
    } else {
      // idle demo: let him hop in place before the run starts
      acc += dt;
      while (acc >= STEP) { if (!S.finished) { demoInput(); physics(); } acc -= STEP; }
    }
    // visuals
    pogo.crouch += (0 - pogo.crouch) * Math.min(1, dt * 7);
    pogo.nod = pogo.crouch * 0.2;
    pogo.tuck += ((S.rotIn > 0.5 || S.revIn > 0.5 ? 0.6 : 0) - pogo.tuck) * Math.min(1, dt * 6);
    S.shake = Math.max(0, S.shake - dt);
    for (const p of S.particles) { p.t += dt; p.vy -= 6 * dt; p.x += p.vx * dt; p.y += p.vy * dt; }
    S.particles = S.particles.filter((p) => p.t < p.life);
    for (const p of S.popups) p.t += dt;
    S.popups = S.popups.filter((p) => p.t < 1.1);
    // camera
    const lookX = body.x + body.vx * 0.35;
    S.camX += (lookX - S.camX) * Math.min(1, dt * 3.5);
    S.camY += (Math.max(2.4, body.y - 0.2) - S.camY) * Math.min(1, dt * 2);
    render();
  }
  requestAnimationFrame(frame);
  if (window.PP) PP.onLang(showBest);
})();
