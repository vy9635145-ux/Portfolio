/* =====================================================================
   Perspective Grid — an endless grid scrolling toward the horizon.
   Plain-JS (canvas 2D) version that sits on the floor at the bottom of the
   first page (hero). Prop names follow the React Bits "Perspective Grid".

   CHANGE THE LOOK HERE (CONFIG below):
     color            grid line colour
     speed            scroll speed (1 = one row per second)
     gridScale        higher = smaller grid cells
     lineThickness    line width multiplier
     gridLength       how many rows reach into the distance
     fadeSmoothness   how gradually lines fade towards the horizon
     opacity          0 = invisible, 1 = full strength
     autoPlay         false = static grid
   ===================================================================== */
(function () {
  'use strict';

  const CONFIG = {
    color: '#60a5fa',
    speed: 0.5,
    gridScale: 1,
    lineThickness: 1,
    gridLength: 10,
    fadeSmoothness: 1,
    opacity: 0.55,
    autoPlay: true,
    maxDevicePixelRatio: 2
  };

  const host = document.getElementById('perspectiveGrid');
  if (!host) return;

  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  host.textContent = '';
  host.appendChild(canvas);
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const hex = /^#?([0-9a-f]{6})$/i.exec(CONFIG.color.trim());
  const rgb = hex ? [0, 2, 4].map(i => parseInt(hex[1].slice(i, i + 2), 16)) : [96, 165, 250];
  const rgba = a => `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${a.toFixed(3)})`;

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let W = 1, H = 1, dpr = 1, raf = 0, last = 0, offset = Math.random();
  let visible = true, pageVisible = document.visibilityState !== 'hidden';

  function resize() {
    const r = host.getBoundingClientRect();
    W = Math.max(1, r.width);
    H = Math.max(1, r.height);
    dpr = Math.min(window.devicePixelRatio || 1, CONFIG.maxDevicePixelRatio);
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    draw();
  }

  /* depth -> screen y: d = 0 is the bottom edge (near), larger d is further, towards y = 0 (horizon) */
  const yAt = d => H / (1 + d * 0.9);

  function draw() {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    ctx.lineCap = 'butt';

    const lw = Math.max(0.5, CONFIG.lineThickness * 1.1);
    const smooth = Math.max(0.2, CONFIG.fadeSmoothness);
    const vx = W / 2;

    /* vertical lines: meet at the vanishing point on the horizon, fade out towards it */
    const cell = (W / 9) / CONFIG.gridScale;
    const count = Math.ceil(vx / cell) + 6;
    for (let j = -count; j <= count; j++) {
      const xb = vx + j * cell * 1.0;
      const xTop = vx + (xb - vx) * 0.04;
      const g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, rgba(0));
      g.addColorStop(0.55, rgba(CONFIG.opacity * 0.35 * Math.min(1, smooth)));
      g.addColorStop(1, rgba(CONFIG.opacity * 0.85));
      ctx.strokeStyle = g;
      ctx.lineWidth = lw;
      ctx.beginPath();
      ctx.moveTo(xTop, 0);
      ctx.lineTo(xb + (xb - vx) * 0.0, H);
      ctx.stroke();
    }

    /* horizontal lines: rows scroll towards the viewer, thicker and brighter as they get closer */
    const rows = Math.round(CONFIG.gridLength * CONFIG.gridScale) + 2;
    for (let i = 0; i <= rows; i++) {
      const d = i - offset;
      if (d < 0) continue;
      const y = yAt(d);
      const k = y / H;                              /* 0 at horizon, 1 at bottom */
      const a = CONFIG.opacity * Math.pow(k, 0.9 / smooth) * 1.1;
      if (a < 0.01) continue;
      ctx.strokeStyle = rgba(Math.min(1, a));
      ctx.lineWidth = lw * (0.5 + k * 0.9);
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
      ctx.stroke();
    }
  }

  function frame(now) {
    raf = 0;
    const dt = Math.min(0.05, (now - last) / 1000 || 0);
    last = now;
    offset = (offset + dt * CONFIG.speed * 1.4) % 1;
    draw();
    if (visible && pageVisible) raf = requestAnimationFrame(frame);
  }

  function wake() {
    if (raf || !CONFIG.autoPlay || reduced || !visible || !pageVisible) return;
    last = performance.now();
    raf = requestAnimationFrame(frame);
  }

  new ResizeObserver(resize).observe(host);
  new IntersectionObserver(es => { visible = es.some(e => e.isIntersecting); wake(); }).observe(host);
  document.addEventListener('visibilitychange', () => { pageVisible = document.visibilityState !== 'hidden'; wake(); });

  resize();
  wake();
})();
