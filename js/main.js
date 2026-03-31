/* ═══════════════════════════════════════════════
   TYPEWRITER
═══════════════════════════════════════════════ */
function initTypewriter() {
  const el = document.getElementById('typewriter');
  if (!el) return;

  const titles = [
    'AI / Automation Developer',
    'LLM & RAG Builder',
    'n8n Workflow Engineer',
    'Vibe Coder',
  ];

  let titleIndex = 0;
  let charIndex = 0;
  let isDeleting = false;

  function type() {
    const current = titles[titleIndex];

    if (isDeleting) {
      el.textContent = current.slice(0, --charIndex);
    } else {
      el.textContent = current.slice(0, ++charIndex);
    }

    let delay = isDeleting ? 45 : 95;

    if (!isDeleting && charIndex === current.length) {
      delay = 2400;
      isDeleting = true;
    } else if (isDeleting && charIndex === 0) {
      isDeleting = false;
      titleIndex = (titleIndex + 1) % titles.length;
      delay = 450;
    }

    setTimeout(type, delay);
  }

  // Start after a brief pause for page load feel
  setTimeout(type, 700);
}

/* ═══════════════════════════════════════════════
   SCROLL ANIMATIONS — Intersection Observer
═══════════════════════════════════════════════ */
function initScrollAnimations() {
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('visible');
          observer.unobserve(entry.target); // fire once
        }
      });
    },
    { threshold: 0.12, rootMargin: '0px 0px -40px 0px' }
  );

  document.querySelectorAll('[data-animate]').forEach((el) => observer.observe(el));
}

/* ═══════════════════════════════════════════════
   NAV — scroll state + mobile menu
═══════════════════════════════════════════════ */
function initNav() {
  const nav    = document.getElementById('nav');
  const burger = document.getElementById('nav-burger');
  const links  = document.getElementById('nav-links');
  if (!nav || !burger || !links) return;

  // Scrolled state + hide scroll arrow
  const arrow = document.getElementById('scroll-arrow');
  const onScroll = () => {
    nav.classList.toggle('scrolled', window.scrollY > 40);
    if (arrow) arrow.classList.toggle('hidden', window.scrollY > 80);
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll(); // init on load

  // Mobile toggle
  burger.addEventListener('click', () => {
    const isOpen = burger.classList.toggle('open');
    links.classList.toggle('open', isOpen);
    burger.setAttribute('aria-expanded', String(isOpen));
    document.body.style.overflow = isOpen ? 'hidden' : '';
  });

  // Close on link click
  links.querySelectorAll('a').forEach((a) => {
    a.addEventListener('click', () => {
      burger.classList.remove('open');
      links.classList.remove('open');
      burger.setAttribute('aria-expanded', 'false');
      document.body.style.overflow = '';
    });
  });
}

/* ═══════════════════════════════════════════════
   SNAKE LINE — SVG path drawn on scroll
═══════════════════════════════════════════════ */
function initSnakeLine() {
  const svg  = document.getElementById('snake-svg');
  const path = document.getElementById('snake-path');
  if (!svg || !path) return;

  // Respect reduced-motion preference
  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (prefersReduced) {
    path.style.strokeDashoffset = '0';
    return;
  }

  let totalLength = 0;

  function getDocHeight() {
    return Math.max(
      document.body.scrollHeight,
      document.documentElement.scrollHeight,
      document.body.offsetHeight,
      document.documentElement.offsetHeight
    );
  }

  function buildPath() {
    const W    = window.innerWidth;
    const docH = getDocHeight();

    svg.setAttribute('height', docH);

    const sections = Array.from(document.querySelectorAll('section[id]'));

    // Alternate lateral positions: left 18% ↔ right 82%
    const sides = [0.18, 0.82];

    // Anchor points: start at top, one per section midpoint, end at bottom
    const anchors = [{ x: W * 0.5, y: 80 }];

    sections.forEach((sec, i) => {
      const midY = sec.offsetTop + sec.offsetHeight * 0.42;
      anchors.push({ x: W * sides[i % 2], y: midY });
    });

    anchors.push({ x: W * 0.5, y: docH - 60 });

    // Build SVG cubic bezier path — S-curves between anchors
    let d = `M ${f(anchors[0].x)} ${f(anchors[0].y)}`;

    for (let i = 1; i < anchors.length; i++) {
      const p   = anchors[i - 1];
      const c   = anchors[i];
      const mid = f((p.y + c.y) / 2);
      d += ` C ${f(p.x)},${mid} ${f(c.x)},${mid} ${f(c.x)},${f(c.y)}`;
    }

    path.setAttribute('d', d);

    const len = path.getTotalLength();
    return len > 0 ? len : 10000; // fallback if SVG not rendered yet
  }

  function updateOffset() {
    if (!totalLength) return;
    const maxScroll = getDocHeight() - window.innerHeight;
    if (maxScroll <= 0) return;
    const progress = Math.min(1, Math.max(0, window.scrollY / maxScroll));
    path.style.strokeDashoffset = totalLength * (1 - progress);
  }

  function init() {
    totalLength = buildPath();
    path.style.strokeDasharray  = totalLength;
    path.style.strokeDashoffset = totalLength;
    updateOffset();
  }

  init();

  // Scroll — rAF throttled
  let ticking = false;
  window.addEventListener(
    'scroll',
    () => {
      if (!ticking) {
        requestAnimationFrame(() => {
          updateOffset();
          ticking = false;
        });
        ticking = true;
      }
    },
    { passive: true }
  );

  // Resize — debounced rebuild
  let resizeTimer;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      totalLength = buildPath();
      path.style.strokeDasharray = totalLength;
      updateOffset();
    }, 150);
  });
}

/* ═══════════════════════════════════════════════
   HELPER
═══════════════════════════════════════════════ */
// Round to 1 decimal for cleaner SVG path strings
function f(n) { return Math.round(n * 10) / 10; }

/* ═══════════════════════════════════════════════
   INIT
═══════════════════════════════════════════════ */
document.addEventListener('DOMContentLoaded', () => {
  initNav();
  initTypewriter();
  initScrollAnimations();

  // Give the browser one frame to finish layout before measuring sections
  requestAnimationFrame(() => {
    setTimeout(initSnakeLine, 80);
  });
});
