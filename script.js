const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---------- Mobile menu ----------
const toggle = document.querySelector('.nav-toggle');
const nav = document.querySelector('.main-nav');
toggle.addEventListener('click', () => {
  const open = nav.classList.toggle('open');
  toggle.setAttribute('aria-expanded', open);
});
nav.querySelectorAll('a').forEach(a => a.addEventListener('click', () => {
  nav.classList.remove('open');
  toggle.setAttribute('aria-expanded', false);
}));

// ---------- Hero: split title into words, start entrance ----------
document.querySelectorAll('.hero-title').forEach(title => {
  const em = title.querySelector('em');
  const rosy = em ? em.outerHTML : '';
  const plain = title.textContent.replace(em ? em.textContent : '', '').trim().split(/\s+/);
  title.innerHTML = plain.map(w => `<span class="w">${w}</span>`).join(' ') + (rosy ? ` <span class="w">${rosy}</span>` : '');
});
requestAnimationFrame(() => document.body.classList.add('loaded'));

// ---------- Bubbles ----------
function addBubbles(host, count, maxLeft = 100) {
  if (!host || reduce) return;
  const box = document.createElement('div');
  box.className = 'bubbles';
  box.setAttribute('aria-hidden', 'true');
  for (let i = 0; i < count; i++) {
    const b = document.createElement('span');
    b.className = 'bubble';
    const size = 10 + Math.random() * 46;
    b.style.cssText = `width:${size}px;height:${size}px;left:${Math.random() * maxLeft}%;` +
      `--t:${12 + Math.random() * 14}s;--delay:${-Math.random() * 20}s;` +
      `--dx:${(Math.random() - .5) * 120}px;--o:${.45 + Math.random() * .45}`;
    box.appendChild(b);
  }
  host.appendChild(box);
}
addBubbles(document.querySelector('.hero'), 12, 55);
addBubbles(document.querySelector('.mechanism'), 10);
addBubbles(document.querySelector('.cta'), 8);

// ---------- Reveal setup: directions + stagger ----------
const mark = (sel, cls) => document.querySelectorAll(sel).forEach(el => el.classList.add('reveal', ...cls.split(' ').filter(Boolean)));
mark('.about-text', 'from-right');
mark('.mech-text', 'from-left');
mark('.specs-media', 'from-left');
mark('.specs-text', 'from-right');
mark('.ingredient', 'zoom');
mark('.cta-inner', 'zoom');
const stagger = (sel, step) => document.querySelectorAll(sel).forEach((el, i) => el.style.setProperty('--d', `${i * step}ms`));
stagger('.benefit', 140);
stagger('.ingredient', 180);
stagger('.spec-table tr', 120);
document.querySelectorAll('.ingredient').forEach((el, i) => el.style.setProperty('--fd', `${i * -1.4}s`));

// Benefit icons: normalise path length so the "draw" animation works for every shape
document.querySelectorAll('.benefit svg path, .benefit svg circle').forEach(p => p.setAttribute('pathLength', '1'));

const io = new IntersectionObserver(entries => entries.forEach(e => {
  if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
}), { threshold: 0.18, rootMargin: '0px 0px -40px 0px' });
document.querySelectorAll('.reveal').forEach(el => io.observe(el));

