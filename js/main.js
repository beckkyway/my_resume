/* Header: border on scroll, mobile menu */
function initHeader() {
  const top = document.querySelector('.top');
  const burger = document.getElementById('burger');
  const menu = document.getElementById('menu');

  const onScroll = () => top && top.classList.toggle('is-scrolled', window.scrollY > 8);
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  if (!burger || !menu) return;

  const setOpen = (open) => {
    burger.setAttribute('aria-expanded', String(open));
    burger.setAttribute('aria-label', open ? 'Закрыть меню' : 'Меню');
    menu.classList.toggle('is-open', open);
  };

  burger.addEventListener('click', () => {
    setOpen(burger.getAttribute('aria-expanded') !== 'true');
  });
  menu.querySelectorAll('a').forEach((a) => a.addEventListener('click', () => setOpen(false)));
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') setOpen(false);
  });
}

/* Timeline: the playhead sweeps to "now" once, when the timeline comes into view */
function initTimeline() {
  const tl = document.getElementById('timeline');
  if (!tl) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  if (!('IntersectionObserver' in window)) return;

  tl.classList.add('is-pending');
  const io = new IntersectionObserver((entries) => {
    if (!entries.some((e) => e.isIntersecting)) return;
    io.disconnect();
    tl.classList.remove('is-pending');
    tl.classList.add('is-playing');
  }, { threshold: 0.5 });
  io.observe(tl);
}

document.addEventListener('DOMContentLoaded', () => {
  initHeader();
  initTimeline();
});
