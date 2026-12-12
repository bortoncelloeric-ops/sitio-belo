(() => {
  "use strict";

  const clamp = x => Math.min(1, Math.max(0, x));
  const ease = x => x * x * (3 - 2 * x);
  const mix = (a, b, t) => a + (b - a) * t;
  const css = document.createElement("style");
  css.textContent = `
    .sb-layer, .sb-frame {
      position: absolute; inset: 0; width: 100%; height: 100%;
      pointer-events: none; opacity: 0;
    }
    .sb-frame { display: block; object-fit: cover; }
    .sb-layer.sb-active { will-change: transform, opacity; }
    .sb-active > .sb-frame { will-change: opacity; }
  `;
  document.head.appendChild(css);

  window.SBStage = class SBStage {
    constructor({ stageEl, trackEl, chapters, onUpdate = () => {} }) {
      this.chapters = chapters;
      this.track = trackEl;
      this.onUpdate = onUpdate;
      this.motion = window.matchMedia("(prefers-reduced-motion: reduce)");
      this.layers = chapters.map(({ frames }) => {
        const layer = document.createElement("div");
        layer.className = "sb-layer";
        layer.setAttribute("aria-hidden", "true");
        for (const url of frames) {
          const img = document.createElement("img");
          img.className = "sb-frame";
          img.alt = "";
          img.decoding = "async";
          img.dataset.src = url;
          layer.appendChild(img);
        }
        stageEl.appendChild(layer);
        return layer;
      });

      this.tick = this.tick.bind(this);
      this.wake = this.wake.bind(this);
      this.resize = this.resize.bind(this);
      this.resize();
      window.addEventListener("scroll", this.wake, { passive: true });
      window.addEventListener("resize", this.resize);
      this.motion.addEventListener("change", () => {
        this.dirty = true;
        this.wake();
      });
    }

    resize() {
      const height = window.innerHeight;
      let weight = 0;
      this.starts = this.chapters.map(chapter => {
        const start = Math.round(weight * height * 1.6);
        weight += chapter.weight ?? 1;
        return start;
      });
      this.range = Math.max(1, Math.round(weight * height * 1.6));
      this.track.style.height = (height + this.range) + "px";
      this.dirty = true;
      this.wake();
    }

    goTo(index) {
      if (!Number.isInteger(index) || index < 0 || index >= this.starts.length) return;
      window.scrollTo({
        top: this.starts[index],
        behavior: this.motion.matches ? "instant" : "smooth"
      });
      this.wake();
    }

    pause() {
      this.paused = true;
      cancelAnimationFrame(this.raf);
      this.raf = null;
      this.lastTime = null;
    }

    resume() {
      this.paused = false;
      this.wake();
    }

    wake() {
      if (!this.paused && this.raf == null) this.raf = requestAnimationFrame(this.tick);
    }

    tick(time) {
      this.raf = null;
      const target = Math.max(0, Math.min(this.range, window.scrollY));
      const dt = this.lastTime == null ? 1000 / 60 : time - this.lastTime;
      const previous = this.y;
      this.y = this.motion.matches || previous == null
        ? target
        : mix(previous, target, 1 - Math.pow(0.91, dt * 0.06));
      if (Math.abs(target - this.y) < 0.1) this.y = target;
      this.lastTime = this.y === target ? null : time;
      if (this.dirty || this.y !== previous) {
        this.dirty = false;
        this.render();
      }
      if (this.y !== target) this.wake();
    }

    render() {
      let index = 0;
      while (this.starts[index + 1] <= this.y) index++;
      const start = this.starts[index];
      const end = this.starts[index + 1] ?? this.range;
      const local = (this.y - start) / (end - start);
      const progress = this.y / this.range;
      const overlap = this.motion.matches ? 0 : ease(clamp((local - 0.92) / 0.08));

      if (index !== this.index) {
        this.index = index;
        for (const i of [index, index + 1, index - 1]) {
          if (!this.layers[i]) continue;
          for (const img of this.layers[i].children) {
            if (!img.hasAttribute("src")) img.src = img.dataset.src;
          }
        }
      }

      this.layers.forEach((layer, i) => {
        const alpha = i === index ? 1 : i === index + 1 ? overlap : 0;
        if (!alpha) {
          if (layer.classList.contains("sb-active")) {
            layer.classList.remove("sb-active");
            layer.style.opacity = "0";
            layer.style.filter = "";
            layer.style.transform = "";
          }
          return;
        }
        layer.classList.add("sb-active");
        layer.style.opacity = alpha;
        this.paint(layer, this.chapters[i], i === index ? local : 0);
      });

      document.documentElement.style.setProperty("--sb-progress", String(progress));
      this.onUpdate({
        progress, chapterIndex: index, localProgress: local,
        final: Boolean(this.chapters[index].final)
      });
    }

    paint(layer, { camera, final }, local) {
      const reduced = this.motion.matches;
      const t = ease(local);
      if (final) {
        layer.style.transform = reduced ? "none" : `scale(${mix(1, 0.92, t)})`;
        layer.style.filter = `brightness(${mix(1, 0.35, t)}) blur(${14 * t}px)`;
      } else if (camera && !reduced) {
        const { from, to } = camera;
        const x = mix(from.x, to.x, t);
        const y = mix(from.y, to.y, t);
        layer.style.transform = `translate3d(${x}%, ${y}%, 0) scale(${mix(from.scale, to.scale, t)})`;
      } else {
        layer.style.transform = "none";
      }

      // Stack the incoming frame over an opaque base to avoid a dip in brightness.
      const frames = layer.children;
      const slot = local * frames.length;
      const current = Math.min(frames.length - 1, Math.floor(slot));
      const fade = reduced ? 0 : ease(clamp((slot - current - 0.65) / 0.35));
      for (let i = 0; i < frames.length; i++) {
        frames[i].style.opacity = i === current ? 1 : i === current + 1 ? fade : 0;
      }
    }
  };
})();