// ---------- Count-up numbers in the spec table ----------
document.querySelectorAll('.spec-table td').forEach(td => {
  const m = td.textContent.match(/^(\d+)(.*)$/);
  if (!m || reduce) return;
  const end = +m[1], rest = m[2];
  const run = () => {
    const t0 = performance.now(), dur = 1400;
    const step = now => {
      const k = Math.min(1, (now - t0) / dur), eased = 1 - Math.pow(1 - k, 3);
      td.textContent = Math.round(end * eased) + rest;
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };
  const o = new IntersectionObserver(([e]) => { if (e.isIntersecting) { run(); o.disconnect(); } }, { threshold: 0.6 });
  o.observe(td);
});

// ---------- Accordion: smooth height, one open at a time ----------
const items = [...document.querySelectorAll('.acc-item')];
function animateItem(d, open) {
  const body = d.querySelector('.acc-body');
  if (reduce) { d.open = open; return; }
  if (open) {
    d.open = true;
    const h = body.scrollHeight;
    body.animate([{ height: '0px', opacity: 0 }, { height: h + 'px', opacity: 1 }], { duration: 450, easing: 'cubic-bezier(.2,.7,.2,1)' });
  } else {
    const h = body.scrollHeight;
    const a = body.animate([{ height: h + 'px', opacity: 1 }, { height: '0px', opacity: 0 }], { duration: 350, easing: 'ease-in', fill: 'forwards' });
    a.onfinish = () => { d.open = false; a.cancel(); };
  }
}
items.forEach(d => d.querySelector('summary').addEventListener('click', e => {
  e.preventDefault();
  const willOpen = !d.open;
  items.forEach(o => { if (o !== d && o.open) animateItem(o, false); });
  animateItem(d, willOpen);
}));

// ---------- Hero carousel ----------
(() => {
  const hero = document.querySelector('.hero');
  const track = hero && hero.querySelector('.slides');
  if (!track) return;
  const slides = [...track.querySelectorAll('.slide')];
  const dots = [...hero.querySelectorAll('.dot')];
  const INTERVAL = 6000;
  let index = 0, timer = null, paused = false;
  hero.style.setProperty('--interval', INTERVAL + 'ms');

  function go(i) {
    const next = (i + slides.length) % slides.length;
    if (next === index) return;
    slides.forEach((s, j) => {
      const on = j === next;
      s.classList.toggle('is-active', on);
      s.setAttribute('aria-hidden', on ? 'false' : 'true');
      s.querySelectorAll('a, button').forEach(el => on ? el.removeAttribute('tabindex') : el.setAttribute('tabindex', '-1'));
    });
    dots.forEach((d, j) => {
      d.classList.toggle('on', j === next);
      d.setAttribute('aria-selected', j === next);
      // restart the progress fill
      const fill = d.querySelector('i');
      if (fill && j === next) { fill.style.animation = 'none'; fill.offsetWidth; fill.style.animation = ''; }
    });
    index = next;
    restart();
  }

  function restart() {
    clearTimeout(timer);
    if (reduce || paused) return;
    timer = setTimeout(() => go(index + 1), INTERVAL);
  }
  function setPaused(p) {
    paused = p;
    hero.classList.toggle('paused', p);
    if (p) clearTimeout(timer); else restart();
  }

  if (!reduce) hero.classList.add('autoplay');
  dots.forEach((d, i) => d.addEventListener('click', () => go(i)));
  hero.querySelector('.hero-arrow.prev').addEventListener('click', () => go(index - 1));
  hero.querySelector('.hero-arrow.next').addEventListener('click', () => go(index + 1));

  // Pause on hover / keyboard focus, and when the tab is hidden or the hero is off-screen
  hero.addEventListener('mouseenter', () => setPaused(true));
  hero.addEventListener('mouseleave', () => setPaused(false));
  hero.addEventListener('focusin', () => setPaused(true));
  hero.addEventListener('focusout', e => { if (!hero.contains(e.relatedTarget)) setPaused(false); });
  document.addEventListener('visibilitychange', () => setPaused(document.hidden));
  new IntersectionObserver(([e]) => setPaused(!e.isIntersecting), { threshold: 0.2 }).observe(hero);

  // Keyboard arrows when focus is inside the hero
  hero.addEventListener('keydown', e => {
    if (e.key === 'ArrowLeft') { e.preventDefault(); go(index - 1); }
    if (e.key === 'ArrowRight') { e.preventDefault(); go(index + 1); }
  });

  // Swipe (touch + mouse drag)
  let startX = 0, startY = 0, tracking = false;
  track.addEventListener('pointerdown', e => {
    if (e.target.closest('a, button')) return;
    tracking = true; startX = e.clientX; startY = e.clientY;
  });
  addEventListener('pointerup', e => {
    if (!tracking) return;
    tracking = false;
    const dx = e.clientX - startX, dy = e.clientY - startY;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) go(index + (dx < 0 ? 1 : -1));
  });
  track.addEventListener('pointercancel', () => { tracking = false; });
  track.style.touchAction = 'pan-y';

  restart();
})();

// ---------- Scroll: progress bar, header, active link, parallax ----------
const header = document.querySelector('.site-header');
const progress = document.createElement('div');
progress.className = 'progress';
document.body.prepend(progress);

const links = [...nav.querySelectorAll('a[href^="#"]:not(.btn)')].filter(a => a.getAttribute('href').length > 1);
const sections = links.map(a => document.querySelector(a.getAttribute('href'))).filter(Boolean);

const parallax = [
  ...[...document.querySelectorAll('.hero .hero-text')].map(el => [el, 0.35, 'hero']),
  [document.querySelector('.about-media img'), 0.08],
  [document.querySelector('.mech-media img'), 0.08],
].filter(p => p[0]);
const desktop = matchMedia('(min-width: 981px)');

let ticking = false;
function onScroll() {
  ticking = false;
  const y = scrollY, vh = innerHeight;
  const max = document.documentElement.scrollHeight - vh;
  progress.style.transform = `scaleX(${max > 0 ? y / max : 0})`;
  header.classList.toggle('scrolled', y > 10);

  let current = links[0];
  sections.forEach((s, i) => { if (s.offsetTop <= y + 120) current = links[i]; });
  links.forEach(a => a.classList.toggle('active', a === current));

  if (reduce || !desktop.matches) {
    // clear any parallax styles left over from a wider viewport
    parallax.forEach(([el]) => { el.style.transform = ''; el.style.opacity = ''; });
    return;
  }
  parallax.forEach(([el, speed, kind]) => {
    if (kind === 'hero') {
      if (y < vh) { el.style.transform = `translate3d(0, ${y * speed}px, 0)`; el.style.opacity = Math.max(0.15, 1 - y / vh); }
      return;
    }
    const r = el.parentElement.getBoundingClientRect();
    if (r.bottom < 0 || r.top > vh) return;
    const lim = r.height * 0.055;
    const offset = Math.max(-lim, Math.min(lim, (r.top + r.height / 2 - vh / 2) * -speed));
    el.style.transform = `translate3d(0, ${offset}px, 0) scale(1.12)`;
  });
}
addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
addEventListener('resize', onScroll);
onScroll();
