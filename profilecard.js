/* =====================================================================
   Profile Card — plain-JS port of the ProfileCard React component, used for
   the photo in the About section. Move the mouse over it (or touch and drag)
   to tilt the card; the photo shifts slightly for depth.

   This version has NO light effects: the glare, sheen and holographic foil of
   the original component are left out on purpose.

   CHANGE THE CARD HERE (CONFIG below):
     name / title / handle / status / contactText     the card text
     avatarUrl / miniAvatarUrl                        big photo and small round photo
     tiltStrength   max tilt in degrees       parallax   photo shift in px
     radius         corner roundness          intro      small settle animation on load
   ===================================================================== */
(function () {
  'use strict';

  const CONFIG = {
    avatarUrl: 'images/about.jpg',
    miniAvatarUrl: 'images/varsha.webp',
    handle: 'Varsha Yadav',
    status: 'Online',
    statusColor: '#17c557',
    contactText: 'Contact',
    contactTarget: '#contact',
    showUserInfo: true,
    radius: 22,
    enableTilt: true,
    tiltStrength: 12,
    parallax: 8,
    intro: true
  };

  const host = document.getElementById('profileCard');
  if (!host) return;

  const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
  const el = (tag, cls, attrs) => {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (attrs) Object.keys(attrs).forEach(k => node.setAttribute(k, attrs[k]));
    return node;
  };

  /* ---------- build the card ---------- */
  const root = el('div', 'profile-card');
  root.style.setProperty('--pc-radius', Math.max(0, CONFIG.radius) + 'px');
  root.style.setProperty('--pc-status', CONFIG.statusColor);

  const body = el('div', 'profile-card__body');
  const tile = el('div', 'profile-card__tile');

  if (CONFIG.avatarUrl) {
    const photo = el('img', 'profile-card__photo', { src: CONFIG.avatarUrl, alt: CONFIG.name, draggable: 'false' });
    photo.width = 900; photo.height = 1051;
    tile.appendChild(photo);
  }
  if (CONFIG.name || CONFIG.title) {
    tile.appendChild(el('span', 'profile-card__scrim'));
    const info = el('div', 'profile-card__info');
    if (CONFIG.name) { const h = el('h3', 'profile-card__name'); h.textContent = CONFIG.name; info.appendChild(h); }
    if (CONFIG.title) { const p = el('p', 'profile-card__title'); p.textContent = CONFIG.title; info.appendChild(p); }
    tile.appendChild(info);
  }
  tile.appendChild(el('span', 'profile-card__tile-rim'));
  body.appendChild(tile);

  if (CONFIG.showUserInfo) {
    const footer = el('div', 'profile-card__footer');
    if (CONFIG.miniAvatarUrl) {
      const av = el('span', 'profile-card__avatar');
      av.appendChild(el('img', '', { src: CONFIG.miniAvatarUrl, alt: '', draggable: 'false' }));
      footer.appendChild(av);
    }
    const meta = el('div', 'profile-card__meta');
    if (CONFIG.handle) { const s = el('span', 'profile-card__handle'); s.textContent = '' + CONFIG.handle; meta.appendChild(s); }
    if (CONFIG.status) { const s = el('span', 'profile-card__status'); s.textContent = CONFIG.status; meta.appendChild(s); }
    footer.appendChild(meta);
    if (CONFIG.contactText) {
      const btn = el('button', 'profile-card__contact', { type: 'button', 'aria-label': CONFIG.contactText + ' ' + CONFIG.name });
      btn.innerHTML = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="m4 8 8 5.5L20 8"/></svg>';
      btn.appendChild(document.createTextNode(CONFIG.contactText));
      btn.addEventListener('click', () => {
        const target = CONFIG.contactTarget && document.querySelector(CONFIG.contactTarget);
        if (target) target.scrollIntoView({ behavior: 'smooth' });
      });
      footer.appendChild(btn);
    }
    body.appendChild(footer);
  }
  body.appendChild(el('span', 'profile-card__rim'));
  root.appendChild(body);
  host.textContent = '';
  host.appendChild(root);

  /* ---------- tilt engine (springs) ---------- */
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const x = { p: 0, v: 0, target: 0 };
  const y = { p: 0, v: 0, target: 0 };
  let raf = 0, last = 0, slowUntil = 0, touchId = null;

  const write = () => {
    const angle = CONFIG.enableTilt && !reduced ? CONFIG.tiltStrength : 0;
    const depth = reduced ? 0 : CONFIG.parallax;
    const s = root.style;
    s.setProperty('--pc-rotate-x', (y.p * angle).toFixed(3) + 'deg');
    s.setProperty('--pc-rotate-y', (-x.p * angle).toFixed(3) + 'deg');
    s.setProperty('--pc-shift-x', (x.p * depth).toFixed(2) + 'px');
    s.setProperty('--pc-shift-y', (y.p * depth).toFixed(2) + 'px');
  };

  const frame = now => {
    const dt = Math.min(0.05, (now - last) / 1000 || 0);
    last = now;
    const slow = now < slowUntil;
    const stiffness = slow ? 24 : 120;
    const damping = slow ? 9 : 16;
    const steps = Math.max(1, Math.ceil(dt / (1 / 120)));
    const h = dt / steps;
    for (let i = 0; i < steps; i++) {
      [x, y].forEach(axis => {
        axis.v += (stiffness * (axis.target - axis.p) - damping * axis.v) * h;
        axis.p += axis.v * h;
      });
    }
    write();
    const moving = Math.abs(x.target - x.p) > 0.0005 || Math.abs(y.target - y.p) > 0.0005 ||
      Math.abs(x.v) > 0.0005 || Math.abs(y.v) > 0.0005;
    if (moving) {
      raf = requestAnimationFrame(frame);
    } else {
      x.p = x.target; y.p = y.target;
      write();
      raf = 0;
    }
  };

  const wake = () => {
    if (raf) return;
    last = performance.now();
    raf = requestAnimationFrame(frame);
  };

  const aim = (nx, ny) => {
    x.target = clamp(nx, -1, 1);
    y.target = clamp(ny, -1, 1);
    slowUntil = 0;
    wake();
  };
  const aimAt = e => {
    const rect = root.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    aim(((e.clientX - rect.left) / rect.width) * 2 - 1, ((e.clientY - rect.top) / rect.height) * 2 - 1);
  };
  const release = () => aim(0, 0);

  root.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') aimAt(e); });
  root.addEventListener('pointermove', e => { if (e.pointerType === 'mouse' || e.pointerId === touchId) aimAt(e); });
  root.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') release(); });
  root.addEventListener('pointerdown', e => {
    if (e.pointerType === 'mouse') return;
    touchId = e.pointerId;
    aimAt(e);
  });
  const onUp = e => { if (e.pointerId !== touchId) return; touchId = null; release(); };
  root.addEventListener('pointerup', onUp);
  root.addEventListener('pointercancel', onUp);

  if (CONFIG.intro && !reduced) {
    x.p = 0.62; y.p = -0.55;
    slowUntil = performance.now() + 1400;
    write();
    wake();
  } else {
    write();
  }
})();
