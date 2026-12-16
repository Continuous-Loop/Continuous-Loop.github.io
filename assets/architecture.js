// Two requests on two A100s. Adapted from the RelayLoop Architecture figure.
// https://github.com/RelayLoop/RelayLoop.github.io/tree/fb8dac5eecdcd8d171881f7d371559d7e86f5cd4
// Keep the timeline, stage timings and animated zoom local to this figure.
(() => {
  "use strict";
  const panel = document.querySelector("#architecture .schedule-panel");
  if (!panel) return;
  const dark = matchMedia("(prefers-color-scheme: dark)");

  const calm = matchMedia("(prefers-reduced-motion: reduce)");

  /** Springs a list of numbers together. `response` is roughly the settling feel in seconds, with no overshoot. */
  function spring(values, onUpdate, { response = 0.35, rest = 0.1 } = {}) {
    const w = 2 * Math.PI / response;
    let x = [...values], v = x.map(() => 0), to = [...values], raf = 0, last = 0;
    const halt = () => { cancelAnimationFrame(raf); raf = 0; };
    const settle = () => { halt(); x = [...to]; v = x.map(() => 0); onUpdate(x, true); };
    function step(now) {
      const dt = Math.min(0.064, Math.max(0, (now - last) / 1000)), k = Math.exp(-w * dt);
      last = now;
      let moving = false;
      x = x.map((xi, i) => {
        const d = xi - to[i], c = v[i] + w * d;
        const next = (d + c * dt) * k;
        v[i] = (v[i] - w * c * dt) * k;
        if (Math.abs(next) > rest || Math.abs(v[i]) > rest * w) moving = true;
        return to[i] + next;
      });
      if (!moving) return settle();
      onUpdate(x, false);
      raf = requestAnimationFrame(step);
    }
    return {
      get value() { return x; },
      get active() { return raf !== 0; },
      stop: halt,
      jump(next) { to = [...next]; settle(); },
      /** Moves to `next`, optionally taking over a gesture's speed (units per second). */
      to(next, velocity) {
        to = [...next];
        if (velocity) v = [...velocity];
        if (calm.matches) return settle();
        if (!raf) { last = performance.now(); raf = requestAnimationFrame(step); }
      },
    };
  }

  // Past the ends the thumb follows less and less instead of stopping dead.
  const band = (over, size) => (over * size * 0.55) / (size + 0.55 * Math.abs(over));

  /** Sliding thumb for .segmented: tap a segment, or drag the thumb across. Returns sync(). */
  function segmented(seg) {
    if (!seg) return () => {};
    const thumb = document.createElement("span");
    thumb.className = "seg-thumb";
    thumb.setAttribute("aria-hidden", "true");
    seg.prepend(thumb);
    seg.classList.add("has-thumb");
    const items = () => [...seg.querySelectorAll("button")];
    const current = () => seg.querySelector("button.on");
    const PAD = 3;
    let placed = false, drag = null;

    const s = spring([0, 0, 1], ([x, width, scale]) => {
      thumb.style.width = `${width}px`;
      thumb.style.transform = `translateX(${x}px) scale(${scale})`;
    }, { response: 0.3, rest: 0.002 });
    const spot = (b, scale = 1) => [b.offsetLeft - PAD, b.offsetWidth, scale];
    const place = () => {
      const on = current();
      if (!on || !on.offsetWidth || drag) return;
      placed = true;
      s.jump(spot(on));
    };
    const sync = () => {
      const on = current();
      if (!on || !on.offsetWidth || drag) return;
      if (placed) s.to(spot(on)); else place();
    };

    seg.addEventListener("pointerdown", (e) => {
      const on = current();
      if (!e.isPrimary || e.button !== 0 || !on || e.target.closest("button") !== on) return;
      drag = { id: e.pointerId, x0: e.clientX, grab: e.clientX - s.value[0], moved: false, over: on, trail: [] };
      s.to(spot(on, 0.95));
    });
    seg.addEventListener("pointermove", (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      if (!drag.moved) {
        if (Math.abs(e.clientX - drag.x0) < 5) return;
        drag.moved = true;
        seg.setPointerCapture(e.pointerId);
      }
      const all = items(), last = all[all.length - 1], width = s.value[1];
      const max = last.offsetLeft + last.offsetWidth - PAD - width;
      let x = e.clientX - drag.grab;
      if (x < 0) x = band(x, width); else if (x > max) x = max + band(x - max, width);
      drag.trail = [...drag.trail.filter((p) => e.timeStamp - p.t < 80), { t: e.timeStamp, x }];
      s.jump([x, width, 0.95]);
      drag.over = nearest(x + width / 2);
      all.forEach((b) => b.classList.toggle("aim", b === drag.over));
    });
    function nearest(center) {
      const gap = (b) => Math.abs(b.offsetLeft - PAD + b.offsetWidth / 2 - center);
      return items().reduce((a, b) => (gap(b) < gap(a) ? b : a));
    }
    function release(e, cancelled) {
      if (!drag || e.pointerId !== drag.id) return;
      const { moved, trail, over } = drag, on = current();
      drag = null;
      items().forEach((b) => b.classList.remove("aim"));
      if (!moved || cancelled) return sync();
      // Settle on the highlighted segment, carrying the finger's speed into the spring.
      const a = trail[0], z = trail[trail.length - 1], pick = over;
      const speed = z.t > a.t ? Math.max(-1500, Math.min(1500, (z.x - a.x) / (z.t - a.t) * 1000)) : 0;
      s.to(spot(pick), [speed, 0, 0]);
      if (pick !== on) pick.click();
    }
    seg.addEventListener("pointerup", (e) => release(e, false));
    seg.addEventListener("pointercancel", (e) => release(e, true));

    requestAnimationFrame(place);
    new ResizeObserver(place).observe(seg);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(place);
    return sync;
  }

  const SEG = {
    draft: 2.05,     // DFlash2 drafter, one 8-token block
    prelude: 2.10,   // pre-loop layers (layers 0-5)
    p1: 3.80,        // loop iteration 1 (layers 6-17)
    p2: 4.75,        // loop iteration 2 (with message gate)
    p3: 4.75,        // loop iteration 3
    coda: 2.55,      // post-loop layers (layers 18-23) + LM head (also the cost of an early exit)
    write: 0.20,     // drafter context write
    ship: 0.50,      // send the next block's loop-1 hidden states (~23 KB) from GPU B to GPU A
  };

  const SEG_B2 = {
    draft: 2.25,
    prelude: 2.55,
    p1: 4.65,
    p2: 5.85,
    p3: 5.85,
    coda: 3.15,
    ship: 0.55,
    ssdShip: 0.35,
  };

  /** DFlash2 (DP=2) at C = 2: GPU A serves Req 1 (B=1) and GPU B serves Req 2 (B=1) in parallel. */
  function plainScheduleC2(nBlocksPerGpu) {
    const segs = [], events = [];
    let t = 0;
    const write = 0.35;
    for (let b = 0; b < nBlocksPerGpu; b++) {
      let cur = t;
      for (const k of ["draft", "prelude", "p1", "p2", "p3", "coda"]) {
        segs.push({ lane: "dp0", kind: k, block: b, t0: cur, t1: cur + SEG[k] });
        segs.push({ lane: "dp1", kind: k, block: b, t0: cur, t1: cur + SEG[k] });
        cur += SEG[k];
      }
      events.push({ verdict: cur, n: 2 * (b + 1) });
      t = cur + write;
    }
    return { segs, events, end: t };
  }

  /**
   * SSD at C = 2. GPU A runs all three loops and the final check. Its
   * loop-1 state goes to GPU B, which runs the early exit, drafts the next blocks and runs their pre-loop layers.
   */
  function ssdScheduleC2(hits) {
    const S = SEG_B2, segs = [], events = [];
    let a = 0;
    for (let k = 0; k < hits.length; k++) {
      let ta = a;
      for (const kk of ["p1", "p2", "p3", "coda"]) {
        segs.push({ lane: "ssdA", kind: kk, block: k, t0: ta, t1: ta + S[kk] });
        ta += S[kk];
      }
      const v = ta;
      let t = a + S.p1 + S.ssdShip;
      for (const kk of ["review", "draft", "prelude"]) {
        const d = kk === "review" ? S.coda : S[kk];
        segs.push({ lane: "ssdB", kind: kk, block: k + 1, t0: t, t1: t + d, speculative: true, wasted: !hits[k] });
        t += d;
      }
      let ready = v;
      if (!hits[k]) {
        for (const kk of ["draft", "prelude"]) {
          segs.push({ lane: "ssdB", kind: kk, block: k + 1, t0: ready, t1: ready + S[kk], recompute: true });
          ready += S[kk];
        }
      }
      events.push({ verdict: v, n: 2 * (k + 1), hit: hits[k], ship0: ready, ship1: ready + S.ssdShip });
      a = ready + S.ssdShip;
    }
    return { segs, events, end: a };
  }

  /**
   * RelayLoop at C = 2 with asynchronous verification and fixed roles. misses[k] is the request (0 or 1) whose
   * prediction fails at step k, or null. The next step then verifies only the other request on GPU A, while GPU B
   * looks ahead for that one and rebuilds the missed one in the same batch. seg.req marks work for one request only.
   */
  function asyncScheduleC2(misses) {
    const segs = [], events = [];
    let a = 0, n = 0, solo = null;             // solo: the only request ready for verification at this step
    for (let k = 0; k < misses.length; k++) {
      const one = solo !== null, S = one ? SEG : SEG_B2, missed = misses[k];
      if (one && missed !== null) throw new Error("a miss on a single-request step is not modeled");
      let v = a;
      for (const kind of ["p2", "p3", "coda"]) {
        segs.push({ lane: "A", kind, block: k, t0: v, t1: v + S[kind], req: solo });
        v += S[kind];
      }
      let t = a;
      for (const kind of ["review", "draft", "prelude", "p1"]) {
        const seg = { lane: "B", kind, block: k + 1, t0: t, t1: t + (kind === "review" ? S.coda : SEG_B2[kind]), req: null };
        if (one) {
          segs.push({ ...seg, req: solo, speculative: true });
          if (kind !== "review") segs.push({ ...seg, req: 1 - solo, recompute: true });
        } else if (missed !== null) {
          segs.push({ ...seg, req: 1 - missed, speculative: true }, { ...seg, req: missed, speculative: true, wasted: true });
        } else {
          segs.push({ ...seg, speculative: true });
        }
        t = seg.t1;
      }
      n += one ? 1 : 2;
      const ready = Math.max(v, t);
      events.push({ verdict: v, n, hit: missed === null, req: missed, ship0: ready, ship1: ready + SEG_B2.ship });
      a = ready + SEG_B2.ship;
      solo = missed === null ? null : 1 - missed;
    }
    return { segs, events, end: a };
  }

  const FONT_SANS = '-apple-system, BlinkMacSystemFont, "SF Pro Text", "SF Pro", "Helvetica Neue", Helvetica, Arial, sans-serif';
  const FONT_DISPLAY = '-apple-system, BlinkMacSystemFont, "SF Pro Display", "SF Pro", "Helvetica Neue", Helvetica, Arial, sans-serif';

  const LIGHT = {
    bg: "#f5f5f7",              // PANEL
    panel: "#eaeaef",           // PANEL_SUB (stepped inner surface, no harsh white boxes)
    hairline: "#dfdfe5",        // GRID
    ink: "#1d1d1f",             // INK
    text: "#424245",            // TEXT
    ink2: "#6e6e73",            // MUTED
    ours: "#3b79ee",            // Brand Blue (RelayLoop & Loop 2)
    oursDeep: "#1b5bbf",        // DEEP
    draft: "#cdc8f6",           // Lavender (drafter)
    draftInk: "#312a6b",
    prelude: "#9d95e8",         // Violet (Pre-loop)
    preludeInk: "#ffffff",
    p1: "#a5c8fb",              // Blue ramp 1 (Loop 1)
    p1Ink: "#123463",
    p2: "#5b92f3",              // Blue ramp 2 (Loop 2)
    p3: "#345fc9",              // Blue ramp 3 (Loop 3)
    coda: "#f0a05f",            // Apricot (Post-loop / final verify)
    review: "#fad09c",          // Light apricot (Early exit)
    reviewInk: "#5a340a",
    rebuilt: "#93d3ab",         // Sage (stages redone after a miss)
    rebuiltInk: "#17482c",
    discarded: "#cdd2db",       // Cool gray (speculative work dropped on a miss)
    ssd: "#2ca0a8",             // TEAL (SSD baseline only)
    missInk: "#b63a38",         // WARN_DEEP
  };

  // Harmonized Dark counterpart
  const DARK = {
    bg: "#16171a",
    panel: "#1f2025",
    hairline: "#2c2e35",
    ink: "#f5f5f7",
    text: "#d1d1d6",
    ink2: "#9898a0",
    ours: "#4c8bff",            // Brand Blue (RelayLoop & Loop 2)
    oursDeep: "#7cb0ff",
    draft: "#bdb7f0",           // Lavender (drafter)
    draftInk: "#231d52",
    prelude: "#8981d8",         // Violet (Pre-loop)
    preludeInk: "#ffffff",
    p1: "#9cc2fa",              // Blue ramp 1 (Loop 1)
    p1Ink: "#0e2a52",
    p2: "#5a90f2",              // Blue ramp 2 (Loop 2)
    p3: "#3a62c4",              // Blue ramp 3 (Loop 3)
    coda: "#e39555",            // Apricot (Post-loop / final verify)
    review: "#f3c790",          // Light apricot (Early exit)
    reviewInk: "#47290a",
    rebuilt: "#86c99f",         // Sage (stages redone after a miss)
    rebuiltInk: "#123a23",
    discarded: "#4b505c",       // Cool gray (speculative work dropped on a miss)
    ssd: "#3fb8c0",             // TEAL (SSD baseline only)
    missInk: "#f59592",
  };
  const MIN_TEXT = 10;
  // About one miss per five verdicts in both schedules, close to the measured 78% hit rate.
  const SSD_HITS = [true, false, false, true, true];
  const ASYNC_MISSES = [null, 1, null, 0, null, null, null];
  const SCHED_SPAN = 90;
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

  class ScheduleFigure {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d");
      this.plainSched = plainScheduleC2(5);
      this.ssdSched = ssdScheduleC2(SSD_HITS);
      this.asyncSched = asyncScheduleC2(ASYNC_MISSES);
      this.windowMs = [0, SCHED_SPAN];
      this.zoom = spring(this.windowMs, x => {
        this.windowMs = [...x];
        this.render();
      }, { response: 0.4, rest: 0.02 });
      this.resize();
    }

    resize() {
      const width = this.canvas.clientWidth;
      if (!width) return;
      const pixels = Math.round(width * (window.devicePixelRatio || 1));
      this.viewWidth = Math.max(330, width);
      this.scale = pixels / this.viewWidth;
      this.canvas.width = pixels;
      this.canvas.height = Math.round(436 * this.scale);
      this.render();
    }

    render() {
      this.C = dark.matches ? DARK : LIGHT;
      const ctx = this.ctx;
      ctx.setTransform(this.scale, 0, 0, this.scale, 0, 0);
      ctx.fillStyle = this.C.bg;
      ctx.fillRect(0, 0, this.viewWidth, 436);
      this._schedule();
    }

    _text(str, x, y, { size = 16, weight = 400, color = null, align = "left", font = FONT_SANS, italic = false, base = "alphabetic" } = {}) {
      const ctx = this.ctx;
      size = Math.max(size, MIN_TEXT);
      ctx.font = `${italic ? "italic " : ""}${weight} ${size}px ${font}`;
      ctx.fillStyle = color || this.C.ink;
      ctx.textAlign = align;
      ctx.textBaseline = base;
      ctx.fillText(str, x, y);
      return ctx.measureText(str).width;
    }

    _round(x, y, w, h, r, fill, stroke, lineWidth = 1) {
      const ctx = this.ctx;
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, r);
      if (fill) { ctx.fillStyle = fill; ctx.fill(); }
      if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lineWidth; ctx.stroke(); }
    }

    _dashedLine(x1, y1, x2, y2, color, dash = [4, 4], width = 1) {
      const ctx = this.ctx;
      ctx.save();
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.setLineDash(dash);
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
      ctx.restore();
    }

    _stageColor(kind) {
      const C = this.C;
      if (kind === "draft") return { color: C.draft, ink: C.draftInk };
      if (kind === "prelude") return { color: C.prelude, ink: C.preludeInk };
      if (kind === "p1") return { color: C.p1, ink: C.p1Ink };
      if (kind === "p2") return { color: C.p2, ink: "#ffffff" };
      if (kind === "p3") return { color: C.p3, ink: "#ffffff" };
      if (kind === "coda") return { color: C.coda, ink: "#ffffff" };
      if (kind === "review") return { color: C.review, ink: C.reviewInk };
      return { color: C.ours, ink: "#ffffff" };
    }

    // Zoom by moving both ends of the time window. A new choice mid-zoom bends the same motion.
    focusSchedule(start, end) {
      this.zoom.to([start, end]);
    }

    _schedule() {
      const C = this.C, ctx = this.ctx;
      const [start, end] = this.windowMs;
      const width = this.viewWidth, narrow = width < 590;
      const pad = narrow ? 14 : 24, x0 = pad + (narrow ? 48 : 64), x1 = width - pad;
      const px = (x1 - x0) / (end - start);
      const x = ms => x0 + (ms - start) * px;
      const head = end;
      const groups = [
        ["DFlash2 (DP=2)", "One request per GPU", this.plainSched, "dp0", "dp1", C.ink],
        ["SSD", "GPU B drafts and runs pre-loop · GPU A runs all 3 loops", this.ssdSched, "ssdB", "ssdA", C.ssd],
        ["RelayLoop", "GPU B also runs loop 1 · split bars: Req 1 on top, Req 2 below", this.asyncSched, "B", "A", C.oursDeep],
      ];
      const labels = { draft: "Draft", prelude: "Pre", review: "Exit", p1: "L1", p2: "L2", p3: "L3", coda: "Final" };
      const gap = 18;

      // Smoothly crossfade tick densities during zoom so axes never flash or pop.
      const fineAlpha = clamp((px - 13) / 7, 0, 1);
      const midAlpha = clamp((px - 4.8) / 2.6, 0, 1);
      const tickAlpha = ms => {
        if (ms % 20 === 0) return 1;
        if (ms % 10 === 0) return midAlpha;
        return fineAlpha;
      };

      this._text("ms", pad, 16, { size: 11.5, color: C.ink2, weight: 500 });
      for (let ms = 0; ms <= SCHED_SPAN; ms += 5) {
        if (ms < start - 0.01 || ms > end + 0.01) continue;
        const a = tickAlpha(ms);
        if (a <= 0.02) continue;
        const tx = x(ms);
        const align = tx < x0 + 8 ? "left" : tx > x1 - 8 ? "right" : "center";
        ctx.save();
        ctx.globalAlpha *= a;
        this._text(String(ms), tx, 16, { size: 11.5, color: C.ink2, align });
        ctx.restore();
      }

      groups.forEach(([name, description, schedule, upper, lower, color], i) => {
        const top = 30 + i * 128;
        const ours = upper === "B";
        const rowH = ours ? 34 : 22;
        const yB = top + 25, yA = yB + rowH + gap;
        const count = schedule.events.findLast(e => e.verdict <= head)?.n ?? 0;
        const total = `${count} blocks`;
        const labelW = this._text(name, pad, top + 12, { size: narrow ? 14 : 15, weight: 600, font: FONT_DISPLAY, color });
        const totalW = this._text(total, x1, top + 12, { size: narrow ? 13 : 13.5, weight: 600, align: "right", color });
        ctx.font = `400 12.5px ${FONT_SANS}`;
        if (ctx.measureText(description).width + labelW + totalW + 36 < width - 2 * pad) {
          this._text(description, pad + labelW + 12, top + 11.5, { size: 12.5, color: C.ink2 });
        }
        for (const [lane, y, gpu] of [[upper, yB, "B"], [lower, yA, "A"]]) {
          this._text("GPU " + gpu, pad, y + rowH / 2 + 0.5, { size: 12, weight: 500, color: C.text, base: "middle" });
          this._round(x0, y, x1 - x0, rowH, 5, C.panel);
          for (const seg of schedule.segs) {
            if (seg.lane !== lane || seg.t1 <= start || seg.t0 >= head) continue;
            const left = x(Math.max(start, seg.t0));
            const w = x(Math.min(head, seg.t1)) - left;
            const inset = Math.min(w * 0.08, 0.85);
            const r = Math.min(5, w / 4);
            // Work for a single request takes half of the row.
            const half = seg.req === 0 || seg.req === 1;
            const h = half ? rowH / 2 - 1 : rowH;
            const sy = seg.req === 1 ? y + rowH / 2 + 1 : y;
            // Dropped work turns gray once the miss is known; redone work is green.
            const dropped = seg.wasted && schedule.events[seg.block - 1].verdict <= head;
            const st = dropped ? { color: C.discarded, ink: C.text }
              : seg.recompute ? { color: C.rebuilt, ink: C.rebuiltInk }
              : this._stageColor(seg.kind);
            ctx.save();
            this._round(left + inset, sy, w - inset * 2, h, r, st.color);
            const label = labels[seg.kind];
            ctx.font = `600 11px ${FONT_SANS}`;
            const labelW = ctx.measureText(label).width;
            const labelAlpha = clamp((w - labelW - 6) / 14, 0, 1);
            if (labelAlpha > 0.03) {
              ctx.globalAlpha *= labelAlpha;
              this._text(label, left + w / 2, sy + h / 2 + 0.5, {
                size: 11, weight: 600, align: "center", base: "middle", color: st.ink,
              });
            }
            ctx.restore();
          }
        }
        for (let ms = 5; ms < SCHED_SPAN; ms += 5) {
          if (ms <= start || ms >= end) continue;
          const a = tickAlpha(ms);
          if (a <= 0.02) continue;
          ctx.save();
          ctx.globalAlpha *= a;
          this._dashedLine(x(ms), yB + rowH, x(ms), yA, C.hairline);
          ctx.restore();
        }
        this._text(narrow ? "Blocks" : "Verified", pad, yA + rowH + 17, { size: 11, color: C.ink2 });
        for (const [k, ev] of schedule.events.entries()) {
          if (ev.verdict >= start && ev.verdict <= head) {
            const vx = x(ev.verdict);
            this._commitTick(vx, yA + rowH + 1, String(ev.n));
            if (ev.hit === false) {
              // With async the next handoff follows right after a miss, so keep the two arrows apart.
              const mx = ours ? vx - 6 : vx;
              this._transfer(mx, yA - 3, yB + rowH + 3, C.missInk);
              const previous = schedule.events[k - 1];
              const gapPx = previous ? (ev.verdict - previous.ship1) * px : 999;
              const missAlpha = clamp((gapPx - 34) / 18, 0, 1);
              if (missAlpha > 0.03) {
                ctx.save();
                ctx.globalAlpha *= missAlpha;
                this._text(ours && !narrow ? `Req ${ev.req + 1} misses` : "Miss", mx - 8, yA - 5, { size: 11, align: "right", weight: 600, color: C.missInk });
                ctx.restore();
              }
            }
          }
          if (ev.ship1 >= start && ev.ship1 <= head) {
            const ready = schedule.segs.find(s => s.lane === upper && s.block === k + 1 &&
              s.kind === (ours ? "p1" : "prelude") && !s.wasted);
            const from = Math.max(x0, x(ready.t1));
            const to = x(ev.ship1);
            const bend = yB + rowH + 6;
            if (to - from > 8 && !(ours && ev.hit === false)) {
              ctx.beginPath();
              ctx.moveTo(from - 2, yB + rowH + 1);
              ctx.lineTo(from - 2, bend);
              ctx.lineTo(to, bend);
              ctx.strokeStyle = C.oursDeep;
              ctx.lineWidth = 1.4;
              ctx.lineJoin = "round";
              ctx.stroke();
              this._transfer(to, bend - .7, yA - 3, C.oursDeep);
            } else {
              this._transfer(to, yB + rowH + 3, yA - 3, C.oursDeep);
            }
          }
          if (upper === "ssdB") {
            const last = schedule.segs.findLast(s => s.lane === upper && s.speculative && s.block === k + 1);
            const from = x(Math.max(start, last.t1)), to = x(Math.min(head, ev.verdict));
            const idleAlpha = clamp((to - from - 32) / 20, 0, 1);
            if (idleAlpha > 0.03) {
              ctx.save();
              ctx.globalAlpha *= idleAlpha;
              this._text("Idle", (from + to) / 2, yB + rowH / 2 + 0.5, { size: 11, weight: 500, align: "center", base: "middle", color: C.ink2 });
              ctx.restore();
            }
          }
        }
        if (i < 2) {
          ctx.fillStyle = C.hairline;
          ctx.fillRect(pad, top + 114, width - 2 * pad, 1);
        }
      });
    }

    _transfer(x, from, to, color) {
      const ctx = this.ctx;
      const tail = to - Math.sign(to - from) * 4.5;
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(x, from);
      ctx.lineTo(x, to);
      ctx.moveTo(x - 3.5, tail);
      ctx.lineTo(x, to);
      ctx.lineTo(x + 3.5, tail);
      ctx.stroke();
    }

    _commitTick(x, y, label) {
      const ctx = this.ctx, C = this.C;
      ctx.fillStyle = C.text;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - 3, y + 5.5);
      ctx.lineTo(x + 3, y + 5.5);
      ctx.fill();
      this._text(label, x, y + 17, { size: 11, color: C.ink2, align: "center" });
    }
  }

  const canvas = panel.querySelector("canvas");
  const figure = new ScheduleFigure(canvas);
  const control = panel.querySelector(".segmented");
  const buttons = [...control.querySelectorAll("button")];
  const notes = panel.querySelectorAll(".schedule-notes p");
  const sync = segmented(control);
  buttons.forEach((button, index) => button.addEventListener("click", () => {
    buttons.forEach((item, i) => {
      item.classList.toggle("on", index === i);
      item.setAttribute("aria-pressed", String(index === i));
      notes[i].inert = index !== i;
    });
    sync();
    figure.focusSchedule(+button.dataset.start, +button.dataset.end);
  }));

  const stages = [
    ["Draft", "draft"], ["Pre-loop", "prelude"], ["Loop 1", "p1"], ["Loop 2", "p2"], ["Loop 3", "p3"],
    ["Early exit", "review"], ["Final-verify", "coda"], ["Discarded", "discarded"], ["Rebuilt", "rebuilt"],
  ];
  const key = panel.querySelector(".schedule-key");
  for (const [name, kind] of stages) {
    const item = document.createElement("span");
    const swatch = document.createElement("i");
    swatch.setAttribute("aria-hidden", "true");
    swatch.style.background = (dark.matches ? DARK : LIGHT)[kind];
    item.append(swatch, name);
    key.append(item);
  }
  dark.addEventListener("change", () => {
    figure.render();
    key.querySelectorAll("i").forEach((swatch, i) => {
      swatch.style.background = figure.C[stages[i][1]];
    });
  });
  new ResizeObserver(() => figure.resize()).observe(canvas);
})();
