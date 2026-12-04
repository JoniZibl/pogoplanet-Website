/* ==========================================================================
   POGO PLANET – the player's rigid body, ported 1:1 from the game.
   Values come straight from UniversalPlayer.prefab + Physics2D settings:
     mass 1, inertia 0.0479, centre of mass (-0.0178, -0.2186),
     gravity 9.81 × 0.95, angular damping 100, 60 Hz, 8 velocity / 6 position
     iterations, contact offset 0.01, the four stick colliders (shaft, foot
     plate, tip box, tip circle) and the head trigger.
   The solver is a small Box2D-style sequential-impulse solver: same step
   order as Unity (collide → integrate velocity → solve → integrate position
   → position correction → collision callbacks), checked against recorded
   runs of the real prefab inside Unity.
   Units: world units, y up, angles in radians counter-clockwise (= rb.rotation).
   ========================================================================== */
(function (root) {
  "use strict";

  const DT = 1 / 60;
  const GRAV = 9.81 * 0.95;
  const ANG_DAMP = 100;
  const INV_M = 1, INV_I = 1 / 0.047908;
  const COM = [-0.0178, -0.2186];
  const POLY_R = 0.01;             // Physics2D "Default Contact Offset"
  const SLOP = 0.005, BAUM = 0.2, MAX_CORR = 0.2, VEL_THRESH = 1;
  const VEL_IT = 8, POS_IT = 6;
  const GROUND_FRICTION = 0.4;

  // root-local colliders of the stick (body, arms and legs have no collision)
  const SHAPES = [
    { box: [-0.0544, -0.4026, -0.0080, 0.1854], fr: 0.2, re: 0.3, tip: false },  // shaft
    { box: [-0.0312, -0.4496, 0.0562, -0.4186], fr: 0.4, re: 0, tip: false },    // foot plate
    { box: [-0.0326, -0.4869, 0.0572, -0.4521], fr: 0.4, re: 0, tip: true },     // tip box
    { circ: [0.0123, -0.4760, 0.0449], fr: 0.4, re: 0, tip: true },              // tip circle
  ];
  for (const s of SHAPES) {
    if (s.box) { const b = s.box; s.verts = [[b[0], b[1]], [b[2], b[1]], [b[2], b[3]], [b[0], b[3]]]; }
  }
  const HEAD = [0, 0.343], HEAD_R = 0.0882;
  const BOUND_R = 0.6;             // circle around the COM that holds every collider

  // ---------------- small geometry helpers
  // closest point of an AABB [x, y, w, h] to (px, py); returns signed info
  function pointVsRect(px, py, r) {
    const x0 = r[0], y0 = r[1], x1 = r[0] + r[2], y1 = r[1] + r[3];
    const inside = px > x0 && px < x1 && py > y0 && py < y1;
    if (!inside) {
      const cx = px < x0 ? x0 : px > x1 ? x1 : px;
      const cy = py < y0 ? y0 : py > y1 ? y1 : py;
      const dx = px - cx, dy = py - cy, d = Math.hypot(dx, dy);
      return { d, nx: d > 1e-9 ? dx / d : 0, ny: d > 1e-9 ? dy / d : 1, cx, cy };
    }
    // inside: leave through the nearest face
    const pl = px - x0, pr = x1 - px, pb = py - y0, pt = y1 - py;
    const m = Math.min(pl, pr, pb, pt);
    if (m === pt) return { d: -pt, nx: 0, ny: 1, cx: px, cy: y1 };
    if (m === pb) return { d: -pb, nx: 0, ny: -1, cx: px, cy: y0 };
    if (m === pl) return { d: -pl, nx: -1, ny: 0, cx: x0, cy: py };
    return { d: -pr, nx: 1, ny: 0, cx: x1, cy: py };
  }

  class Body {
    constructor(solids) {
      this.solids = solids;          // [[x, y, w, h, tag?], ...] – all "Ground"
      this.reset(0, 0, 0);
    }
    reset(x, y, a) {
      this.a = a || 0;
      const c = Math.cos(this.a), s = Math.sin(this.a);
      this.cx = x + c * COM[0] - s * COM[1];
      this.cy = y + s * COM[0] + c * COM[1];
      this.vx = 0; this.vy = 0; this.w = 0;
      this.touch = new Set();
      this.grounded = false;
    }
    // pivot (= transform.position of the player root)
    get x() { return this.cx - (Math.cos(this.a) * COM[0] - Math.sin(this.a) * COM[1]); }
    get y() { return this.cy - (Math.sin(this.a) * COM[0] + Math.cos(this.a) * COM[1]); }
    toWorld(lx, ly) {
      const c = Math.cos(this.a), s = Math.sin(this.a);
      const dx = lx - COM[0], dy = ly - COM[1];
      return [this.cx + c * dx - s * dy, this.cy + s * dx + c * dy];
    }
    stickDir() { return [-Math.sin(this.a), Math.cos(this.a)]; }

    // ---- contact generation (all contacts with separation < 0, radius-inflated)
    contacts() {
      const out = [];
      const c = Math.cos(this.a), s = Math.sin(this.a);
      for (let j = 0; j < this.solids.length; j++) {
        const r = this.solids[j];
        if (this.cx + BOUND_R < r[0] || this.cx - BOUND_R > r[0] + r[2] || this.cy + BOUND_R < r[1] || this.cy - BOUND_R > r[1] + r[3]) continue;
        for (let i = 0; i < SHAPES.length; i++) {
          const sh = SHAPES[i];
          if (sh.circ) {
            const p = this.toWorld(sh.circ[0], sh.circ[1]);
            const q = pointVsRect(p[0], p[1], r);
            const sep = q.d - sh.circ[2] - POLY_R;
            if (sep < 0) out.push({ i, j, kind: 0, lx: sh.circ[0], ly: sh.circ[1], rad: sh.circ[2] + POLY_R, qx: q.cx, qy: q.cy, px: p[0] - q.nx * sh.circ[2], py: p[1] - q.ny * sh.circ[2], nx: q.nx, ny: q.ny, sep });
            continue;
          }
          // polygon vertices against the rect
          for (const v of sh.verts) {
            const p = this.toWorld(v[0], v[1]);
            const q = pointVsRect(p[0], p[1], r);
            const sep = q.d - 2 * POLY_R;
            if (sep < 0) out.push({ i, j, kind: 0, lx: v[0], ly: v[1], rad: 2 * POLY_R, qx: q.cx, qy: q.cy, px: p[0], py: p[1], nx: q.nx, ny: q.ny, sep });
          }
          // rect corners against the polygon (ledges poking into the shaft)
          const b = sh.box;
          const corners = [[r[0], r[1]], [r[0] + r[2], r[1]], [r[0] + r[2], r[1] + r[3]], [r[0], r[1] + r[3]]];
          for (const k of corners) {
            const dx = k[0] - this.cx, dy = k[1] - this.cy;
            const lx = c * dx + s * dy + COM[0], ly = -s * dx + c * dy + COM[1];
            const q = pointVsRect(lx, ly, [b[0], b[1], b[2] - b[0], b[3] - b[1]]);
            const sep = q.d - 2 * POLY_R;
            if (sep >= 0) continue;
            // normal from ground to body = -(box outward normal), into world space
            const nx = -(c * q.nx - s * q.ny), ny = -(s * q.nx + c * q.ny);
            out.push({ i, j, kind: 1, lx: q.cx, ly: q.cy, lnx: q.nx, lny: q.ny, px: k[0], py: k[1], nx, ny, sep });
          }
        }
      }
      return out;
    }

    // re-evaluate a contact at the current pose (Box2D position solver style)
    reeval(k) {
      const c = Math.cos(this.a), s = Math.sin(this.a);
      if (k.kind === 0) {
        const p = this.toWorld(k.lx, k.ly);
        const sep = (p[0] - k.qx) * k.nx + (p[1] - k.qy) * k.ny - k.rad;
        const off = k.rad - 2 * POLY_R;      // circle: contact on its rim
        return { px: p[0] - k.nx * off, py: p[1] - k.ny * off, sep };
      }
      const f = this.toWorld(k.lx, k.ly);
      const fnx = c * k.lnx - s * k.lny, fny = s * k.lnx + c * k.lny;
      k.nx = -fnx; k.ny = -fny;
      return { px: k.px, py: k.py, sep: (k.px - f[0]) * fnx + (k.py - f[1]) * fny - 2 * POLY_R };
    }

    /**
     * One FixedUpdate + Physics2D.Simulate.
     * rotDelta: radians for rb.MoveRotation this step (0 = none).
     * Returns { tipBegin: {impact, nx, ny} | null, grounded, headHit }.
     */
    step(rotDelta) {
      // --- collide (start of step) + begin events
      const cs = this.contacts();
      const wNow = rotDelta !== 0 ? rotDelta / DT : this.w;   // MoveRotation drives this step
      const now = new Set();
      let tipBegin = null;
      for (const k of cs) {
        const key = k.i * 4096 + k.j;
        if (now.has(key)) continue;
        now.add(key);
        // a tip collider starts touching ground the tip was not already on
        // (tip box + tip circle share one surface – one bounce, like the game)
        const wasOn = this.touch.has(2 * 4096 + k.j) || this.touch.has(3 * 4096 + k.j);
        if (!wasOn && SHAPES[k.i].tip && !tipBegin) {
          // Collision2D.relativeVelocity: velocity at the contact point, before the step
          const rx = k.px - this.cx, ry = k.py - this.cy;
          const vpx = this.vx - wNow * ry, vpy = this.vy + wNow * rx;
          tipBegin = { impact: Math.abs(vpx * k.nx + vpy * k.ny), nx: k.nx, ny: k.ny };
        }
      }
      this.touch = now;
      this.grounded = cs.length > 0;

      // --- integrate velocities
      this.vy -= GRAV * DT;
      this.w *= 1 / (1 + DT * ANG_DAMP);
      const moving = rotDelta !== 0;
      const wKeep = this.w;
      if (moving) this.w = rotDelta / DT;

      // --- velocity constraints
      for (const k of cs) {
        const sh = SHAPES[k.i];
        k.rx = k.px - this.cx; k.ry = k.py - this.cy;
        const rn = k.rx * k.ny - k.ry * k.nx;
        const rt = k.rx * -k.nx - k.ry * k.ny;      // tangent t = (ny, -nx)
        k.mN = 1 / (INV_M + INV_I * rn * rn);
        k.mT = 1 / (INV_M + INV_I * rt * rt);
        k.mu = Math.sqrt(sh.fr * GROUND_FRICTION);
        const vpx = this.vx - this.w * k.ry, vpy = this.vy + this.w * k.rx;
        const vn = vpx * k.nx + vpy * k.ny;
        k.bias = vn < -VEL_THRESH ? -sh.re * vn : 0;
        k.lN = 0; k.lT = 0;
      }
      for (let it = 0; it < VEL_IT; it++) {
        for (const k of cs) {
          const tx = k.ny, ty = -k.nx;
          // friction
          let vpx = this.vx - this.w * k.ry, vpy = this.vy + this.w * k.rx;
          let dl = -k.mT * (vpx * tx + vpy * ty);
          const maxF = k.mu * k.lN;
          const lt = Math.max(-maxF, Math.min(maxF, k.lT + dl));
          dl = lt - k.lT; k.lT = lt;
          this.vx += INV_M * dl * tx; this.vy += INV_M * dl * ty;
          this.w += INV_I * (k.rx * dl * ty - k.ry * dl * tx);
          // normal
          vpx = this.vx - this.w * k.ry; vpy = this.vy + this.w * k.rx;
          let dn = -k.mN * (vpx * k.nx + vpy * k.ny - k.bias);
          const ln = Math.max(0, k.lN + dn);
          dn = ln - k.lN; k.lN = ln;
          this.vx += INV_M * dn * k.nx; this.vy += INV_M * dn * k.ny;
          this.w += INV_I * (k.rx * dn * k.ny - k.ry * dn * k.nx);
        }
      }

      // --- integrate positions
      this.cx += this.vx * DT; this.cy += this.vy * DT;
      this.a += this.w * DT;

      // --- position correction
      const pc = this.contacts();
      for (let it = 0; it < POS_IT; it++) {
        let minSep = 0;
        for (const k of pc) {
          const e = this.reeval(k);
          minSep = Math.min(minSep, e.sep);
          const C = Math.max(-MAX_CORR, Math.min(0, BAUM * (e.sep + SLOP)));
          if (C === 0) continue;
          const rx = e.px - this.cx, ry = e.py - this.cy;
          const rn = rx * k.ny - ry * k.nx;
          const imp = -C / (INV_M + INV_I * rn * rn);
          this.cx += INV_M * imp * k.nx; this.cy += INV_M * imp * k.ny;
          this.a += INV_I * imp * rn;
        }
        if (minSep >= -3 * SLOP) break;
      }

      if (moving) this.w = wKeep;

      // --- head trigger
      const h = this.toWorld(HEAD[0], HEAD[1]);
      let headHit = false;
      for (const r of this.solids) {
        if (pointVsRect(h[0], h[1], r).d < HEAD_R) { headHit = true; break; }
      }
      return { tipBegin, grounded: this.grounded, headHit };
    }

    // PogoController.DoBounce: every body gets stickDir × strength
    launch(strength) {
      const d = this.stickDir();
      this.vx = d[0] * strength; this.vy = d[1] * strength;
    }
  }

  const api = { Body, DT, GRAV, COM, HEAD, HEAD_R, SHAPES };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.PogoPhysics = api;
})(typeof window !== "undefined" ? window : this);
