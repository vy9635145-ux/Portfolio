/* Varsha Yadav — portfolio behaviour.
   GSAP + ScrollTrigger load from a CDN. If they fail, the page still works and everything stays visible. */
document.addEventListener('DOMContentLoaded', () => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const pad = n => String(n).padStart(2, '0');
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const hasGsap = typeof window.gsap !== 'undefined' && !reduceMotion;
  const hasST = hasGsap && typeof window.ScrollTrigger !== 'undefined';
  if (hasST) gsap.registerPlugin(ScrollTrigger);

  /* ---------- Toast ---------- */
  const toast = $('#toast');
  let toastTimer;
  function showToast(message) {
    toast.textContent = message;
    toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('show'), 3000);
  }

  /* ---------- Header, mobile menu, active link ---------- */
  const header = $('#siteHeader');
  const menuToggle = $('#menuToggle');
  const navLinks = $('#navLinks');
  const onScroll = () => header.classList.toggle('scrolled', scrollY > 24);
  onScroll();
  addEventListener('scroll', onScroll, { passive: true });

  function setMenu(open) {
    navLinks.classList.toggle('open', open);
    menuToggle.setAttribute('aria-expanded', String(open));
    menuToggle.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
  }
  menuToggle.addEventListener('click', () => setMenu(menuToggle.getAttribute('aria-expanded') !== 'true'));
  $$('a', navLinks).forEach(a => a.addEventListener('click', () => setMenu(false)));
  addEventListener('keydown', e => { if (e.key === 'Escape') setMenu(false); });
  document.addEventListener('click', e => {
    if (navLinks.classList.contains('open') && !navLinks.contains(e.target) && !menuToggle.contains(e.target)) setMenu(false);
  });

  const navAnchors = $$('.nav-links a[href^="#"]');
  const spy = new IntersectionObserver(entries => entries.forEach(entry => {
    if (entry.isIntersecting) navAnchors.forEach(a => a.classList.toggle('active', a.getAttribute('href') === `#${entry.target.id}`));
  }), { rootMargin: '-35% 0px -55% 0px' });
  $$('main section[id]').forEach(s => spy.observe(s));

  /* ---------- Hero intro ----------
     Floor light comes up, Varsha walks in slowly from the right, then the intro text appears.
     Only opacity and position are animated, and nothing fades out on scroll, so the lighting stays bright. */
  (function heroIntro() {
    const walker = $('#walker');
    const items = $$('[data-intro]');
    const root = document.documentElement;
    if (!hasGsap) { root.classList.remove('intro-pending'); return; }

    const WALK_SECONDS = 3.2;                      // slow walk-in; raise for slower
    const startX = () => innerWidth - $('#heroVisual').getBoundingClientRect().left + 40;

    gsap.set(walker, { x: startX });
    gsap.set(items, { opacity: 0, x: -36 });
    gsap.set(['.hero-floor', '.hero-spot', '.hero-fog'], { opacity: 0 });
    gsap.set(header, { opacity: 0, y: -16 });
    root.classList.remove('intro-pending');

    gsap.timeline({ defaults: { ease: 'power2.out' } })
      .to(header, { opacity: 1, y: 0, duration: .9 }, .4)
      .to(['.hero-spot', '.hero-fog'], { opacity: 1, duration: 1.6, stagger: .2 }, .2)
      .to('.hero-floor', { opacity: 1, duration: 1.6 }, .5)
      .to(walker, { x: 0, duration: WALK_SECONDS, ease: 'power2.out' }, 1.2)
      .to(items, { opacity: 1, x: 0, duration: 1, stagger: .14, ease: 'power3.out' }, 1.2 + WALK_SECONDS - 1.4);
  })();

  /* ---------- Scroll reveals ---------- */
  if (hasST) {
    const reveals = $$('[data-reveal]');
    gsap.set(reveals, { opacity: 0, y: 36 });
    ScrollTrigger.batch(reveals, {
      start: 'top 92%', once: true,
      onEnter: batch => gsap.to(batch, { opacity: 1, y: 0, duration: .9, ease: 'power3.out', stagger: .09, overwrite: true })
    });
    $$('.skill-line span').forEach(bar => {
      gsap.from(bar, { scaleX: 0, duration: 1.2, ease: 'power3.out', scrollTrigger: { trigger: bar, start: 'top 95%', once: true } });
    });
  }

  /* ---------- Plans and services -> contact form ---------- */
  const serviceSelect = $('#serviceSelect');
  $$('.choose-plan').forEach(button => button.addEventListener('click', () => {
    const plan = button.dataset.plan || '';
    let option = [...serviceSelect.options].find(o => o.text === plan);
    if (!option && plan) { option = new Option(plan, plan); serviceSelect.append(option); }
    serviceSelect.value = option ? option.value : '';
    $('#contact').scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth' });
    showToast('Plan selected — tell me about your project.');
  }));
  $$('[data-service]').forEach(link => link.addEventListener('click', () => { serviceSelect.value = link.dataset.service || ''; }));

  /* ---------- Contact form: sends the enquiry straight to the owner's inbox (FormSubmit). Falls back to the email app if sending fails. ---------- */
  const contactForm = $('#contactForm');
  const formStatus = $('#formStatus');
  const RECIPIENT = atob('dnk5NjM1MTQ1QGdtYWlsLmNvbQ==');
  contactForm.addEventListener('submit', async event => {
    event.preventDefault();
    formStatus.textContent = '';
    if (!contactForm.reportValidity()) return;
    const data = Object.fromEntries(new FormData(contactForm));
    if (data._honey) return;
    const btn = contactForm.querySelector('button[type="submit"]');
    const label = btn.textContent;
    btn.disabled = true; btn.textContent = 'Sending…';
    const subject = `Website enquiry from ${data.name.trim()}`;
    try {
      const res = await fetch(`https://formsubmit.co/ajax/${RECIPIENT}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        body: JSON.stringify({
          _subject: subject,
          _template: 'table',
          _captcha: 'false',
          _replyto: data.email.trim(),
          Name: data.name.trim(),
          Email: data.email.trim(),
          'Service / plan': data.service || 'Not specified',
          'Project details': data.message.trim()
        })
      });
      const out = await res.json().catch(() => ({}));
      if (!res.ok || out.success === 'false' || out.success === false) throw new Error('send failed');
      contactForm.reset();
      formStatus.textContent = 'Thank you! Your enquiry has been sent. I will get back to you soon.';
    } catch (err) {
      const body = encodeURIComponent(`Name: ${data.name.trim()}\nEmail: ${data.email.trim()}\nService / plan: ${data.service || 'Not specified'}\n\nProject details:\n${data.message.trim()}`);
      formStatus.textContent = 'Could not send directly, opening your email app instead…';
      location.href = `mailto:${RECIPIENT}?subject=${encodeURIComponent(subject)}&body=${body}`;
    } finally {
      btn.disabled = false; btn.textContent = label;
    }
  });

  /* ---------- Skills: elliptical orbit ----------
     Cards sit on an ellipse and turn continuously; front cards are larger and brighter.
     Hovering pauses, dragging turns it by hand. */
  (function skillOrbit() {
    const orbit = $('#skillOrbit');
    const cards = $$('.skill-card', orbit);
    const n = cards.length;
    const SPEED = 0.22;                            // radians per second
    let dir = -1, offset = 0, last = performance.now();
    let paused = false, visible = true, dragging = false, lastX = 0, dims;

    function measure() {
      const w = orbit.clientWidth;
      const cw = cards[0].offsetWidth;
      const ch = Math.max(...cards.map(c => c.offsetHeight));
      const ry = Math.max(60, Math.min(160, w * 0.14));
      orbit.style.height = `${Math.round(2 * ry + ch + 40)}px`;
      return { rx: Math.max(40, (w - cw) / 2 * 0.98), ry };
    }
    function render() {
      cards.forEach((card, i) => {
        const a = offset + (i / n) * Math.PI * 2;
        const depth = (Math.sin(a) + 1) / 2;       // 1 = front, 0 = back
        const x = Math.cos(a) * dims.rx;
        const y = Math.sin(a) * dims.ry * 0.9 - dims.ry * 0.1;
        card.style.transform = `translate(-50%, -50%) translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) scale(${(0.68 + 0.32 * depth).toFixed(3)})`;
        card.style.opacity = (0.32 + 0.68 * depth).toFixed(2);
        card.style.zIndex = String(Math.round(depth * 100));
        card.setAttribute('aria-hidden', depth < 0.35 ? 'true' : 'false');
      });
    }
    const remeasure = () => { dims = measure(); render(); };

    orbit.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') paused = true; });
    orbit.addEventListener('pointerleave', () => { paused = false; });
    orbit.addEventListener('pointerdown', e => { dragging = true; lastX = e.clientX; orbit.classList.add('dragging'); });
    addEventListener('pointermove', e => { if (dragging) { offset -= (e.clientX - lastX) * 0.006; lastX = e.clientX; render(); } });
    const endDrag = () => { dragging = false; orbit.classList.remove('dragging'); };
    addEventListener('pointerup', endDrag);
    addEventListener('pointercancel', endDrag);
    addEventListener('resize', remeasure);
    new IntersectionObserver(en => { visible = en[0].isIntersecting; }, { rootMargin: '100px' }).observe(orbit);

    function tick(now) {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (!reduceMotion && visible && !paused && !dragging) { offset += dir * SPEED * dt; render(); }
      requestAnimationFrame(tick);
    }
    remeasure();
    requestAnimationFrame(t => { last = t; tick(t); });
    document.fonts?.ready.then(remeasure);
  })();

  /* ---------- Certificates: circular carousel ----------
     The certificate list lives in #certData in index.html. Tiles sit on a cylinder; drag, arrows, keys or tapping a side tile rotate it,
     and tapping / pressing Enter on the front tile opens the full certificate. */
  (function certificates() {
    const root = $('#certCarousel');
    const data = $$('#certData li').map(li => ({ ...li.dataset }));
    const n = data.length;
    const modal = $('#certificateModal'), modalImg = $('#certificateModalImage'), modalTitle = $('#certificateModalTitle');
    const RATIO = 1.5;                             // tile width / height
    const mk = (tag, cls, parent) => { const e = document.createElement(tag); e.className = `circular-carousel__${cls}`; if (parent) parent.append(e); return e; };

    const view = mk('div', 'view', root), stage = mk('div', 'stage', view), camera = mk('div', 'camera', stage), ring = mk('div', 'ring', camera);
    const tiles = data.map((d, i) => {
      const card = mk('div', 'card', ring), tile = mk('div', 'tile', card), frame = mk('div', 'frame', tile);
      const img = mk('img', 'photo', frame);
      img.src = d.src; img.alt = d.alt; img.draggable = false; img.decoding = 'async';
      img.addEventListener('load', () => { img.style.objectFit = Math.abs(img.naturalWidth / img.naturalHeight / RATIO - 1) > 0.12 ? 'contain' : 'cover'; });
      mk('div', 'shade', frame);
      tile.dataset.i = i;
      return { card, tile, frame, img };
    });

    const caption = mk('div', 'caption', root), count = mk('div', 'count', caption);
    function digits(parent) {
      const wrap = mk('span', 'digits', parent), reels = [];
      for (let k = 0; k < 2; k++) {
        const reel = mk('span', 'reel', mk('span', 'digit', wrap));
        for (let d = 0; d < 10; d++) reel.append(Object.assign(document.createElement('span'), { textContent: d }));
        reels.push(reel);
      }
      return reels;
    }
    const setNum = (reels, v) => String(v).padStart(2, '0').split('').forEach((c, k) => { reels[k].style.transform = `translateY(${-c}em)`; });
    const curReels = digits(count);
    mk('span', 'slash', count).textContent = '/';
    setNum(digits(count), n);
    const live = mk('div', 'live', root); live.setAttribute('aria-live', 'polite');
    let title = null;

    let tw, th, R, step = 360 / n, pxPer, pos = 0, target = 0, active = -1, raf = 0;
    let dragging = false, moved = false, startX = 0, startPos = 0, lastX = 0, lastT = 0, vel = 0;

    function measure() {
      const W = root.clientWidth, H = root.clientHeight;
      tw = Math.max(200, Math.min(W * (W < 560 ? 0.74 : 0.52), (H - 100) * RATIO, 470));
      th = tw / RATIO;
      R = (tw / 2) / Math.tan(Math.PI / n) * 1.1;
      pxPer = tw * 0.8;
      stage.style.inset = '0 0 96px 0';
      stage.style.perspective = `${Math.round(Math.max(900, R * 2.4))}px`;
      tiles.forEach((t, i) => {
        t.card.style.transform = `rotateY(${i * step}deg) translateZ(${R}px)`;
        Object.assign(t.tile.style, { width: `${tw}px`, height: `${th}px`, left: `${-tw / 2}px`, top: `${-th / 2}px` });
        t.frame.style.height = `${th}px`;
        t.img.style.width = `${tw}px`; t.img.style.height = `${th}px`;
        t.tile.style.borderRadius = t.frame.style.borderRadius = 'var(--cc-radius)';
      });
    }
    function setActive(a) {
      if (a === active) return;
      const first = active < 0;
      active = a;
      const d = data[a];
      const t = document.createElement('div'); t.className = 'circular-carousel__title';
      t.append(document.createTextNode(d.name));
      const sub = document.createElement('span'); sub.className = 'circular-carousel__subtitle'; sub.textContent = d.sub; t.append(sub);
      if (title) title.replaceWith(t); else caption.insertBefore(t, count);
      title = t;
      setNum(curReels, a + 1);
      if (!first) live.textContent = `${d.name}, ${a + 1} of ${n}`;
    }
    function render() {
      ring.style.transform = `translateZ(${-R}px) rotateY(${-pos * step}deg)`;
      tiles.forEach((t, i) => {
        let d = (((i - pos) % n) + n) % n; if (d > n / 2) d -= n;
        t.tile.style.setProperty('--cc-depth', Math.min(0.7, Math.abs(d) * 0.28).toFixed(3));
      });
      setActive((((Math.round(pos) % n) + n) % n));
    }
    function loop() {
      raf = 0;
      if (!dragging) {
        const diff = target - pos;
        if (reduceMotion || Math.abs(diff) < 0.0008) { pos = target; render(); return; }
        pos += diff * 0.11;
      }
      render();
      raf = requestAnimationFrame(loop);
    }
    const kick = () => { if (!raf) raf = requestAnimationFrame(loop); };
    const go = d => { target = Math.round(target) + d; kick(); };

    function openModal(i) {
      modalImg.src = data[i].src; modalImg.alt = data[i].title; modalTitle.textContent = data[i].title;
      modal.showModal();
    }
    $('#certificateClose').addEventListener('click', () => modal.close());
    modal.addEventListener('click', e => { if (e.target === modal) modal.close(); });

    root.addEventListener('pointerdown', e => {
      if (e.button > 0) return;
      dragging = true; moved = false; startX = lastX = e.clientX; startPos = pos; vel = 0; lastT = performance.now();
      root.setAttribute('data-dragging', '');
    });
    addEventListener('pointermove', e => {
      if (!dragging) return;
      if (Math.abs(e.clientX - startX) > 5) moved = true;
      const now = performance.now();
      if (now > lastT) vel = vel * 0.6 + ((e.clientX - lastX) / (now - lastT)) * 0.4;
      lastX = e.clientX; lastT = now;
      pos = startPos - (e.clientX - startX) / pxPer; target = pos;
      kick();
    });
    const endDrag = () => {
      if (!dragging) return;
      dragging = false; root.removeAttribute('data-dragging');
      target = Math.round(pos - (moved ? vel * 160 / pxPer : 0)); kick();
    };
    addEventListener('pointerup', endDrag);
    addEventListener('pointercancel', endDrag);
    root.addEventListener('click', e => {
      if (moved) return;
      const tile = e.target.closest('.circular-carousel__tile');
      if (!tile) return;
      const i = +tile.dataset.i;
      let d = (((i - pos) % n) + n) % n; if (d > n / 2) d -= n;
      if (Math.abs(d) < 0.5) openModal(i); else { target = Math.round(pos + d); kick(); }
    });
    root.addEventListener('keydown', e => {
      if (e.key === 'ArrowRight') { e.preventDefault(); go(1); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); go(-1); }
      else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openModal(active); }
    });
    $('#csNext').addEventListener('click', () => go(1));
    $('#csPrev').addEventListener('click', () => go(-1));
    addEventListener('resize', () => { measure(); render(); });

    measure();
    render();
    requestAnimationFrame(() => root.setAttribute('data-ready', ''));
  })();

  /* ---------- Pixel card effect (pricing cards) ----------
     Pixels grow outwards from the centre on hover / focus, shimmer, then shrink away on leave. Colours reuse the site's blues. */
  (function pixelCards() {
    if (reduceMotion) return;
    const COLORS = ['#bfdbfe', '#60a5fa', '#3b82f6'];
    const GAP = 6, SPEED = 0.035, FRAME = 1000 / 60;
    $$('.price-card').forEach(card => {
      const wrap = document.createElement('div');
      wrap.className = 'pixel-card-canvas';
      wrap.setAttribute('aria-hidden', 'true');
      const canvas = document.createElement('canvas');
      wrap.appendChild(canvas);
      card.insertBefore(wrap, card.firstChild);
      const ctx = canvas.getContext('2d');
      let pixels = [], raf = 0, last = 0, W = 0, H = 0;

      class Pixel {
        constructor(x, y, color, delay) {
          this.x = x; this.y = y; this.color = color; this.delay = delay;
          this.size = 0; this.maxSize = 0.5 + Math.random() * 1.5 + 0.5;
          this.speed = (Math.random() * 0.8 + 0.1) * SPEED * 60 / 60 * 28;
          this.counter = 0; this.shimmerDir = false; this.done = false;
        }
        draw() {
          const o = 5 - this.size * 0.5;
          ctx.fillStyle = this.color;
          ctx.globalAlpha = .75;
          ctx.fillRect(this.x + o, this.y + o, this.size, this.size);
          ctx.globalAlpha = 1;
        }
        appear() {
          if (this.counter <= this.delay) { this.counter += this.speed * 1.5; return; }
          if (this.size >= this.maxSize) this.shimmerDir = true;
          if (this.size <= 0.5) this.shimmerDir = false;
          this.size += this.shimmerDir ? -this.speed * 0.6 : this.speed * 0.6;
          this.draw();
        }
        disappear() {
          this.shimmerDir = false; this.counter = 0;
          if (this.size <= 0) { this.done = true; return; }
          this.size -= 0.1;
          this.draw();
        }
      }

      function build() {
        const r = card.getBoundingClientRect();
        W = Math.floor(r.width); H = Math.floor(r.height);
        const dpr = Math.min(devicePixelRatio || 1, 2);
        canvas.width = W * dpr; canvas.height = H * dpr;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        pixels = [];
        for (let x = 0; x < W; x += GAP) for (let y = 0; y < H; y += GAP) {
          const dx = x - W / 2, dy = y - H / 2;
          pixels.push(new Pixel(x, y, COLORS[Math.floor(Math.random() * COLORS.length)], Math.hypot(dx, dy) * 0.9));
        }
      }

      function run(mode) {
        cancelAnimationFrame(raf);
        const step = now => {
          raf = requestAnimationFrame(step);
          if (now - last < FRAME) return;
          last = now;
          ctx.clearRect(0, 0, W, H);
          pixels.forEach(p => p[mode]());
          if (pixels.every(p => p.done)) { cancelAnimationFrame(raf); ctx.clearRect(0, 0, W, H); }
        };
        raf = requestAnimationFrame(step);
      }

      const on = () => { if (!W) build(); pixels.forEach(p => { p.done = false; }); card.setAttribute('data-active', ''); run('appear'); };
      const off = () => { card.removeAttribute('data-active'); if (W) run('disappear'); };
      card.addEventListener('mouseenter', on);
      card.addEventListener('mouseleave', off);
      card.addEventListener('focusin', on);
      card.addEventListener('focusout', e => { if (!card.contains(e.relatedTarget)) off(); });
      addEventListener('resize', () => { W = 0; }, { passive: true });
    });
  })();

  $('#year').textContent = new Date().getFullYear();
});
