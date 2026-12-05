/* ==========================================================================
   POGO PLANET – hero: the main menu, alive.
   Parallax forest built from the World 1 deco pack, and the pogo player
   hopping on the planet. Tap him for a super jump with a flip – every
   flip lands with a new hat.
   ========================================================================== */
(function () {
  "use strict";
  const hero = document.querySelector(".hero");
  if (!hero) return;
  const G = (window.Pogo && Pogo.ASSET) || "src/assets/game/";
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // ---------- deterministic random so the forest looks the same every visit
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const pick = (a) => a[Math.floor(rnd() * a.length)];
  const deko = (n) => G + "deko/w1/" + String(n).padStart(2, "0") + ".webp";

  function addLayer(el, items) {
    const frag = document.createDocumentFragment();
    items.forEach((it) => {
      const i = new Image();
      i.src = deko(it.n);
      i.alt = "";
      i.decoding = "async";
      i.style.left = it.x + "%";
      i.style.height = "calc(var(--H) * " + it.h + ")";
      i.style.bottom = (it.b || 0) + "px";
      if (it.flip) i.style.transform = "scaleX(-1)";
      frag.appendChild(i);
    });
    el.appendChild(frag);
  }

  function buildForest() {
    const far = hero.querySelector(".layer.far"), mid = hero.querySelector(".layer.mid"), near = hero.querySelector(".layer.near");
    if (!far || far.childElementCount) return;
    const farItems = [], midItems = [], nearItems = [];
    // far: mountains and pines, a continuous ridge
    for (let x = -6; x < 104; x += 7 + rnd() * 6) {
      farItems.push({ n: pick([17, 18, 23, 24, 17, 18]), x, h: 0.2 + rnd() * 0.1, b: 30, flip: rnd() > 0.5 });
      if (rnd() > 0.35) farItems.push({ n: pick([21, 22]), x: x + 3, h: 0.22 + rnd() * 0.12, b: 30 });
    }
    // mid: round trees and pines, thinner in the middle where the planet sits
    for (let x = -4; x < 104; x += 5 + rnd() * 5) {
      const centre = Math.abs(x - 50) < 16;
      if (centre && rnd() > 0.35) continue;
      midItems.push({ n: pick([19, 20, 21, 22, 19, 13, 12]), x, h: (centre ? 0.15 : 0.2) + rnd() * 0.12, b: 30, flip: rnd() > 0.5 });
    }
    // near: bushes, grass, mushrooms and flowers along the ground
    for (let x = -3; x < 103; x += 3 + rnd() * 4) {
      const centre = Math.abs(x - 50) < 20;
      if (centre && rnd() > 0.25) continue;
      nearItems.push({ n: pick([9, 10, 11, 0, 3, 4, 14, 16, 42, 45, 46, 47, 49, 53, 56, 57, 34, 37, 43]), x, h: 0.05 + rnd() * 0.07, b: 30, flip: rnd() > 0.5 });
    }
    addLayer(far, farItems);
    addLayer(mid, midItems);
    addLayer(near, nearItems);
  }
  buildForest();

  // ---------- parallax on pointer + scroll
  const layers = [...hero.querySelectorAll(".layer")];
  let px = 0, py = 0, tx = 0, ty = 0;
  if (!reduced) {
    hero.addEventListener("pointermove", (e) => {
      const r = hero.getBoundingClientRect();
      tx = (e.clientX - r.left) / r.width - 0.5;
      ty = (e.clientY - r.top) / r.height - 0.5;
    });
  }

  // ---------- the pogo on the planet
  const canvas = document.getElementById("hero-stage");
  const ctx = canvas.getContext("2d");
  const planet = hero.querySelector(".hero-planet");
  const hint = hero.querySelector(".hero-hint");
  const pogo = new Pogo({ hat: 25, stick: "c1" });

  // hats he cycles through: epic + legendary first, they look best
  let meta = null;
  const hatQueue = [];
  fetch(G + "meta.json").then((r) => r.json()).then((m) => {
    meta = m;
    window.PP_META = m;
    const fancy = [], rest = [];
    m.hatRarity.forEach((r, i) => (r >= 2 ? fancy : rest).push(i));
    for (let k = 0; k < 40; k++) hatQueue.push(k % 3 === 2 ? pick(rest) : pick(fancy));
    hatQueue.slice(0, 4).forEach(Pogo.preloadHat);
    pogo.setHat(hatQueue.shift());
    document.dispatchEvent(new CustomEvent("pp:meta", { detail: m }));
  }).catch(() => {});

  const sticks = ["c1", "c20", "c15", "c27", "flower", "c33", "phoenix", "c23", "c5", "c36"];
  let stickIdx = 0;

  let W = 0, H = 0, dpr = 1, groundY = 0, cx = 0, scale = 0.4;
  function resize() {
    const r = hero.getBoundingClientRect();
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = r.width; H = r.height;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    const pr = planet.getBoundingClientRect();
    groundY = pr.top - r.top + pr.height * 0.035;
    cx = W / 2;
    const target = W <= 560 ? Math.max(120, Math.min(165, W * 0.42)) : Math.max(120, Math.min(215, H * 0.22));
    scale = target / Pogo.HEIGHT;
    placeHint(target);
  }
  // "tap him": the arrow tip (bottom-left of the hint) lands on his chest, right of the body,
  // at the height he is on average while hopping
  function placeHint(target) {
    if (!hint) return;
    const hop = Pogo.HOP_H / Pogo.HEIGHT * target;
    const ax = cx + target * 0.17, ay = groundY - target * 0.6 - hop * 0.35;
    hint.style.left = Math.round(ax - 4) + "px";
    let top = ay - hint.offsetHeight + 3;
    // short windows: stay below the buttons/console badge, the arrow then points lower at him
    const copy = hero.querySelector(".hero-consoles") || hero.querySelector(".hero-cta");
    if (copy) top = Math.max(top, copy.getBoundingClientRect().bottom - hero.getBoundingClientRect().top + 10);
    hint.style.top = Math.round(top) + "px";
    hint.classList.add("is-placed");
  }
  resize();
  window.addEventListener("resize", resize);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(resize);
  window.addEventListener("load", resize);

  // state, in pixels. Normal hopping = the main-menu hop (parabola, Pogo.HOP_T per hop).
  const st = { y: 0, vy: 0, angle: 0, spin: 0, phase: "hop", u: 0, superJump: false, flips: 0, swapDone: false };
  const gHop = () => H * 3.2;           // gravity px/s² for the big tap jump
  function launch() {
    st.vy = Math.sqrt(2 * gHop() * H * 0.34);
    st.phase = "air";
    st.superJump = true;
    st.swapDone = false;
    const airtime = 2 * st.vy / gHop();
    st.spin = (Math.PI * 2) / (airtime * 0.82);
  }

  function floatTag(text, x, y) {
    const el = document.createElement("div");
    el.className = "float-tag";
    el.textContent = text;
    el.style.left = x + "px";
    el.style.top = y + "px";
    hero.appendChild(el);
    setTimeout(() => el.remove(), 1400);
  }

  function hit(e) {
    const r = canvas.getBoundingClientRect();
    const x = e.clientX - r.left, y = e.clientY - r.top;
    const charTop = groundY - st.y - Pogo.HEIGHT * scale;
    const near = Math.abs(x - cx) < Math.max(90, 160 * scale / 0.4 * 0.5) && y > charTop - 60 && y < groundY + 20;
    if (!near) return false;
    if (st.phase === "air") return true;
    launch();
    hint && hint.classList.add("is-gone");
    return true;
  }
  canvas.addEventListener("pointerdown", (e) => { if (hit(e)) e.preventDefault(); });
  // let clicks that miss him fall through to the kiosks/buttons underneath
  canvas.addEventListener("pointermove", (e) => {
    const r = canvas.getBoundingClientRect();
    const x = e.clientX - r.left, y = e.clientY - r.top;
    const charTop = groundY - st.y - Pogo.HEIGHT * scale;
    const over = Math.abs(x - cx) < 80 && y > charTop - 40 && y < groundY + 10;
    canvas.style.cursor = over ? "pointer" : "";
  });
  canvas.style.pointerEvents = "none";
  hero.addEventListener("pointerdown", (e) => {
    if (e.target.closest("a, button")) return;
    hit(e);
  });

  let last = performance.now(), visible = true;
  new IntersectionObserver((en) => { visible = en[0].isIntersecting; }, { threshold: 0 }).observe(hero);

  function step(now) {
    requestAnimationFrame(step);
    let dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (!visible || document.hidden) return;
    if (reduced) dt *= 0.0;

    // parallax
    px += (tx - px) * 0.06; py += (ty - py) * 0.06;
    const sc = Math.min(window.scrollY, H);
    layers.forEach((l) => {
      const d = parseFloat(l.dataset.depth) || 0;
      l.style.transform = "translate3d(" + (-px * 60 * d) + "px," + (sc * d * 0.5 - py * 12 * d) + "px,0)";
    });

    // physics
    if (st.phase === "hop") {
      st.u += dt / Pogo.HOP_T;
      if (st.u >= 1) { st.u -= 1; pogo.land(); }
      st.y = Pogo.hop01(st.u) * Pogo.HOP_H * scale;
      pogo.tuck += (0 - pogo.tuck) * Math.min(1, dt * 6);
    } else {
      st.vy -= gHop() * dt;
      st.y += st.vy * dt;
      st.angle += st.spin * dt;
      pogo.tuck += (1 - pogo.tuck) * Math.min(1, dt * 8);
      if (!st.swapDone && st.angle > Math.PI) {
        st.swapDone = true;
        if (hatQueue.length) {
          pogo.setHat(hatQueue.shift());
          if (hatQueue.length) Pogo.preloadHat(hatQueue[0]);
        }
        stickIdx = (stickIdx + 1) % sticks.length;
        pogo.setStick(sticks[stickIdx]);
      }
      if (st.angle >= Math.PI * 2) {
        st.angle = 0;
        st.spin = 0;
        st.flips++;
        floatTag(PP.t("+1 LOOP!", "+1 LOOPING!"), cx, groundY - st.y - Pogo.HEIGHT * scale - 20);
      }
      if (st.y <= 0 && st.vy < 0) {
        pogo.land(Math.min(22, 5.94 * Math.sqrt(H * 0.34 / Math.max(1, Pogo.HOP_H * scale))));
        st.y = 0; st.angle = 0; st.phase = "hop"; st.u = 0; st.superJump = false;
      }
    }

    // draw
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    // contact shadow on the planet
    const sh = Math.max(0.25, 1 - st.y / (H * 0.4));
    ctx.fillStyle = "rgba(16,33,49," + (0.22 * sh) + ")";
    ctx.beginPath();
    ctx.ellipse(cx, groundY + 2, 46 * scale / 0.4 * sh, 7 * sh, 0, 0, Math.PI * 2);
    ctx.fill();
    // rotate around the body centre during flips, not the tip
    const pivot = 170 * scale;
    ctx.save();
    ctx.translate(cx, groundY - st.y - pivot);
    ctx.rotate(st.angle);
    pogo.draw(ctx, 0, pivot, 0, scale, false);
    ctx.restore();
  }
  requestAnimationFrame(step);
})();
