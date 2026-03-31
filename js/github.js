/* ═══════════════════════════════════════════════
   GITHUB API — fetch repos, cache, render, filter
═══════════════════════════════════════════════ */
const GITHUB_USERNAME = 'beckkyway';
const PINNED_REPOS = [
  'wishlist-app_ios',
  '-carousel_mvp-task',
  'mvp--cover-letter',
  'bot-rekruter-testovoe',
  'map-resume-task',
  'browse-agent-task',
];

const CACHE_KEY      = 'gh_repos_v1';
const CACHE_TIME_KEY = 'gh_repos_time_v1';
const CACHE_TTL      = 3_600_000; // 1 hour in ms

// GitHub language → hex color (subset of github-linguist)
const LANG_COLORS = {
  JavaScript:        '#f1e05a',
  TypeScript:        '#2b7489',
  Python:            '#3572A5',
  HTML:              '#e34c26',
  CSS:               '#563d7c',
  SCSS:              '#c6538c',
  'Jupyter Notebook':'#DA5B0B',
  Shell:             '#89e051',
  Go:                '#00ADD8',
  Rust:              '#dea584',
  Swift:             '#F05138',
  Kotlin:            '#A97BFF',
  Dart:              '#00B4AB',
  PHP:               '#4F5D95',
  Ruby:              '#701516',
  Java:              '#b07219',
  'C#':              '#178600',
  'C++':             '#f34b7d',
  C:                 '#555555',
  Vue:               '#41b883',
  Svelte:            '#ff3e00',
  Astro:             '#ff5a03',
};

// Fallback descriptions for repos that have none on GitHub
const REPO_DESCRIPTIONS = {
  'wishlist-app_ios':        'iOS-приложение для вишлистов: групповые сборы, монетная экономика, AI-помощник по подаркам через OpenRouter. React Native + Express.js + PostgreSQL.',
  '-carousel_mvp-task':      'MVP тестовое задание: карусель-компонент с анимацией и адаптивной вёрсткой.',
  'mvp--cover-letter':       'AI-генератор сопроводительных писем: анализирует вакансию и резюме, генерирует персонализированный текст через LLM.',
  'bot-rekruter-testovoe':   'Telegram-бот рекрутер — тестовое задание. Многошаговые сценарии, сбор данных кандидата, хранение в таблице.',
  'map-resume-task':         'Интерактивная карта резюме — тестовое задание. Визуализация опыта и навыков на карте.',
  'browse-agent-task':       'Browse-агент для автоматического парсинга и анализа веб-страниц через LLM-инструменты.',
};

let allCards    = [];
let activeFilter = 'all';

/* ─────────────────────────────────────────────
   Main entry point
───────────────────────────────────────────── */
async function loadGitHubRepos() {
  const grid = document.getElementById('github-grid');
  if (!grid) return;

  // Try session cache first
  try {
    const cached   = sessionStorage.getItem(CACHE_KEY);
    const cachedAt = Number(sessionStorage.getItem(CACHE_TIME_KEY));
    if (cached && Date.now() - cachedAt < CACHE_TTL) {
      renderRepos(JSON.parse(cached));
      return;
    }
  } catch (_) { /* sessionStorage unavailable */ }

  // Fetch specific repos in parallel
  try {
    const responses = await Promise.all(
      PINNED_REPOS.map((name) =>
        fetch(`https://api.github.com/repos/${GITHUB_USERNAME}/${name}`)
      )
    );
    const repos = await Promise.all(
      responses.map((r) => (r.ok ? r.json() : null))
    );
    const filtered = repos.filter(Boolean);

    // Persist to cache
    try {
      sessionStorage.setItem(CACHE_KEY,      JSON.stringify(filtered));
      sessionStorage.setItem(CACHE_TIME_KEY, String(Date.now()));
    } catch (_) {}

    renderRepos(filtered);
  } catch (err) {
    console.warn('GitHub fetch failed:', err);
    grid.innerHTML =
      '<p class="error">Не удалось загрузить репозитории. Зайдите на <a href="https://github.com/beckkyway" style="color:var(--accent)">github.com/beckkyway</a> напрямую.</p>';
  }
}

