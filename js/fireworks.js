/**
 * Lightweight Canvas Fireworks Celebration
 * Runs only during active bursts and respects prefers-reduced-motion.
 */
(function (root) {
  'use strict';

  const COLORS = ['#f5c451', '#fb923c', '#38bdf8', '#34d399', '#f472b6', '#fde047'];
  let canvas = null;
  let ctx = null;
  let particles = [];
  let rafId = null;

  function ensureCanvas() {
    if (!canvas) {
      canvas = document.getElementById('fireworks-canvas');
      if (canvas) ctx = canvas.getContext('2d');
    }
    if (!canvas || !ctx) return false;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = window.innerWidth;
    const h = window.innerHeight;
    if (canvas.width !== w * dpr || canvas.height !== h * dpr) {
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    return true;
  }

  function spawnBurst(x, y) {
    const count = 42;
    const color = COLORS[Math.floor(Math.random() * COLORS.length)];
    for (let i = 0; i < count; i += 1) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.2;
      const speed = 2 + Math.random() * 4.5;
      particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        alpha: 1,
        decay: 0.014 + Math.random() * 0.012,
        size: 2 + Math.random() * 2.2,
        color
      });
    }
  }

  function frame() {
    if (!ctx || !canvas) return;
    ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);

    for (let i = particles.length - 1; i >= 0; i -= 1) {
      const p = particles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.06;
      p.vx *= 0.985;
      p.alpha -= p.decay;

      if (p.alpha <= 0) {
        particles.splice(i, 1);
        continue;
      }

      ctx.globalAlpha = p.alpha;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.globalAlpha = 1;
    if (particles.length > 0) {
      rafId = requestAnimationFrame(frame);
    } else {
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
      rafId = null;
    }
  }

  function launch(burstCount) {
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return;
    }
    if (!ensureCanvas()) return;

    const total = burstCount || 5;
    const w = window.innerWidth;
    const h = window.innerHeight;
    for (let i = 0; i < total; i += 1) {
      setTimeout(() => {
        spawnBurst(w * (0.18 + Math.random() * 0.64), h * (0.16 + Math.random() * 0.36));
        if (!rafId) {
          rafId = requestAnimationFrame(frame);
        }
      }, i * 240);
    }
  }

  root.NewYearFireworks = { launch };
}(typeof window !== 'undefined' ? window : this));
