// Copyright (c) 2026 LA8OGA. All rights reserved.
document.documentElement.classList.add('js');
const $ = (q, r = document) => r.querySelector(q), $$ = (q, r = document) => [...r.querySelectorAll(q)];

// The 3D library and model (1.8 MB) are fetched only when the reader gets near them.
const stage = $('#stage'), note = $('#stage-note');
new IntersectionObserver((e, o) => {
  if (!e.some((x) => x.isIntersecting)) return;
  o.disconnect(); note.textContent = 'Loading the 3D model.';
  import('./viewer.js').catch(() => { note.textContent = 'The 3D view could not be loaded. The pictures below show every side.'; });
}, { rootMargin: '150px' }).observe(stage);

// Bars grow once, when they come into view.
const bars = $('.filters');
new IntersectionObserver((e, o) => { if (e.some((x) => x.isIntersecting)) { bars.classList.add('seen'); o.disconnect(); } }, { threshold: .3 }).observe(bars);

// Mark the place on the page in the two menus.
function follow(links) {
  const map = new Map(links.map((a) => [$(a.hash), a])), on = new Set();
  const io = new IntersectionObserver((es) => {
    es.forEach((e) => (e.isIntersecting ? on.add(e.target) : on.delete(e.target)));
    let hit = null; for (const s of map.keys()) if (on.has(s)) hit = s;
    map.forEach((a, s) => (s === hit ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')));
  }, { rootMargin: '-35% 0px -60% 0px' });
  map.forEach((_, s) => io.observe(s));
}
follow($$('.bar li a')); follow($$('aside li a'));

// Large pictures. Without this script the links open the picture itself.
const box = $('#box'), shots = $$('[data-shot]'), img = $('img', box), cap = $('figcaption', box); let at = 0;
function show(i) {
  at = (i + shots.length) % shots.length; const a = shots[at], n = img.cloneNode();
  n.src = a.href; n.alt = $('img', a).alt; $('img', box).replaceWith(n);
  cap.textContent = `${a.dataset.cap || $('.cap', a).textContent} (${at + 1} of ${shots.length})`;
}
shots.forEach((a, i) => a.addEventListener('click', (e) => {
  if (e.ctrlKey || e.metaKey || e.shiftKey || !box.showModal) return;
  e.preventDefault(); show(i); box.showModal(); document.documentElement.style.overflow = 'hidden';
}));
box.addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) { if (e.target === box || e.target.tagName === 'FIGURE') box.close(); return; }
  if (b.dataset.do === 'close') box.close(); else show(at + (b.dataset.do === 'next' ? 1 : -1));
});
box.addEventListener('keydown', (e) => { if (e.key === 'ArrowRight') show(at + 1); if (e.key === 'ArrowLeft') show(at - 1); });
box.addEventListener('close', () => { document.documentElement.style.overflow = ''; shots[at].focus(); });
let x0 = null;
box.addEventListener('pointerdown', (e) => { x0 = e.isPrimary && e.pointerType === 'touch' ? e.clientX : null; });
box.addEventListener('pointerup', (e) => { if (x0 !== null && Math.abs(e.clientX - x0) > 60) show(at + (e.clientX < x0 ? 1 : -1)); x0 = null; });
box.style.touchAction = 'pan-y pinch-zoom';
