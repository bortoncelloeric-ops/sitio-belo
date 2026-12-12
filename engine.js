/* Sítio Belo · motor de rolagem em <canvas>
   Sequência contínua de quadros (dia → hora dourada → pôr do sol → noite → aérea),
   rolagem suavizada com lerp independente de taxa de quadros e mistura entre quadros vizinhos. */
(function () {
  'use strict';
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');

  class SBFilm {
    constructor(opts) {
      this.canvas = opts.canvas;
      this.ctx = this.canvas.getContext('2d', { alpha: false });
      this.count = opts.count;
      this.src = opts.src;                 // i => url
      this.timeline = opts.timeline;       // [[progress, frame], ...] crescente
      this.track = opts.track;
      this.onUpdate = opts.onUpdate || (() => {});
      this.onLoad = opts.onLoad || (() => {});
      this.frames = new Array(this.count);
      this.loaded = 0;
      this.target = 0; this.current = 0; this.last = -1;
      this.running = false; this.paused = false; this.prevT = 0; this.dirty = true;
      this._tick = this._tick.bind(this);
      this._resize();
      this.target = this.current = this._scrollProgress();
      addEventListener('scroll', () => this._wake(), { passive: true });
      addEventListener('resize', () => { this._resize(); this._wake(); });
      this._load();
      this._wake();
    }
    _order() {
      const o = [0], seen = new Set([0]);
      for (let s of [8, 4, 2, 1]) for (let i = 0; i < this.count; i += s) if (!seen.has(i)) { seen.add(i); o.push(i); }
      if (!seen.has(this.count - 1)) o.splice(1, 0, this.count - 1);
      return o;
    }
    _load() {
      const order = this._order();
      const keyCount = Math.ceil(this.count / 8) + 1;
      let next = 0, active = 0; const MAX = 6;
      const pump = () => {
        while (active < MAX && next < order.length) {
          const i = order[next++]; active++;
          const img = new Image(); img.decoding = 'async';
          if (i === 0) img.fetchPriority = 'high';
          img.onload = () => {
            const done = () => { this.frames[i] = img; this.loaded++; active--; this.dirty = true; this._wake();
              this.onLoad(this.loaded, this.count, this.loaded >= Math.min(keyCount, this.count), i); pump(); };
            img.decode ? img.decode().then(done, done) : done();
          };
          img.onerror = () => { active--; this.loaded++; this.onLoad(this.loaded, this.count, false, i); pump(); };
          img.src = this.src(i);
        }
      };
      pump();
    }
    _resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = innerWidth, h = innerHeight;
      this.canvas.width = Math.round(w * dpr); this.canvas.height = Math.round(h * dpr);
      this.canvas.style.width = w + 'px'; this.canvas.style.height = h + 'px';
      this.ctx.imageSmoothingEnabled = true; this.ctx.imageSmoothingQuality = 'high';
      this.dirty = true;
    }
    _scrollProgress() {
      const max = Math.max(1, document.documentElement.scrollHeight - innerHeight);
      return Math.min(1, Math.max(0, scrollY / max));
    }
    frameAt(p) {
      const t = this.timeline;
      if (p <= t[0][0]) return t[0][1];
      for (let k = 1; k < t.length; k++) if (p <= t[k][0]) {
        const a = t[k - 1], b = t[k], u = (p - a[0]) / (b[0] - a[0] || 1);
        return a[1] + (b[1] - a[1]) * u;
      }
      return t[t.length - 1][1];
    }
    _nearest(i) {
      if (this.frames[i]) return i;
      for (let d = 1; d < this.count; d++) {
        if (i - d >= 0 && this.frames[i - d]) return i - d;
        if (i + d < this.count && this.frames[i + d]) return i + d;
      }
      return -1;
    }
    _cover(img, alpha) {
      const cw = this.canvas.width, ch = this.canvas.height;
      const s = Math.max(cw / img.naturalWidth, ch / img.naturalHeight);
      const w = img.naturalWidth * s, h = img.naturalHeight * s;
      this.ctx.globalAlpha = alpha;
      this.ctx.drawImage(img, (cw - w) / 2, (ch - h) / 2, w, h);
    }
    _draw(f) {
      const i0 = Math.floor(f), i1 = Math.min(this.count - 1, i0 + 1), frac = f - i0;
      const a = this._nearest(i0); if (a < 0) return;
      this._cover(this.frames[a], 1);
      if (frac > 0.01 && this.frames[i1] && a === i0) this._cover(this.frames[i1], frac);
      this.ctx.globalAlpha = 1;
    }
    _wake() { if (!this.running && !this.paused) { this.running = true; this.prevT = performance.now(); requestAnimationFrame(this._tick); } }
    _tick(now) {
      const dt = Math.min(0.1, (now - this.prevT) / 1000); this.prevT = now;
      this.target = this._scrollProgress();
      const k = reduce.matches ? 1 : 1 - Math.exp(-dt * 7.5);
      this.current += (this.target - this.current) * k;
      if (Math.abs(this.target - this.current) < 0.00002) this.current = this.target;
      const f = this.frameAt(this.current);
      if (this.dirty || Math.abs(f - this.last) > 0.001) { this._draw(f); this.last = f; this.dirty = false; }
      this.onUpdate(this.current);
      if (this.current !== this.target || this.dirty) requestAnimationFrame(this._tick);
      else this.running = false;
    }
    scrollToProgress(p) {
      const max = document.documentElement.scrollHeight - innerHeight;
      scrollTo({ top: p * max, behavior: reduce.matches ? 'auto' : 'auto' });
      this._wake();
    }
    pause() { this.paused = true; }
    resume() { this.paused = false; this._wake(); }
  }
  window.SBFilm = SBFilm;
})();
