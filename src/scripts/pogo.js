/* ==========================================================================
   POGO PLANET – the pogo player, drawn the way the game draws him:
   thick ink limbs (LimbStrokes), round head, a hat on top and the stick
   in front. Knees and elbows are solved with two-bone IK, so landing
   squashes him into a crouch exactly like PlayerBodyRig does in-game.
   Units: "rig units", stick sprite = 260 tall, origin = stick tip, y up.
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
  const PEG_Y = (490 - 395) / 508 * 260;     // ~49

  // Proportions measured from the game (PlayerBodyVisual bones + main-menu render):
  // short torso, big round head, long arms with the elbow hanging low.
  const REST = {
    hip: [-90, 186],
    neck: [-56, 296],
    head: [-42, 340],
    shoulder: [-56, 284],
    footBack: [-22, PEG_Y + 4],
    footFront: [6, PEG_Y + 4],
    handBack: [-6, HANDLE_Y + 2],
    handFront: [12, HANDLE_Y],
  };
  const HEAD_R = 39;
  const THIGH = 84, SHIN = 74, UPPER = 58, FORE = 44;
  const W_TORSO = 52, W_LIMB = 40;

  function ik(a, b, l1, l2, bendSign) {
    // two-bone IK: joint between a and b, bending to bendSign side
    const dx = b[0] - a[0], dy = b[1] - a[1];
    let d = Math.hypot(dx, dy);
    const maxD = l1 + l2 - 0.01;
    if (d > maxD) d = maxD;
    const cos = (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d);
    const ang = Math.acos(Math.max(-1, Math.min(1, cos)));
    const base = Math.atan2(dy, dx);
    const t = base + ang * bendSign;
    return [a[0] + Math.cos(t) * l1, a[1] + Math.sin(t) * l1];
  }

  class Pogo {
    constructor(opts) {
      opts = opts || {};
      this.hat = opts.hat == null ? 0 : opts.hat;
      this.stick = opts.stick || "c1";
      this.crouch = 0;    // 0..1 landing squash
      this.nod = 0;       // head nod in radians
      this.lean = 0;      // extra torso lean
      this.tuck = 0;      // 0..1 pulls knees in while spinning
      this.setHat(this.hat);
      this.setStick(this.stick);
    }
    setHat(i) { this.hat = i; this._hat = i < 0 ? null : img(hatSrc(i)); }
    setStick(s) { this.stick = s; this._stick = img(stickSrc(s)); }
    static preloadHat(i) { img(hatSrc(i)); }

    pose() {
      const c = this.crouch, tk = this.tuck;
      const drop = c * 34 + tk * 10;
      const hip = [REST.hip[0] + c * 10 + tk * 14, REST.hip[1] - drop];
      const sh = [REST.shoulder[0] + c * 16 + this.lean, REST.shoulder[1] - drop * 0.86];
      const neck = [REST.neck[0] + c * 16 + this.lean, REST.neck[1] - drop * 0.86];
      const head = [REST.head[0] + c * 18 + this.lean, REST.head[1] - drop * 0.9];
      const fb = REST.footBack, ff = REST.footFront;
      const hb = REST.handBack, hf = REST.handFront;
      return {
        hip, sh, neck, head, fb, ff, hb, hf,
        kb: ik(hip, fb, THIGH, SHIN, 1),
        kf: ik(hip, ff, THIGH, SHIN, 1),
        eb: ik(sh, hb, UPPER, FORE, 1),
        ef: ik(sh, hf, UPPER, FORE, 1),
      };
    }

    /**
     * Draw with the stick tip at (x, y) in canvas pixels.
     * angle: radians, clockwise positive (canvas convention).
     * scale: canvas px per rig unit.
     */
    draw(ctx, x, y, angle, scale, flip) {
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

      // back limbs (slightly lighter so the silhouette reads like the game)
      ctx.strokeStyle = "#0c1a27";
      line(W_LIMB, [p.hip, p.kb, p.fb]);
      line(W_LIMB, [p.sh, p.eb, p.hb]);
      ctx.strokeStyle = INK;

      // torso
      line(W_TORSO, [p.hip, [(p.hip[0] + p.neck[0]) / 2 - 6, (p.hip[1] + p.neck[1]) / 2], p.neck]);

      // head (skipped while it flies off on its own after a head-first landing)
      if (!this.headless) {
      ctx.save();
      ctx.translate(p.head[0], p.head[1]);
      ctx.rotate(-this.nod);
      ctx.beginPath();
      ctx.arc(0, 0, HEAD_R, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      }

      // front leg behind the stick, front arm over it
      line(W_LIMB, [p.hip, p.kf, p.ff]);
      // stick
      const st = this._stick;
      if (st && st.complete && st.naturalWidth) {
        ctx.save();
        ctx.scale(1, -1);
        ctx.drawImage(st, -STICK_W / 2, -(STICK_BOTTOM + STICK_H), STICK_W, STICK_H);
        ctx.restore();
      } else {
        ctx.strokeStyle = "#c2552d"; line(10, [[0, 4], [0, HANDLE_Y]]); ctx.strokeStyle = INK;
      }

      line(W_LIMB, [p.sh, p.ef, p.hf]);

      // hat
      if (!this.headless) {
        ctx.save();
        ctx.translate(p.head[0], p.head[1]);
        ctx.rotate(-this.nod);
        this._drawHat(ctx);
        ctx.restore();
      }
      ctx.restore();
    }

    _drawHat(ctx) {
      const h = this._hat;
      if (!h || !h.complete || !h.naturalWidth) return;
      ctx.save();
      ctx.scale(1, -1);
      const s = HEAD_R * 4.3;
      ctx.drawImage(h, -s / 2, -s * 0.5 - HEAD_R * 1.18, s, s);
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
  Pogo.img = img;
  Pogo.hatSrc = hatSrc;
  window.Pogo = Pogo;
})();
