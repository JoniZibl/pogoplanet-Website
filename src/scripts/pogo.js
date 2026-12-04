/* ==========================================================================
   POGO PLANET – the pogo player, built 1:1 from the game's PlayerBodyRig:
   same joint positions, bone lengths, stroke widths and the same landing
   (fast crouch, rise, stretch, settle) plus the pelvis / feet / hand springs.
   Hats use the per-hat position and size from the player prefab.
   Units: "rig units" (1 game unit = 385), origin = stick tip, y up.
   ========================================================================== */
(function () {
  "use strict";

  const BASE = (document.currentScript && document.currentScript.src.replace(/scripts\/pogo\.js.*$/, "")) || "src/";
  const ASSET = BASE + "assets/game/";
  const INK = "#102131";

  const cache = new Map();
  function img(src) {
    if (cache.has(src)) return cache.get(src);
    const i = new Image();
    i.decoding = "async";
    i.src = src;
    cache.set(src, i);
    return i;
  }
  const hatSrc = (i) => ASSET + "hats/" + String(i).padStart(3, "0") + ".webp";
  const stickSrc = (s) => ASSET + "sticks/" + s + ".webp";

  // Stick sprite: 205x508 px; handle at y=62, pegs at y=395, tip at y=490.
  const STICK_H = 260, STICK_W = 205 / 508 * 260, STICK_BOTTOM = -(508 - 490) / 508 * 260;
  const HANDLE_Y = (490 - 62) / 508 * 260;   // ~219

  // ---- measured from PlayerBodyRig (rest pose), converted to rig units
  const VU = 93.2;                 // one body-visual unit in rig units (visualScale 0.2421 * 385)
  const REST = {
    hip: [-72.1, 185.5],
    neck: [-42.6, 266.9],
    head: [-10.2, 315.3],
    handN: [-9.2, 218.6], handF: [36.8, 219.3],
    footN: [-43.9, 17.6], footF: [14.2, 39.3],
  };
  const TORSO0 = 111.2;                       // prefab torso (vertical) before stretching
  const SHOULDER0 = { n: [2.2, 77.1], f: [-4.2, 77.9] };   // shoulder rel. to hip, prefab frame
  const LEG_N = [92.7, 77.5], LEG_F = [91.3, 78.5];
  const ARM_N = [90.1, 65.0], ARM_F = [91.7, 69.0];
  const HEAD_R = 40.8;
  const W_LIMB = 35, W_TORSO = 47;            // LineRenderer widths (torso x1.35)

  // ---- PlayerBodySettings
  const S = {
    landDepth: 0.96, landDown: 0.05, landUp: 0.95, landOvershoot: 1, landFull: 14,
    headFollowLanding: 0.847, headFollowBody: 0.6, headNod: 30, headMaxDown: 4.57, headMaxUp: 2.04,
    pelvisStiff: 9.5, pelvisDamp: 5.64, pelvisImpulse: 0.12, pelvisMax: 0.7, pelvisMaxUp: 0.12,
    footStiff: 33.3, footDamp: 9, footImpulse: 0.35, footMax: 0.18,
    handStiff: 1.16, handDamp: 16, handImpulse: 0.12, handMax: 0.12,
  };

  // ---- main-menu hop (UIPlayerPreviewRig): parabola, 80 UI units high, 2/3 s per hop
  const HOP_T = 2 / 3;
  const HOP_H = 191;               // rig units (2.34 head diameters)
  const HOP_DV = 5.94;             // velocity flip at the bottom, game units/s -> landing strength ~0.42

  // ---- hats: [x, y, w, h, rotDeg?] in head radii, centre of the image relative to the head centre
  const HATFIT = [[-0.028,1.121,2.712,2.712],[0.05,1.126,3.36,3.36],[-0.065,1.097,3.263,3.263],[-0.058,1.508,2.482,2.482],[0.292,0.594,2.805,2.805],[0.213,0.665,2.676,2.676],[0.034,1.393,2.742,2.734],[-0.137,0.279,3.082,3.123],[-0.008,0.607,2.803,2.7,1.9],[0.054,0.948,2.926,2.926],[0.176,0.694,2.78,2.78],[0.015,1.347,3.086,3.086],[-0.028,1.353,2.425,2.425],[-0.006,0.85,2.987,2.987,1.9],[-0.074,-0.012,3.23,3.23],[-0.032,0.449,3.416,3.416,-4.5],[-0.228,1.162,3.319,3.319],[-0.061,0.939,2.632,2.632,4.7],[-0.074,1.102,3.821,3.821,2.5],[-0.187,1.344,3.44,3.44,4.7],[-0.087,0.848,2.858,2.858,4.7],[-0.087,1.377,3.458,3.458,4.7],[0.009,0.969,3.492,3.492,2.9],[-0.167,0.366,2.555,2.555,1.2],[-0.024,1.583,3.305,3.305,1.2],[-0.095,0.826,3.971,3.971,1.3],[0.07,0.705,2.951,2.951,2.1],[-0.035,0.21,3.173,3.173,-4.6],[-0.128,0.663,3.412,3.412,7.3],[0.054,0.841,3.552,3.552,1.1],[0.054,-0.068,3.349,3.349,-3.2],[0.319,-0.135,1.98,1.98,-3.4],[-0.408,1.178,4.367,4.367,0.2],[-0.219,0.776,2.848,2.848,4.9],[-0.106,-0.018,3.027,3.027,-4.8],[0.087,0.001,2.971,2.971,-5.9],[-0.045,0.24,2.614,2.614,-0.9],[-0.236,-0.124,2.884,2.884,-3.4],[-0.072,-0.196,2.668,2.668,-4.8],[-0.102,-0.031,2.823,2.823,-2.1],[0.343,0.451,3.139,3.059,-3.6],[-0.147,0.379,3.29,4.167,-1.8],[-0.019,0.449,4.532,4.532,-1.8],[-0.035,0.351,3.203,3.956,-1.8],[-0.124,0.132,2.926,3.247,-10.6],[0.013,1.091,2.545,2.545,-4.0],[0.124,0.913,2.696,2.696,-10.6],[0.317,1.535,2.598,2.598,-8.2],[0.13,1.232,1.968,1.968,-3.2],[0.113,0.047,2.773,2.773,-8.3],[0.274,0.156,2.87,2.87,-10.6],[0.093,0.394,3.291,3.291,-10.6],[0.167,1.46,3.443,3.443,-6.6],[0.1,1.323,2.288,2.288,-4.9],[-0.056,-0.055,3.21,3.21,-5.5],[0.041,1.488,2.355,2.355,-0.9],[0.18,0.566,2.67,2.67,-10.4],[0.035,-0.005,2.976,2.976,-6.9],[-0.058,0.253,3.51,3.51,-12.7],[0.171,1.395,3.121,3.296,-6.3],[0.256,0.663,2.811,3.137,0.3],[-0.015,1.254,2.929,3.269,0.3],[-0.093,1.104,3.331,3.398,-5.1],[0.039,0.025,3.274,3.388,-5.1],[-0.002,0.26,3.048,3.153,-5.1],[-0.013,0.255,3.232,3.344,-5.1],[-0.267,0.399,3.097,3.204,1.3],[0.07,1.078,2.731,2.826,1.3],[-0.063,0.713,3.695,3.824,-1.4],[-0.002,0.689,3.695,3.824,-1.4],[0.245,1.065,2.912,3.013,2.0],[0.033,1.093,2.465,2.551,-2.9],[0.1,0.351,3.615,3.74,-2.9],[0.089,0.351,3.427,3.546,-7.0],[0.141,0.362,3.427,3.546,-7.0],[0.298,0.123,3.477,3.598,-9.3],[0.154,0.219,3.427,3.546,-5.0],[0.115,0.303,3.618,3.743,-7.0],[0.51,0.125,4.107,4.25,-3.7],[0.464,0.082,3.896,4.031,-3.9],[0.141,0.242,3.427,3.546,-8.2],[0.017,0.362,3.427,3.546,-7.0],[0.141,0.362,3.427,3.546,-8.5],[0.065,0.252,3.211,3.323,1.5],[-0.158,0.179,3.427,3.546,-7.0],[0.098,0.318,3.343,3.459,-7.0],[0.141,0.071,3.427,3.546,-7.0],[0.141,0.149,3.763,3.893,-7.0],[-0.076,-0.172,3.13,3.239,-7.0],[0.141,0.362,3.687,3.815,-7.0],[0.232,0.236,3.862,3.996,-7.0],[0.141,0.362,3.427,3.546,-7.0],[-0.147,0.149,3.427,3.546,-7.0],[0.065,-0.038,3.427,3.546,-7.0],[-0.145,0.212,3.427,3.546,-7.0],[0.017,-0.153,3.322,3.438,-7.0],[0.057,0.179,3.427,3.546,-7.0],[0.07,-0.6,3.547,3.67,-9.0],[-0.022,0.119,3.427,3.546,-7.0],[0.169,0.546,3.663,3.791,-7.3],[0.141,-0.398,3.62,3.745,-7.0],[-0.058,0.299,3.612,3.738,-6.2],[0.291,-0.042,3.427,3.546,-7.0],[0.057,0.169,3.427,3.546,-7.0],[0.096,0.064,3.427,3.546,-7.0],[0.163,0.03,3.427,3.546,-7.0],[0.46,0.03,4.383,4.535,-7.0],[0.708,1.722,3.788,3.919,-7.0],[0.161,0.101,3.427,3.546,-7.0],[-0.093,-0.046,3.427,3.546,-9.6],[-0.032,0.388,3.593,3.718,-7.0],[-0.017,0.325,3.619,3.744],[0.234,0.279,3.308,3.422],[0.078,0.147,3.794,3.926,-7.2],[0.017,-0.003,3.228,3.341,-4.5],[-0.158,0.268,3.428,3.547,-4.5],[-0.072,1.271,2.667,2.759,1.3],[0.117,0.158,3.365,3.482,-5.6],[0.009,0.375,3.049,3.155,-10.9],[0.078,0.13,3.267,3.381,-6.2],[0.05,0.707,2.519,2.606,-6.2],[-0.191,0.071,3.441,3.56,-6.2],[-0.13,0.234,3.441,3.56,-6.2],[-0.104,0.14,3.441,3.56,-6.2],[-0.104,0.14,3.754,3.884,-6.2],[-0.23,1.189,3.91,4.046,-0.2],[-0.058,0.31,3.357,3.474,-0.2],[-0.174,-0.205,3.827,3.959,-0.2],[-0.022,0.349,3.235,3.347,-0.2],[-0.356,0.327,3.057,3.163,-0.2],[-0.067,0.622,3.215,3.326,-0.2],[-0.091,0.478,3.54,3.663,-0.2],[-0.028,-0.001,3.671,3.799,3.1],[-0.143,0.012,3.455,3.575,3.1],[-0.119,0.509,3.144,3.253,3.1],[0.106,0.422,2.554,2.642,5.9],[-0.087,0.674,2.833,2.931,9.8],[-0.043,0.171,2.589,2.679,-0.4],[-0.18,0.357,2.553,2.641,-0.4],[-0.045,1.197,3.174,3.285,1.6],[-0.009,1.164,2.706,2.8,1.6],[0.065,1.123,3.304,3.418,4.6],[-0.087,1.241,3.304,3.418,4.6],[-0.193,1.067,3.076,3.183,16.7],[-0.315,1.23,3.093,3.201,16.7],[-0.076,1.638,4.055,4.196,7.6],[0.332,0.746,3.771,3.902,-3.4],[0.0,0.935,3.294,3.408,1.7],[-0.167,1.23,3.217,3.328,4.0],[-0.139,1.156,3.2,3.312,8.5],[-0.043,0.073,3.519,3.641,-7.4],[0.091,0.123,3.692,3.82,-16.8],[0.028,-0.042,3.692,3.82,-13.4],[0.02,0.03,3.692,3.82,-5.4],[0.167,0.765,4.408,4.561,-12.0],[0.206,0.138,3.474,3.595,-5.4],[0.07,0.175,3.474,3.595,-7.4],[-0.182,1.251,4.007,4.146,10.8],[-0.023,0.618,3.467,3.587,-0.5],[0.137,0.613,3.612,3.738,-3.8],[-0.258,1.364,3.661,3.788,3.8],[-0.189,1.972,3.923,4.059,0.4],[-0.113,1.191,3.361,3.478,2.6],[-0.067,1.207,3.442,3.561,2.6],[-0.024,1.147,3.165,3.275,2.6],[-0.323,0.093,3.789,3.92,-4.6],[0.009,1.132,3.043,3.149,2.6],[-0.026,0.978,3.538,3.661,2.6],[-0.046,1.078,3.466,3.586,2.6],[-0.13,0.945,3.466,3.586,2.6],[-0.022,1.41,3.466,3.586,2.6],[-0.119,1.377,3.316,3.431,2.6],[-0.072,1.495,3.331,3.446,2.6],[-0.124,1.482,3.171,3.281,2.6],[-0.16,1.358,3.261,3.374,4.9],[-0.202,1.451,3.052,3.158,8.8],[-0.067,1.336,3.308,3.422,10.9],[-0.134,1.476,3.541,3.664,6.0],[-0.121,1.275,2.845,2.943,6.0],[0.167,0.577,3.625,3.751,-2.7],[-0.213,0.583,3.857,3.991,3.9],[-0.089,1.141,5.346,5.532,2.4],[-0.18,1.382,3.258,3.371,6.6],[-0.111,1.034,3.027,3.132,7.6],[-0.189,1.37,3.069,3.175,7.6],[0.039,0.069,3.069,3.175,-6.0],[0.039,0.069,3.069,3.175,-6.0],[0.05,-0.085,3.069,3.175,-6.0],[0.05,-0.085,3.069,3.175,-6.0],[0.05,-0.085,3.069,3.175,-6.0]];

  function solveMid(a, b, l1, l2, bend) {
    let dx = b[0] - a[0], dy = b[1] - a[1];
    const len = Math.hypot(dx, dy);
    const d = Math.min(Math.max(len, Math.abs(l1 - l2) + 0.01), l1 + l2 - 0.01);
    if (len > 1e-6) { dx /= len; dy /= len; } else { dx = 0; dy = -1; }
    const x = (l1 * l1 - l2 * l2 + d * d) / (2 * d);
    const h = Math.sqrt(Math.max(0, l1 * l1 - x * x));
    return [a[0] + dx * x - dy * h * bend, a[1] + dy * x + dx * h * bend];
  }

  function landCurve(t) {
    if (t < 0) return 0;
    if (t < S.landDown) { const s = t / S.landDown; return 1 - (1 - s) * (1 - s); }
    const u = Math.min(1, (t - S.landDown) / S.landUp);
    const v = Math.cos(u * Math.PI * 1.5);
    return v < 0 ? v * S.landOvershoot : v;
  }

  const spring = () => ({ o: [0, 0], v: [0, 0] });
  function stepSpring(s, ix, iy, tx, ty, stiff, damp, max, dt) {
    s.v[0] -= ix; s.v[1] -= iy;
    s.v[0] += (stiff * (tx - s.o[0]) - damp * s.v[0]) * dt;
    s.v[1] += (stiff * (ty - s.o[1]) - damp * s.v[1]) * dt;
    s.o[0] += s.v[0] * dt; s.o[1] += s.v[1] * dt;
    const m = Math.hypot(s.o[0], s.o[1]);
    if (m > max) {
      const nx = s.o[0] / m, ny = s.o[1] / m;
      s.o[0] = nx * max; s.o[1] = ny * max;
      const out = s.v[0] * nx + s.v[1] * ny;
      if (out > 0) { s.v[0] -= nx * out; s.v[1] -= ny * out; }
    }
  }
  function abovePeg(s) { if (s.o[1] < 0) { s.o[1] = 0; if (s.v[1] < 0) s.v[1] = 0; } }

  class Pogo {
    constructor(opts) {
      opts = opts || {};
      this.crouch = 0;    // optional manual squash 0..1 on top of the landing
      this.lean = 0;      // extra torso lean (rig units)
      this.tuck = 0;      // 0..1 pulls the knees in while spinning
      this.nod = 0;       // extra head nod (radians)
      this.landT = -1; this.landStrength = 0; this.landOffset = 0;
      this.pelvis = spring(); this.footN = spring(); this.footF = spring();
      this.handN = spring(); this.handF = spring();
      this.kick = 0;      // landing impulse still to be applied (spread like the game's smoothing)
      this._lastU = null; this._clock = 0;
      this.setHat(opts.hat == null ? 0 : opts.hat);
      this.setStick(opts.stick || "c1");
    }
    setHat(i) { this.hat = i; this._hat = i < 0 ? null : img(hatSrc(i)); }
    setStick(s) { this.stick = s; this._stick = img(stickSrc(s)); }
    static preloadHat(i) { img(hatSrc(i)); }

    /** Touch down. dv = velocity flip in game units/s (the menu hop is ~5.9, a big drop 14+). */
    land(dv) {
      dv = dv == null ? HOP_DV : dv;
      const s = Math.min(1, dv / S.landFull);
      const prog = Math.min(1, Math.max(0, this.landT / (S.landDown + S.landUp)));
      this.landStrength = this.landT >= 0 ? Math.max(this.landStrength * (1 - prog), s) : s;
      this.landT = 0;
      this.kick += dv;
    }

    /** Drive a looping hop by its phase u (0..1, 0 = on the ground). Lands whenever u wraps. */
    hop(u, dv) {
      if (this._lastU != null && u < this._lastU - 0.5) this.land(dv);
      this._lastU = u;
    }

    update(dt) {
      if (!(dt > 0)) return;
      dt = Math.min(dt, 0.05);
      const steps = Math.max(1, Math.ceil(dt / (1 / 60)));
      const h = dt / steps;
      for (let i = 0; i < steps; i++) this._step(h);
    }

    _step(dt) {
      // impulse spread over a few frames (the game smooths velocity with tau 0.025 s)
      const take = this.kick * (1 - Math.exp(-dt / 0.025));
      this.kick -= take;
      if (Math.abs(this.kick) < 1e-3) this.kick = 0;
      const dv = take;   // straight up along the stick

      if (this.landT >= 0) {
        this.landT += dt;
        this.landOffset = -S.landDepth * this.landStrength * landCurve(this.landT);
        if (this.landT > S.landDown + S.landUp) { this.landT = -1; this.landOffset = 0; }
      }

      stepSpring(this.pelvis, 0, dv * S.pelvisImpulse, 0, -this.tuck * 0.5, S.pelvisStiff, S.pelvisDamp, S.pelvisMax, dt);
      const p = this.pelvis;
      if (p.o[1] > S.pelvisMaxUp) { p.o[1] = S.pelvisMaxUp; if (p.v[1] > 0) p.v[1] = 0; }

      const fk = -Math.abs(dv) * S.footImpulse;
      stepSpring(this.footN, 0, fk, 0, 0, S.footStiff, S.footDamp, S.footMax, dt);
      stepSpring(this.footF, 0, fk * 1.25, 0, 0, S.footStiff * 0.8, S.footDamp * 0.9, S.footMax, dt);
      abovePeg(this.footN); abovePeg(this.footF);

      stepSpring(this.handN, 0, dv * S.handImpulse, 0, 0, S.handStiff, S.handDamp, S.handMax, dt);
      stepSpring(this.handF, 0, dv * S.handImpulse * 1.2, 0, 0, S.handStiff * 0.85, S.handDamp, S.handMax, dt);
    }

    pose() {
      const manual = -S.landDepth * this.crouch;
      let offY = this.pelvis.o[1] + this.landOffset + manual;
      if (offY > S.pelvisMaxUp) offY = S.pelvisMaxUp;
      const hip = [REST.hip[0] + this.pelvis.o[0] * VU, REST.hip[1] + offY * VU];

      let dip = (this.landOffset + manual) * S.headFollowLanding + this.pelvis.o[1] * S.headFollowBody;
      dip = Math.min(S.headMaxUp, Math.max(-S.headMaxDown, dip));
      let nod = this.nod;
      if (this.landT >= 0) nod += S.headNod * this.landStrength * Math.max(0, landCurve(this.landT)) * Math.PI / 180;
      nod += this.crouch * 0.3;

      const neck = [REST.neck[0] + this.lean, REST.neck[1] + dip * VU];
      const head = [REST.head[0] + this.lean, REST.head[1] + dip * VU];

      // torso spans hip -> neck; shoulders ride on it (lean + stretch like PlaceShoulder)
      const dx = neck[0] - hip[0], dy = neck[1] - hip[1];
      const lean = Math.atan2(-dx, dy), stretch = Math.hypot(dx, dy) / TORSO0;
      const c = Math.cos(lean), s = Math.sin(lean);
      const sh = (r) => { const y = r[1] * stretch; return [hip[0] + r[0] * c - y * s, hip[1] + r[0] * s + y * c]; };
      const shN = sh(SHOULDER0.n), shF = sh(SHOULDER0.f);

      const hn = [REST.handN[0] + this.handN.o[0] * VU, REST.handN[1] + this.handN.o[1] * VU];
      const hf = [REST.handF[0] + this.handF.o[0] * VU, REST.handF[1] + this.handF.o[1] * VU];
      const fn = [REST.footN[0] + this.footN.o[0] * VU, REST.footN[1] + this.footN.o[1] * VU];
      const ff = [REST.footF[0] + this.footF.o[0] * VU, REST.footF[1] + this.footF.o[1] * VU];
      return {
        hip, neck, head, nod, shN, shF, hn, hf, fn, ff,
        kn: solveMid(hip, fn, LEG_N[0], LEG_N[1], 1),
        kf: solveMid(hip, ff, LEG_F[0], LEG_F[1], 1),
        en: solveMid(shN, hn, ARM_N[0], ARM_N[1], -1),
        ef: solveMid(shF, hf, ARM_F[0], ARM_F[1], -1),
      };
    }

    /**
     * Draw with the stick tip at (x, y) in canvas pixels.
     * angle: radians, clockwise positive (canvas convention).
     * scale: canvas px per rig unit. Springs advance with real time between draws.
     */
    draw(ctx, x, y, angle, scale, flip) {
      const now = performance.now();
      if (this._clock) this.update((now - this._clock) / 1000);
      this._clock = now;

      const p = this.pose();
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(angle || 0);
      ctx.scale(scale * (flip ? -1 : 1), -scale);   // y up from here
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.strokeStyle = INK;
      ctx.fillStyle = INK;

      const line = (w, pts) => {
        ctx.lineWidth = w;
        ctx.beginPath();
        ctx.moveTo(pts[0][0], pts[0][1]);
        for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
        ctx.stroke();
      };

      // same draw order as the game's sorting: far limbs, torso, head, stick + hat, near limbs
      line(W_LIMB, [p.hip, p.kf, p.ff]);
      line(W_LIMB, [p.shF, p.ef, p.hf]);
      line(W_TORSO, [p.hip, p.neck]);
      if (!this.headless) {
        ctx.beginPath();
        ctx.arc(p.head[0], p.head[1], HEAD_R, 0, Math.PI * 2);
        ctx.fill();
      }

      const st = this._stick;
      if (st && st.complete && st.naturalWidth) {
        ctx.save();
        ctx.scale(1, -1);
        ctx.drawImage(st, -STICK_W / 2, -(STICK_BOTTOM + STICK_H), STICK_W, STICK_H);
        ctx.restore();
      } else {
        ctx.strokeStyle = "#c2552d"; line(10, [[0, 4], [0, HANDLE_Y]]); ctx.strokeStyle = INK;
      }

      if (!this.headless) {
        ctx.save();
        ctx.translate(p.head[0], p.head[1]);
        ctx.rotate(-p.nod);
        this._drawHat(ctx);
        ctx.restore();
      }

      line(W_LIMB, [p.hip, p.kn, p.fn]);
      line(W_LIMB, [p.shN, p.en, p.hn]);
      ctx.restore();
    }

    _drawHat(ctx) {
      const h = this._hat;
      if (!h || !h.complete || !h.naturalWidth) return;
      const f = HATFIT[this.hat] || [0, 1, 3, 3];
      const R = HEAD_R;
      ctx.save();
      ctx.translate(f[0] * R, f[1] * R);
      if (f[4]) ctx.rotate(f[4] * Math.PI / 180);
      ctx.scale(1, -1);
      const w = f[2] * R, hh = f[3] * R;
      ctx.drawImage(h, -w / 2, -hh / 2, w, hh);
      ctx.restore();
    }

    /** Just the head + hat, centred at (x, y) – for a head that has come off. */
    drawHead(ctx, x, y, angle, scale) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(angle || 0);
      ctx.scale(scale, -scale);
      ctx.fillStyle = INK;
      ctx.beginPath();
      ctx.arc(0, 0, HEAD_R, 0, Math.PI * 2);
      ctx.fill();
      this._drawHat(ctx);
      ctx.restore();
    }
  }

  Pogo.ASSET = ASSET;
  Pogo.HEIGHT = 420;          // rough full height in rig units (tip to hat top)
  Pogo.HANDLE_Y = HANDLE_Y;
  Pogo.HEAD = REST.head;
  Pogo.HEAD_R = HEAD_R;
  Pogo.HOP_T = HOP_T;
  Pogo.HOP_H = HOP_H;
  Pogo.HOP_DV = HOP_DV;
  Pogo.hop01 = (u) => 4 * u * (1 - u);
  Pogo.img = img;
  Pogo.hatSrc = hatSrc;
  window.Pogo = Pogo;
})();
