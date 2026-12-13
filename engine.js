/* Sítio Belo · motor de rolagem em <canvas> (v3.1 · otimizado)
   - resolução do canvas limitada à resolução da fonte (1280×720): em telas Retina não desenhamos 4× mais pixels à toa
   - quadros baixados como WebP comprimido (concorrência 6) e decodificados fora da thread principal com createImageBitmap
   - cache de bitmaps decodificados só ao redor da posição atual (≈ 220 MB máx. em vez de ≈ 660 MB), nunca decodifica dentro do drawImage
   - mistura entre quadros vizinhos apenas em rolagem lenta; dimensões da página em cache (sem layout forçado por quadro) */
(function () {
  'use strict';
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  const HAS_IB = typeof createImageBitmap === 'function';
  const SRC_W = 1280, SRC_H = 720;

  class SBFilm {
    constructor(opts) {
      this.canvas = opts.canvas;
      this.ctx = this.canvas.getContext('2d', { alpha: false, desynchronized: true });
      this.count = opts.count;
      this.src = opts.src;
      this.timeline = opts.timeline;
      this.onUpdate = opts.onUpdate || (() => {});
      this.onLoad = opts.onLoad || (() => {});
      this.blobs = new Array(this.count);     // WebP comprimido (barato em RAM)
      this.bmp = new Array(this.count);       // bitmaps decodificados (janela ao redor da posição)
      this.pending = new Set(); this.decoding = 0;
      this.RADIUS = 28; this.MAXDEC = 4;
      this.loaded = 0;
      this.target = 0; this.current = 0; this.last = -1; this.lastDrawn = -1; this.vel = 0;
      this.running = false; this.paused = false; this.prevT = 0; this.dirty = true;
      this._tick = this._tick.bind(this);
      this._measure(); this._resize();
      this.target = this.current = this._scrollProgress();
      addEventListener('scroll', () => this._wake(), { passive: true });
      addEventListener('resize', () => { this._measure(); this._resize(); this._wake(); }, { passive: true });
      if ('ResizeObserver' in window) new ResizeObserver(() => { this._measure(); this._wake(); }).observe(document.body);
      this._load();
      this._wake();
    }
    _measure() { this.maxScroll = Math.max(1, document.documentElement.scrollHeight - innerHeight); }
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
      const finish = (i, ok) => {
        this.loaded++; active--;
        this.onLoad(this.loaded, this.count, ok && this.loaded >= Math.min(keyCount, this.count), i);
        this._schedule(); pump();
      };
      const pump = () => {
        while (active < MAX && next < order.length) {
          const i = order[next++]; active++;
          if (HAS_IB) {
            fetch(this.src(i), i === 0 ? { priority: 'high' } : undefined)
              .then((r) => { if (!r.ok) throw 0; return r.blob(); })
              .then((b) => { this.blobs[i] = b; finish(i, true); }, () => finish(i, false));
          } else {
            const img = new Image(); img.decoding = 'async';
            img.onload = () => { const d = () => { this.bmp[i] = img; this.blobs[i] = true; this.dirty = true; this._wake(); finish(i, true); }; img.decode ? img.decode().then(d, d) : d(); };
            img.onerror = () => finish(i, false);
            img.src = this.src(i);
          }
        }
      };
      pump();
    }
    // decodifica (fora da thread principal) os quadros ao redor da posição, priorizando o sentido da rolagem
    _schedule() {
      if (!HAS_IB) return;
      const c = Math.round(this.frameAt(this.current)), dir = this.vel >= 0 ? 1 : -1, R = this.RADIUS;
      for (let i = 0; i < this.count; i++) {
        if (this.bmp[i] && Math.abs(i - c) > R + 6) { this.bmp[i].close && this.bmp[i].close(); this.bmp[i] = null; }
      }
      for (let d = 0; d <= R && this.decoding < this.MAXDEC; d++) {
        for (const i of [c + d * dir, c - d * dir]) {
          if (this.decoding >= this.MAXDEC) break;
          if (i < 0 || i >= this.count || this.bmp[i] || this.pending.has(i) || !this.blobs[i]) continue;
          this.pending.add(i); this.decoding++;
          createImageBitmap(this.blobs[i]).then((b) => {
            this.pending.delete(i); this.decoding--;
            const cc = Math.round(this.frameAt(this.current));
            if (Math.abs(i - cc) > R + 6) b.close(); else { this.bmp[i] = b; if (Math.abs(i - cc) <= 1) { this.dirty = true; this._wake(); } }
            this._schedule();
          }, () => { this.pending.delete(i); this.decoding--; });
        }
      }
    }
    _resize() {
      const w = innerWidth, h = innerHeight;
      // pixels de fonte por pixel CSS no modo "cover": acima disso o Retina só multiplica o custo, sem ganho de nitidez
      const s = Math.max(w / SRC_W, h / SRC_H);
      const dpr = Math.max(1, Math.min(window.devicePixelRatio || 1, 1 / s));
      this.canvas.width = Math.round(w * dpr); this.canvas.height = Math.round(h * dpr);
      this.canvas.style.width = w + 'px'; this.canvas.style.height = h + 'px';
      this.ctx.imageSmoothingEnabled = true; this.ctx.imageSmoothingQuality = 'medium';
      const cw = this.canvas.width, ch = this.canvas.height, k = Math.max(cw / SRC_W, ch / SRC_H);
      this.geo = [(cw - SRC_W * k) / 2, (ch - SRC_H * k) / 2, SRC_W * k, SRC_H * k];
      this.dirty = true;
    }
    _scrollProgress() { return Math.min(1, Math.max(0, scrollY / this.maxScroll)); }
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
      if (this.bmp[i]) return i;
      for (let d = 1; d < this.count; d++) {
        if (i - d >= 0 && this.bmp[i - d]) return i - d;
        if (i + d < this.count && this.bmp[i + d]) return i + d;
      }
      return -1;
    }
    _draw(f) {
      const i0 = Math.floor(f), i1 = Math.min(this.count - 1, i0 + 1), frac = f - i0;
      const a = this._nearest(Math.round(f) === i1 && !this.bmp[i0] ? i1 : i0); if (a < 0) return false;
      const g = this.geo, ctx = this.ctx;
      const slow = Math.abs(this.vel) < 6;   // quadros/s: só mistura vizinhos quando a rolagem está lenta
      if (slow && a === i0 && frac > 0.04 && frac < 0.96 && this.bmp[i1]) {
        ctx.globalAlpha = 1; ctx.drawImage(this.bmp[i0], g[0], g[1], g[2], g[3]);
        ctx.globalAlpha = frac; ctx.drawImage(this.bmp[i1], g[0], g[1], g[2], g[3]); ctx.globalAlpha = 1;
        this.lastDrawn = f;
      } else {
        const j = this.bmp[Math.round(f)] ? Math.round(f) : a;
        if (j === this.lastDrawn && !this.dirty) return true;   // mesmo quadro: não repinta
        ctx.drawImage(this.bmp[j], g[0], g[1], g[2], g[3]);
        this.lastDrawn = j;
      }
      return true;
    }
    _wake() { if (!this.running && !this.paused) { this.running = true; this.prevT = performance.now(); requestAnimationFrame(this._tick); } }
    _tick(now) {
      const dt = Math.min(0.1, Math.max(0.001, (now - this.prevT) / 1000)); this.prevT = now;
      this.target = this._scrollProgress();
      const k = reduce.matches ? 1 : 1 - Math.exp(-dt * 7.5);
      const before = this.current;
      this.current += (this.target - this.current) * k;
      if (Math.abs(this.target - this.current) < 0.00002) this.current = this.target;
      const f = this.frameAt(this.current);
      this.vel = (f - this.frameAt(before)) / dt;
      if (Math.round(f) !== Math.round(this.last)) this._schedule();
      if (this.dirty || Math.abs(f - this.last) > 0.001) { if (this._draw(f)) this.dirty = false; this.last = f; }
      this.onUpdate(this.current);
      if (this.current !== this.target || this.dirty) requestAnimationFrame(this._tick);
      else { this.running = false; if (this.vel !== 0) { this.vel = 0; this.dirty = true; this._wake(); } }
    }
    scrollToProgress(p) { this._measure(); scrollTo({ top: p * this.maxScroll, behavior: 'auto' }); this._wake(); }
    pause() { this.paused = true; }
    resume() { this.paused = false; this._wake(); }
  }
  window.SBFilm = SBFilm;
})();
