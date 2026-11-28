/* =====================================================================
   Scroll Stack — plain-JS port of the ScrollStack React component.
   Used for "Projects I’ve built": each project is a card that sticks near the
   top while you scroll; the next card slides over it, and the cards underneath
   shrink and dim a little so they look stacked.

   Cards are the <article class="ps-slide"> elements inside #projectStack.
   To add a project, copy a whole <article> in index.html.

   CHANGE THE LOOK HERE (CONFIG below):
     stackPosition      where the stack sticks (percent of the screen height)
     minTop             never closer to the top than this many px (keeps clear of the header)
     itemDistance       scroll gap between cards (px)
     itemStackDistance  how far each stacked card peeks out below the one above (px)
     itemScale          how much a card shrinks per card stacked on top of it
     baseScale          smallest a card may become
     dimAmount          how much each card darkens when covered (0–1)
     blurAmount / tiltAmount / rotationAmount   optional blur, tilt (deg) and twist (deg)
     holdDistance       extra scroll after the last card lands (px)

   Not ported on purpose: the component’s "smooth wheel" and "snap" options,
   because in full-page mode they take over scrolling for the whole website.
   ===================================================================== */
(function () {
  'use strict';

  const CONFIG = {
    stackPosition: 14,
    minTop: 96,
    itemDistance: 100,
    itemStackDistance: 24,
    itemScale: 0.05,
    baseScale: 0.8,
    dimAmount: 0.2,
    blurAmount: 0,
    tiltAmount: 0,
    rotationAmount: 0,
    holdDistance: 200
  };

  const root = document.getElementById('projectStack');
  if (!root) return;

  const cards = Array.from(root.querySelectorAll(':scope > .ps-slide'));
  const n = cards.length;
  if (!n) return;

  const topCss = `max(${CONFIG.minTop}px, ${CONFIG.stackPosition}%)`;
  const stackTopFor = vh => Math.max(CONFIG.minTop, (CONFIG.stackPosition / 100) * vh);

  /* ---------- build the stack: [card] gap [card] gap [card] end ---------- */
  const inner = document.createElement('div');
  inner.className = 'scroll-stack__inner';
  const slots = [];

  cards.forEach((card, i) => {
    card.classList.add('scroll-stack-card');
    const shade = document.createElement('span');
    shade.className = 'scroll-stack-card__shade';
    shade.setAttribute('aria-hidden', 'true');
    card.appendChild(shade);

    const gap = CONFIG.itemDistance - (n - i) * CONFIG.itemStackDistance;
    if (i > 0) {
      const spacer = document.createElement('div');
      spacer.setAttribute('aria-hidden', 'true');
      spacer.style.height = Math.max(0, gap) + 'px';
      spacer.style.marginTop = Math.min(0, gap) + 'px';
      inner.appendChild(spacer);
    }
    const slot = document.createElement('div');
    slot.className = 'scroll-stack__slot';
    slot.style.top = `calc(${topCss} + ${i * CONFIG.itemStackDistance}px)`;
    slot.style.marginBottom = (n - 1 - i) * CONFIG.itemStackDistance + 'px';
    slot.style.zIndex = String(i + 1);
    slot.appendChild(card);
    inner.appendChild(slot);
    slots.push(slot);
  });

  const end = document.createElement('div');
  end.className = 'scroll-stack__end';
  end.setAttribute('aria-hidden', 'true');
  end.style.height = CONFIG.holdDistance + 'px';
  inner.appendChild(end);
  root.appendChild(inner);

  /* ---------- scroll-driven look ---------- */
  const cache = new Map();
  const write = (key, value, apply) => {
    if (cache.get(key) === value) return;
    cache.set(key, value);
    apply(value);
  };

  let frame = 0;
  const schedule = () => { if (!frame) frame = requestAnimationFrame(update); };

  function update() {
    frame = 0;
    const heights = slots.map(s => s.offsetHeight);
    const tops = slots.map(s => s.getBoundingClientRect().top);
    const offset = CONFIG.itemStackDistance;
    const stackTop = stackTopFor(window.innerHeight);

    /* how far each later card has covered the ones before it (0 – 1) */
    const depths = slots.map(() => 0);
    for (let j = 1; j < n; j++) {
      const pinBefore = stackTop + (j - 1) * offset;
      const start = pinBefore + heights[j - 1];
      const span = Math.max(1, start - pinBefore - offset);
      const cover = Math.min(1, Math.max(0, (start - tops[j]) / span));
      for (let i = 0; i < j; i++) depths[i] += cover;
    }

    const dimStep = Math.min(Math.max(CONFIG.dimAmount, 0), 1);
    cards.forEach((card, i) => {
      const depth = depths[i];
      const lean = Math.min(depth, 1);
      const scale = Math.max(Math.min(CONFIG.baseScale, 1), 1 - depth * CONFIG.itemScale);
      const tilt = -lean * CONFIG.tiltAmount;
      const turn = lean * CONFIG.rotationAmount * (i % 2 ? -1 : 1);
      const blur = depth * CONFIG.blurAmount;
      const dim = 1 - Math.pow(1 - dimStep, depth);
      const transform = depth < 0.0005
        ? ''
        : `perspective(1200px) rotateX(${tilt.toFixed(2)}deg) rotate(${turn.toFixed(2)}deg) scale(${scale.toFixed(4)})`;
      write('t' + i, transform, v => { card.style.transform = v; });
      write('f' + i, blur > 0.01 ? `blur(${blur.toFixed(2)}px)` : '', v => { card.style.filter = v; });
      write('d' + i, dim.toFixed(3), v => { card.style.setProperty('--scroll-stack-dim', v); });
    });
  }

  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', schedule);
  new ResizeObserver(schedule).observe(root);
  new ResizeObserver(schedule).observe(inner);
  document.fonts && document.fonts.ready.then(schedule);
  update();
})();