/* ─────────────────────────────────────────────
   Render repo cards
───────────────────────────────────────────── */
function renderRepos(repos) {
  const grid      = document.getElementById('github-grid');
  const filterBar = document.getElementById('filter-bar');
  if (!grid) return;

  // Clear loading placeholder
  grid.innerHTML = '';
  allCards = [];

  if (!repos.length) {
    grid.innerHTML = '<p class="error">Репозитории не найдены.</p>';
    return;
  }

  // Collect unique languages for filter buttons
  const langs = [...new Set(repos.map((r) => r.language).filter(Boolean))];

  if (filterBar) {
    langs.forEach((lang) => {
      const btn = document.createElement('button');
      btn.className    = 'filter-btn';
      btn.dataset.lang = lang;
      btn.textContent  = lang;
      btn.addEventListener('click', () => setFilter(lang));
      filterBar.appendChild(btn);
    });

    // Wire up the "Все" button
    const allBtn = filterBar.querySelector('[data-lang="all"]');
    if (allBtn) allBtn.addEventListener('click', () => setFilter('all'));
  }

  // Intersection Observer for card fade-in
  const cardObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('visible');
          cardObserver.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.1 }
  );

  // Create cards
  repos.forEach((repo) => {
    const card = createCard(repo);
    grid.appendChild(card);
    allCards.push(card);
    cardObserver.observe(card);
  });
}

/* ─────────────────────────────────────────────
   Build a single repo card element
───────────────────────────────────────────── */
function createCard(repo) {
  const card       = document.createElement('div');
  card.className   = 'gh-card';
  card.dataset.lang = repo.language || '';
  card.setAttribute('data-animate', '');

  const color = LANG_COLORS[repo.language] || '#8888aa';
  const demo  = repo.homepage && !repo.homepage.includes('github.com') ? repo.homepage : null;
  const description = repo.description || REPO_DESCRIPTIONS[repo.name] || '';

  const langHtml = repo.language
    ? `<span class="gh-lang">
         <span class="gh-lang-dot" style="background:${color}"></span>
         ${escapeHtml(repo.language)}
       </span>`
    : '';

  const starsHtml = repo.stargazers_count
    ? `<span class="gh-stat">&#9733; ${repo.stargazers_count}</span>`
    : '';

  const forksHtml = repo.forks_count
    ? `<span class="gh-stat">&#x2442; ${repo.forks_count}</span>`
    : '';

  const demoHtml = demo
    ? `<a href="${escapeHtml(demo)}" target="_blank" rel="noopener noreferrer" class="gh-link">Demo ↗</a>`
    : '';

  card.innerHTML = `
    <div class="gh-card-title">${escapeHtml(repo.name)}</div>
    <div class="gh-card-desc">${escapeHtml(description)}</div>
    <div class="gh-card-meta">
      ${langHtml}
      ${starsHtml}
      ${forksHtml}
    </div>
    <div class="gh-card-links">
      <a href="${escapeHtml(repo.html_url)}" target="_blank" rel="noopener noreferrer" class="gh-link">Code ↗</a>
      ${demoHtml}
    </div>
  `;

  return card;
}

/* ─────────────────────────────────────────────
   Filter by language
───────────────────────────────────────────── */
function setFilter(lang) {
  activeFilter = lang;

  document.querySelectorAll('.filter-btn').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.lang === lang);
  });

  allCards.forEach((card) => {
    const match = lang === 'all' || card.dataset.lang === lang;
    card.style.display = match ? '' : 'none';
  });
}

/* ─────────────────────────────────────────────
   Utility: escape HTML entities
───────────────────────────────────────────── */
function escapeHtml(str) {
  return String(str)
    .replace(/&/g,  '&amp;')
    .replace(/</g,  '&lt;')
    .replace(/>/g,  '&gt;')
    .replace(/"/g,  '&quot;')
    .replace(/'/g,  '&#039;');
}

/* ─────────────────────────────────────────────
   Init
───────────────────────────────────────────── */
document.addEventListener('DOMContentLoaded', loadGitHubRepos);
