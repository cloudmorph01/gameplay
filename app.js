/* PUPU PLAYVERSE — UI Controller, 3D Tilt, Top Game Sites, Link Vault & Live API */

(function () {
  'use strict';

  const toastEl = document.getElementById('toast');
  let toastTimer = null;
  function showToast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2600);
  }

  /* ---- 3D Tilt Helper ---- */
  function attachTilt(el, maxDeg) {
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width;
      const py = (e.clientY - r.top) / r.height;
      const rx = (0.5 - py) * maxDeg;
      const ry = (px - 0.5) * maxDeg;
      el.style.transform = `perspective(950px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) translateY(-5px)`;
    });
    el.addEventListener('pointerleave', () => { el.style.transform = ''; });
  }

  document.querySelectorAll('.tilt-card').forEach((card) => {
    attachTilt(card, 10);
    card.addEventListener('click', () => {
      if (card.dataset.openGame) openGameModal(card.dataset.openGame);
      if (card.dataset.scroll) {
        const target = document.querySelector(card.dataset.scroll);
        if (target) target.scrollIntoView({ behavior: 'smooth' });
      }
    });
  });

  /* ---- Render 8 Instant Games (incl. 3 Funny Pupu Photo Games!) ---- */
  const miniGrid = document.getElementById('miniGamesGrid');
  function renderMiniGames() {
    const games = window.PLAYVERSE_GAMES || [];
    miniGrid.innerHTML = games.map((g) => `
      <button class="mini-card ${g.funny ? 'funny-card' : ''}" data-play="${g.id}" style="--card-accent:${g.accent}">
        <div class="mini-top-row">
          <div class="mini-icon">${g.photo ? `<img src="${g.photo}" alt="${g.title}">` : g.icon}</div>
          ${g.funny ? '<span class="funny-tag">🤣 Funny</span>' : ''}
        </div>
        <h3>${g.title}</h3>
        <p>${g.desc}</p>
        <div class="mini-meta">
          <span>BEST: ${window.PV_ARCADE.getBest(g.id)}</span>
          <span>▶ PLAY</span>
        </div>
      </button>
    `).join('');
    miniGrid.querySelectorAll('.mini-card').forEach((c) => attachTilt(c, 8));
  }
  renderMiniGames();

  /* ---- Top Online Gaming Sites Hub ---- */
  const TOP_SITES = [
    { name: 'Poki.com',       sub: 'Free browser games',   emoji: '🎮', bg: 'linear-gradient(135deg,#00f0ff,#0d47a1)', url: 'https://poki.com/' },
    { name: 'CrazyGames',     sub: '3D action & racing',   emoji: '🔥', bg: 'linear-gradient(135deg,#a855f7,#4c1d95)', url: 'https://www.crazygames.com/' },
    { name: 'Y8.com',         sub: 'Arcade & multiplayer', emoji: '🚀', bg: 'linear-gradient(135deg,#ff3cac,#880e4f)', url: 'https://www.y8.com/' },
    { name: 'Coolmath Games', sub: 'Brain & puzzle fun',   emoji: '🧠', bg: 'linear-gradient(135deg,#ffcb47,#e65100)', url: 'https://www.coolmathgames.com/' },
    { name: 'KBH Games',      sub: 'Retro & rhythm hits',  emoji: '⚡', bg: 'linear-gradient(135deg,#3dff9b,#065f46)', url: 'https://kbhgames.com/' },
    { name: 'SilverGames',    sub: 'Car & stunt classics', emoji: '🏎️', bg: 'linear-gradient(135deg,#38bdf8,#1e3a8a)', url: 'https://www.silvergames.com/' },
    { name: 'Itch.io Web',    sub: 'Indie 3D web games',   emoji: '✨', bg: 'linear-gradient(135deg,#fb7185,#7f1d1d)', url: 'https://itch.io/games/platform-web' },
    { name: 'YouTube Gaming', sub: 'Watch gameplay videos',emoji: '🎬', bg: 'linear-gradient(135deg,#ef4444,#450a0a)', url: 'https://www.youtube.com/gaming' }
  ];
  document.getElementById('topSitesGrid').innerHTML = TOP_SITES.map((s) => `
    <a class="site-card" href="${s.url}" target="_blank" rel="noopener noreferrer">
      <div class="site-emoji" style="background:${s.bg}">${s.emoji}</div>
      <div>
        <strong>${s.name} ↗</strong>
        <span>${s.sub}</span>
      </div>
    </a>
  `).join('');

  /* ---- Game Modal (Canvas + 3D Flip Memory Board) ---- */
  const modal = document.getElementById('gameModal');
  const modalTitle = document.getElementById('modalTitle');
  const modalScore = document.getElementById('modalScore');
  const gameHelp = document.getElementById('gameHelpText');
  const gameCanvas = document.getElementById('gameCanvas');
  const memoryBoard = document.getElementById('memoryBoard');
  const touchPad = document.getElementById('touchPad');
  let activeGameId = 'bonk';

  function openGameModal(id) {
    const g = (window.PLAYVERSE_GAMES || []).find((x) => x.id === id) || window.PLAYVERSE_GAMES[0];
    if (!g) return;
    activeGameId = g.id;
    modalTitle.textContent = g.icon + ' ' + g.title;
    gameHelp.textContent = g.help;
    touchPad.style.display = (g.id === 'memory' || g.id === 'bonk' || g.id === 'aim') ? 'none' : 'flex';
    modal.classList.add('open');
    window.PV_ARCADE.startGame(g.id, gameCanvas, memoryBoard, (score, best) => {
      modalScore.textContent = `Score: ${score} · Best: ${best}`;
    });
  }

  function closeGameModal() {
    modal.classList.remove('open');
    window.PV_ARCADE.stopCurrentGame();
    renderMiniGames();
  }

  miniGrid.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-play]');
    if (btn) openGameModal(btn.dataset.play);
  });

  document.getElementById('heroFunnyBtn').addEventListener('click', () => openGameModal('bonk'));
  document.getElementById('heroPlayBtn').addEventListener('click', () => openGameModal('runner'));
  document.getElementById('closeModalBtn').addEventListener('click', closeGameModal);
  document.getElementById('restartGameBtn').addEventListener('click', () => openGameModal(activeGameId));
  modal.addEventListener('click', (e) => { if (e.target === modal) closeGameModal(); });
  window.addEventListener('keydown', (e) => { if (e.key === 'Escape' && modal.classList.contains('open')) closeGameModal(); });

  touchPad.addEventListener('pointerdown', (e) => {
    const btn = e.target.closest('[data-dir]');
    if (btn && window._pvTouch) window._pvTouch(btn.dataset.dir);
  });

  /* ---- Phone & Online Game Link Vault ---- */
  const STORAGE_KEY = 'playverse_saved_games_v1';
  const DEFAULT_SAVED = [
    { id: 'starter-1', name: 'Subway Surfers (Poki)', url: 'https://poki.com/en/g/subway-surfers', cat: 'Gaming Site', cover: 'assets/arcade-photo-1.jpg' },
    { id: 'starter-2', name: 'CrazyGames 3D Racing', url: 'https://www.crazygames.com/t/racing', cat: 'Gaming Site', cover: 'assets/arcade-photo-2.jpg' }
  ];

  function loadSaved() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch (_) {}
    return DEFAULT_SAVED.slice();
  }

  function saveList(list) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
    } catch (_) {
      showToast('Storage full — try using a smaller photo.');
    }
  }

  let savedGames = loadSaved();
  let selectedCover = 'assets/arcade-photo-2.jpg';

  const savedGrid = document.getElementById('savedGamesGrid');
  const vaultCountStat = document.getElementById('vaultCountStat');

  function escHtml(s) {
    return String(s).replace(/[&<>"']/g, (ch) => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[ch]));
  }

  function renderSaved() {
    vaultCountStat.textContent = String(savedGames.length);
    if (!savedGames.length) {
      savedGrid.innerHTML = '<div class="glass-panel" style="grid-column:1/-1;text-align:center;color:#a4b2d3">No saved links yet. Paste your first phone game or site link on the left!</div>';
      return;
    }
    savedGrid.innerHTML = savedGames.map((g) => `
      <article class="saved-card">
        <div class="saved-cover">
          <img src="${escHtml(g.cover)}" alt="${escHtml(g.name)}">
          <span class="saved-cat">${escHtml(g.cat)}</span>
        </div>
        <div class="saved-body">
          <h4>${escHtml(g.name)}</h4>
          <div class="saved-url" title="${escHtml(g.url)}">${escHtml(g.url)}</div>
          <div class="saved-actions">
            <a class="mini-btn play" href="${escHtml(g.url)}" target="_blank" rel="noopener noreferrer">▶ Open / Play</a>
            <button class="mini-btn" data-copy-url="${escHtml(g.url)}" title="Copy link">📋</button>
            <button class="mini-btn del" data-del-id="${escHtml(g.id)}" title="Delete">✕</button>
          </div>
        </div>
      </article>
    `).join('');
  }
  renderSaved();

  const coverPicker = document.getElementById('coverPicker');
  coverPicker.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-cover]');
    if (!btn) return;
    selectedCover = btn.dataset.cover;
    coverPicker.querySelectorAll('.cover-opt').forEach((b) => b.classList.toggle('active', b === btn));
  });

  document.getElementById('coverUploadInput').addEventListener('change', (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        selectedCover = reader.result;
        coverPicker.querySelectorAll('.cover-opt').forEach((b) => b.classList.remove('active'));
        showToast('Custom photo selected!');
      }
    };
    reader.readAsDataURL(file);
  });

  document.getElementById('addGameForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const nameEl = document.getElementById('gameNameInput');
    const urlEl = document.getElementById('gameUrlInput');
    const catEl = document.getElementById('gameCatInput');
    const name = nameEl.value.trim();
    const url = urlEl.value.trim();
    if (!name || !url) return;
    if (!/^https?:\/\//i.test(url)) {
      showToast('Please paste a full link starting with https://');
      return;
    }
    savedGames.unshift({ id: 'g_' + Date.now(), name, url, cat: catEl.value, cover: selectedCover });
    saveList(savedGames);
    renderSaved();
    nameEl.value = '';
    urlEl.value = '';
    showToast(`Saved "${name}" to Pupu PlayVerse!`);
  });

  savedGrid.addEventListener('click', (e) => {
    const del = e.target.closest('[data-del-id]');
    if (del) {
      savedGames = savedGames.filter((g) => g.id !== del.dataset.delId);
      saveList(savedGames);
      renderSaved();
      showToast('Game link removed');
      return;
    }
    const copy = e.target.closest('[data-copy-url]');
    if (copy) {
      if (navigator.clipboard) navigator.clipboard.writeText(copy.dataset.copyUrl).catch(() => {});
      showToast('Link copied!');
    }
  });

  /* ---- Poki & Other Sites Curated Catalog + Live FreeToGame API ---- */
  const CURATED_GAMES = [
    { title: 'Subway Surfers', genre: 'Arcade', desc: 'World-famous endless train runner on Poki.', url: 'https://poki.com/en/g/subway-surfers', video: 'https://www.youtube.com/results?search_query=Subway+Surfers+gameplay', icon: '🏃', bg: 'linear-gradient(135deg,#00f0ff,#1b2460)' },
    { title: 'Moto X3M', genre: 'Racing', desc: 'Insane stunt dirt-bike racing across obstacle tracks.', url: 'https://poki.com/en/g/moto-x3m', video: 'https://www.youtube.com/results?search_query=Moto+X3M+gameplay', icon: '🏍️', bg: 'linear-gradient(135deg,#ff3cac,#3f134f)' },
    { title: 'Smash Karts', genre: 'Action', desc: '3D multiplayer kart battle arena with rockets.', url: 'https://poki.com/en/g/smash-karts', video: 'https://www.youtube.com/results?search_query=Smash+Karts+gameplay', icon: '🏎️', bg: 'linear-gradient(135deg,#ffcb47,#572c08)' },
    { title: 'Stickman Hook', genre: 'Arcade', desc: 'Swing like a ninja through neon physics levels.', url: 'https://poki.com/en/g/stickman-hook', video: 'https://www.youtube.com/results?search_query=Stickman+Hook+gameplay', icon: '🕸️', bg: 'linear-gradient(135deg,#a855f7,#17123c)' },
    { title: 'Temple Run 2', genre: 'Action', desc: 'Sprint through ancient cliffs, zip-lines & temples.', url: 'https://poki.com/en/g/temple-run-2', video: 'https://www.youtube.com/results?search_query=Temple+Run+2+gameplay', icon: '🗿', bg: 'linear-gradient(135deg,#3dff9b,#0a362d)' },
    { title: 'Drive Mad', genre: 'Racing', desc: 'Wild 3D physics driving challenge on Crazy bridges.', url: 'https://poki.com/en/g/drive-mad', video: 'https://www.youtube.com/results?search_query=Drive+Mad+gameplay', icon: '🚙', bg: 'linear-gradient(135deg,#00d4ff,#142544)' },
    { title: 'Bloxd.io (CrazyGames)', genre: 'Action', desc: '3D parkour & sandbox multiplayer world online.', url: 'https://www.crazygames.com/game/bloxdhop-io', video: 'https://www.youtube.com/results?search_query=Bloxd+io+gameplay', icon: '🧊', bg: 'linear-gradient(135deg,#38bdf8,#1e3a8a)' },
    { title: 'Shell Shockers', genre: 'Shooter', desc: 'Hilarious funny 3D egg FPS multiplayer game!', url: 'https://www.crazygames.com/game/shellshockersio', video: 'https://www.youtube.com/results?search_query=Shell+Shockers+gameplay', icon: '🥚', bg: 'linear-gradient(135deg,#f59e0b,#451a03)' },
    { title: 'Football Masters', genre: 'Sports', desc: 'Head-to-head arcade soccer with super shots!', url: 'https://poki.com/en/g/football-masters', video: 'https://www.youtube.com/results?search_query=Football+Masters+Poki+gameplay', icon: '⚽', bg: 'linear-gradient(135deg,#38ef7d,#113a2d)' },
    { title: 'Basketball Stars', genre: 'Sports', desc: 'Dunk battles and 3-point arcade showdowns.', url: 'https://poki.com/en/g/basketball-stars', video: 'https://www.youtube.com/results?search_query=Basketball+Stars+gameplay', icon: '🏀', bg: 'linear-gradient(135deg,#ff9966,#471710)' },
    { title: 'Level Devil', genre: 'Arcade', desc: 'Funny tricky platformer packed with surprise traps.', url: 'https://poki.com/en/g/level-devil', video: 'https://www.youtube.com/results?search_query=Level+Devil+gameplay', icon: '😈', bg: 'linear-gradient(135deg,#f953c6,#2e0b2e)' },
    { title: 'Krunker Strike', genre: 'Shooter', desc: 'Jump-sliding 3D browser FPS action in seconds.', url: 'https://krunker.io/', video: 'https://www.youtube.com/results?search_query=Krunker+io+gameplay', icon: '🔫', bg: 'linear-gradient(135deg,#667eea,#181f47)' }
  ];

  let catalog = CURATED_GAMES.slice();
  let currentFilter = 'All';
  let searchQuery = '';
  const apiGrid = document.getElementById('apiGamesGrid');
  const apiBadge = document.getElementById('apiStatusBadge');
  const apiCountStat = document.getElementById('apiCountStat');

  function renderCatalog() {
    const q = searchQuery.toLowerCase();
    const filtered = catalog.filter((g) => {
      const okGenre = currentFilter === 'All' || g.genre.toLowerCase().includes(currentFilter.toLowerCase());
      const okText = !q || g.title.toLowerCase().includes(q) || g.desc.toLowerCase().includes(q) || g.genre.toLowerCase().includes(q);
      return okGenre && okText;
    });
    apiCountStat.textContent = catalog.length + '+';
    apiGrid.innerHTML = filtered.slice(0, 16).map((g) => `
      <article class="api-card">
        <div class="api-thumb" style="background:${g.bg || 'linear-gradient(135deg,#1d2658,#090d24)'}">
          ${g.thumb ? `<img src="${escHtml(g.thumb)}" alt="${escHtml(g.title)}" loading="lazy">` : `<span>${g.icon || '🎮'}</span>`}
        </div>
        <span class="api-genre">${escHtml(g.genre)}</span>
        <h3>${escHtml(g.title)}</h3>
        <p>${escHtml(g.desc)}</p>
        <div class="api-actions">
          <a class="mini-btn play" href="${escHtml(g.url)}" target="_blank" rel="noopener noreferrer">▶ Play Online</a>
          <a class="mini-btn" href="${escHtml(g.video)}" target="_blank" rel="noopener noreferrer">🎬 Video</a>
        </div>
      </article>
    `).join('') || '<div style="grid-column:1/-1;color:#a4b2d3;text-align:center;padding:24px">No games match your search.</div>';
  }
  renderCatalog();

  async function loadLiveApi() {
    try {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 3500);
      const res = await fetch('https://www.freetogame.com/api/games?platform=browser', { signal: ctrl.signal });
      clearTimeout(timer);
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const data = await res.json();
      if (Array.isArray(data) && data.length) {
        const mapped = data.slice(0, 12).map((item) => ({
          title: item.title,
          genre: item.genre || 'Action',
          desc: item.short_description || 'Free-to-play online browser game.',
          url: item.game_url,
          video: 'https://www.youtube.com/results?search_query=' + encodeURIComponent(item.title + ' gameplay'),
          thumb: item.thumbnail
        }));
        catalog = CURATED_GAMES.concat(mapped);
        apiBadge.textContent = `● Live API Connected (${catalog.length} games)`;
        renderCatalog();
        return;
      }
    } catch (_) {
      apiBadge.textContent = '● Poki + CrazyGames Hub Ready';
    }
  }
  loadLiveApi();

  document.getElementById('gameSearchInput').addEventListener('input', (e) => {
    searchQuery = e.target.value.trim();
    renderCatalog();
  });

  document.querySelectorAll('.filter-pill').forEach((pill) => {
    pill.addEventListener('click', () => {
      currentFilter = pill.dataset.filter;
      document.querySelectorAll('.filter-pill').forEach((p) => p.classList.toggle('active', p === pill));
      renderCatalog();
    });
  });
})();
