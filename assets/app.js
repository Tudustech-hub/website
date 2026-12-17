/* Tudustech — shared behaviour: theme, ripples, reveal, wave progress, GitHub + Discord sync. */
(function () {
  'use strict';

  var root = document.documentElement;
  var body = document.body;
  var base = body ? (body.getAttribute('data-base') || '') : '';
  if (base && !base.endsWith('/')) base += '/';
  var reduceMotion = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  var SEEDS = ['violet', 'teal', 'rose', 'amber'];
  var SEED_NAMES = { violet: 'Violet', teal: 'Teal', rose: 'Rose', amber: 'Amber' };
  var GH_USER = 'Tudustech-hub';
  var GH_PROFILE = 'https://github.com/' + GH_USER;
  var FALLBACK_BIO = 'Builder of useful things — apps, tools and open source.';
  var SYNC_INTERVAL = 5 * 60 * 1000;

  function $(selector, context) { return (context || document).querySelector(selector); }
  function $$(selector, context) { return Array.prototype.slice.call((context || document).querySelectorAll(selector)); }
  function asset(path) { return base + String(path || '').replace(/^\/+/, ''); }
  function setText(selector, text) {
    $$(selector).forEach(function (node) { node.textContent = text; });
  }
  function svgUse(id) {
    var svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('class', 'icon');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('focusable', 'false');
    var use = document.createElementNS('http://www.w3.org/2000/svg', 'use');
    use.setAttribute('href', '#' + id);
    svg.appendChild(use);
    return svg;
  }
  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (typeof text === 'string') node.textContent = text;
    return node;
  }
  function formatNumber(value) {
    var n = Number(value);
    if (!isFinite(n)) return '0';
    try { return n.toLocaleString('en-US'); } catch (error) { return String(n); }
  }
  function safeStore(key, value) {
    try { localStorage.setItem(key, value); } catch (error) { /* storage blocked */ }
  }
  function prefersReduced() { return !!(reduceMotion && reduceMotion.matches); }

  /* ---------------- Theme + Material You tone ---------------- */
  function themeSurface() {
    var value = getComputedStyle(root).getPropertyValue('--md-sys-color-surface').trim();
    return value || '#fcf8ff';
  }
  function updateMetaTheme() {
    var meta = document.getElementById('metaTheme');
    if (meta) meta.setAttribute('content', themeSurface());
  }
  function syncThemeControls() {
    var nextTheme = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    $$('[data-action="toggle-theme"]').forEach(function (btn) {
      var label = 'Switch to ' + nextTheme + ' theme';
      btn.setAttribute('aria-label', label);
      btn.setAttribute('title', label);
    });
    $$('[data-seed-pick]').forEach(function (btn) {
      var active = btn.getAttribute('data-seed-pick') === root.getAttribute('data-seed');
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', String(active));
      btn.setAttribute('title', SEED_NAMES[btn.getAttribute('data-seed-pick')] + ' tone');
    });
    $$('[data-action="cycle-seed"]').forEach(function (btn) {
      var current = root.getAttribute('data-seed');
      var label = 'Change tone. Current tone: ' + (SEED_NAMES[current] || current);
      btn.setAttribute('aria-label', label);
      btn.setAttribute('title', label);
    });
  }
  function applyTheme(theme) {
    root.setAttribute('data-theme', theme === 'dark' ? 'dark' : 'light');
    safeStore('tudus-theme', root.getAttribute('data-theme'));
    syncThemeControls();
    updateMetaTheme();
  }
  function applySeed(seed) {
    if (SEEDS.indexOf(seed) === -1) return;
    root.setAttribute('data-seed', seed);
    safeStore('tudus-seed', seed);
    syncThemeControls();
    updateMetaTheme();
  }
  function originCentre(element) {
    if (!element || !element.getBoundingClientRect) return { x: window.innerWidth - 48, y: 48 };
    var rect = element.getBoundingClientRect();
    return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
  }
  function withThemeTransition(apply, origin) {
    if (document.startViewTransition && !prefersReduced()) {
      root.style.setProperty('--vt-x', (origin ? origin.x : window.innerWidth - 48) + 'px');
      root.style.setProperty('--vt-y', (origin ? origin.y : 48) + 'px');
      try {
        var transition = document.startViewTransition(function () {
          apply();
          updateMetaTheme();
        });
        if (transition && transition.finished && transition.finished.catch) {
          transition.finished.catch(function () {});
        }
        return;
      } catch (error) { /* fall through to an instant switch */ }
    }
    apply();
    updateMetaTheme();
  }
  function initTheme() {
    syncThemeControls();
    updateMetaTheme();
    $$('[data-action="toggle-theme"]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
        withThemeTransition(function () { applyTheme(next); }, originCentre(btn));
      });
    });
    $$('[data-action="cycle-seed"]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var index = SEEDS.indexOf(root.getAttribute('data-seed'));
        var next = SEEDS[(index + 1 + SEEDS.length) % SEEDS.length];
        withThemeTransition(function () { applySeed(next); }, originCentre(btn));
      });
    });
    $$('[data-seed-pick]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var next = btn.getAttribute('data-seed-pick');
        if (next === root.getAttribute('data-seed')) return;
        withThemeTransition(function () { applySeed(next); }, originCentre(btn));
      });
    });
    if (window.matchMedia) {
      var media = window.matchMedia('(prefers-color-scheme: dark)');
      var onChange = function (event) {
        var saved = null;
        try { saved = localStorage.getItem('tudus-theme'); } catch (error) { /* ignore */ }
        if (!saved) {
          var next = event.matches ? 'dark' : 'light';
          if (next !== root.getAttribute('data-theme')) {
            withThemeTransition(function () { root.setAttribute('data-theme', next); syncThemeControls(); }, originCentre(null));
          }
        }
      };
      if (media.addEventListener) media.addEventListener('change', onChange);
      else if (media.addListener) media.addListener(onChange);
    }
  }

  /* ---------------- Material ripples ---------------- */
  function attachRipple(node) {
    node.addEventListener('pointerdown', function (event) {
      if (event.pointerType === 'mouse' && event.button !== 0) return;
      var rect = node.getBoundingClientRect();
      var size = Math.max(rect.width, rect.height) * 2.2;
      if (!size) return;
      var ripple = document.createElement('span');
      ripple.className = 'ripple';
      ripple.style.width = size + 'px';
      ripple.style.height = size + 'px';
      ripple.style.left = (event.clientX - rect.left - size / 2) + 'px';
      ripple.style.top = (event.clientY - rect.top - size / 2) + 'px';
      node.appendChild(ripple);
      var remove = function () { if (ripple.parentNode) ripple.parentNode.removeChild(ripple); };
      ripple.addEventListener('animationend', remove, { once: true });
      window.setTimeout(remove, 900);
    });
  }
  function initRipples() {
    if (prefersReduced()) return;
    $$('.chip, .icon-btn, .nav-item, .bottom-item').forEach(attachRipple);
  }

  /* ---------------- Scroll reveal ---------------- */
  function initReveal() {
    var items = $$('[data-reveal]');
    if (!items.length) return;
    if (!('IntersectionObserver' in window) || prefersReduced()) {
      items.forEach(function (item) { item.classList.add('is-visible'); });
      return;
    }
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.08, rootMargin: '0px 0px -5% 0px' });
    items.forEach(function (item) { observer.observe(item); });
  }

  /* ---------------- Wave progress + active navigation ---------------- */
  function initProgress() {
    var sections = $$('[data-section]');
    var navLinks = $$('[data-nav]');
    var wavePct = $('#wavePct');
    var waveWater = $('#waveWater');
    var waveSection = $('#waveSection');
    var mobileFill = $('#mobileFill');
    var ticking = false;

    function topOf(node) { return node.getBoundingClientRect().top + (window.scrollY || window.pageYOffset || 0); }
    function labelFor(id) {
      var link = document.querySelector('.nav-item[data-nav="' + id + '"] span');
      return link ? link.textContent.trim() : id;
    }
    function update() {
      ticking = false;
      var y = window.scrollY || window.pageYOffset || 0;
      var doc = document.documentElement;
      var max = Math.max(0, doc.scrollHeight - window.innerHeight);
      var ratio = max > 0 ? Math.min(1, Math.max(0, y / max)) : 1;
      var pct = Math.round(ratio * 100);

      if (wavePct) wavePct.textContent = String(pct);
      if (waveWater) waveWater.style.height = (ratio * 100).toFixed(2) + '%';
      if (mobileFill) mobileFill.style.width = (ratio * 100).toFixed(2) + '%';

      if (!sections.length) return;
      var marker = y + window.innerHeight * 0.38;
      var current = sections[0];
      sections.forEach(function (section) {
        if (topOf(section) <= marker) current = section;
      });
      if (max > 0 && y >= max - 4) current = sections[sections.length - 1];
      var currentId = current.getAttribute('data-section');

      navLinks.forEach(function (link) {
        var href = link.getAttribute('href') || '';
        var active = href.charAt(0) === '#' && href.slice(1) === currentId;
        link.classList.toggle('is-active', active);
        if (active) link.setAttribute('aria-current', 'location');
        else link.removeAttribute('aria-current');
      });
      if (waveSection) waveSection.textContent = labelFor(currentId);
    }
    function requestUpdate() {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(update);
    }
    window.addEventListener('scroll', requestUpdate, { passive: true });
    window.addEventListener('resize', requestUpdate);
    window.addEventListener('load', requestUpdate);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(requestUpdate).catch(function () {});
    update();
  }

  /* ---------------- GitHub live sync ---------------- */
  function setAvatar(src) {
    $$('[data-avatar]').forEach(function (img) {
      if (!img.getAttribute('data-fallback')) img.setAttribute('data-fallback', asset('assets/github-avatar.jpg'));
      if (!img.dataset.bound) {
        img.dataset.bound = '1';
        img.addEventListener('error', function () {
          var fallback = img.getAttribute('data-fallback');
          if (img.getAttribute('data-fallback-tried') !== '1' && fallback) {
            img.setAttribute('data-fallback-tried', '1');
            img.src = fallback;
          }
        });
      }
      img.removeAttribute('data-fallback-tried');
      if (src) img.src = src;
    });
  }
  function avatarWithSize(url) {
    if (!url) return '';
    return url + (url.indexOf('?') === -1 ? '?' : '&') + 's=256';
  }
  function setSyncStatus(kind, syncedAt) {
    var badge = $('#syncBadge');
    var dot = badge ? $('.sync-dot', badge) : null;
    var label = kind === 'live' ? 'Live from GitHub' : kind === 'snapshot' ? 'Synced with GitHub' : 'GitHub sync paused';
    setText('[data-sync-label]', label);
    if (dot) dot.classList.toggle('is-offline', kind === 'offline');
    var when = '';
    if (kind === 'live') when = 'just now';
    else if (syncedAt) {
      var date = new Date(syncedAt);
      if (!isNaN(date.getTime())) {
        try { when = date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }); }
        catch (error) { when = syncedAt.slice(0, 10); }
      }
    }
    setText('[data-sync-time]', when || 'auto');
  }
  function normaliseRepo(repo) {
    return {
      name: String(repo.name || ''),
      html_url: String(repo.html_url || ''),
      description: String(repo.description || ''),
      language: String(repo.language || ''),
      stars: Number(typeof repo.stars === 'number' ? repo.stars : repo.stargazers_count) || 0,
      pushed_at: repo.pushed_at || repo.updated_at || '',
      updated_at: repo.updated_at || repo.pushed_at || ''
    };
  }
  function languageTone(language) {
    var map = {
      JavaScript: 'tertiary', TypeScript: 'primary', HTML: 'error', CSS: 'primary',
      'C++': 'secondary', C: 'secondary', GDScript: 'tertiary', Python: 'primary',
      Shell: 'primary', Java: 'tertiary', Kotlin: 'primary', Dart: 'tertiary'
    };
    return map[language] || 'primary';
  }
  function relativeDate(iso) {
    if (!iso) return '';
    var date = new Date(iso);
    if (isNaN(date.getTime())) return '';
    var days = Math.floor((Date.now() - date.getTime()) / 86400000);
    if (days <= 0) return 'today';
    if (days === 1) return 'yesterday';
    if (days < 30) return days + 'd ago';
    if (days < 365) return Math.floor(days / 30) + 'mo ago';
    return Math.floor(days / 365) + 'y ago';
  }
  function repoCard(repo, index) {
    var href = repo.html_url || (GH_PROFILE + '/' + encodeURIComponent(repo.name));
    var card = el('a', 'repo-card');
    card.href = href;
    card.target = '_blank';
    card.rel = 'noopener';
    card.style.setProperty('--i', String(index));
    card.setAttribute('aria-label', repo.name + ' on GitHub — opens in a new tab');

    var head = el('div', 'repo-head');
    var icon = el('span', 'repo-icon');
    icon.appendChild(svgUse('i-repo'));
    var name = el('span', 'repo-name', repo.name || 'repository');
    var arrow = svgUse('i-arrow-ur');
    arrow.classList.add('repo-arrow');
    head.appendChild(icon);
    head.appendChild(name);
    head.appendChild(arrow);

    var desc = el('p', 'repo-desc', repo.description || 'No description yet. Open the repository to see what is inside.');

    var meta = el('div', 'repo-meta');
    if (repo.language) {
      var lang = el('span', 'repo-lang');
      var dot = el('span', 'lang-dot');
      dot.style.setProperty('--lang-color', 'var(--md-sys-color-' + languageTone(repo.language) + ')');
      lang.appendChild(dot);
      lang.appendChild(document.createTextNode(repo.language));
      meta.appendChild(lang);
    }
    var stars = el('span', 'repo-stat');
    stars.appendChild(svgUse('i-star'));
    stars.appendChild(document.createTextNode(formatNumber(repo.stars)));
    meta.appendChild(stars);
    var updated = relativeDate(repo.pushed_at || repo.updated_at);
    if (updated) {
      var upd = el('span', 'repo-stat');
      upd.appendChild(svgUse('i-clock'));
      upd.appendChild(document.createTextNode('Updated ' + updated));
      meta.appendChild(upd);
    }

    card.appendChild(head);
    card.appendChild(desc);
    card.appendChild(meta);
    return card;
  }
  function renderRepos(repos, total) {
    var grid = $('#repoGrid');
    if (!grid || !Array.isArray(repos)) return;
    var top = repos.slice().sort(function (a, b) {
      if (b.stars !== a.stars) return b.stars - a.stars;
      return new Date(b.pushed_at || 0).getTime() - new Date(a.pushed_at || 0).getTime();
    }).slice(0, 6);
    if (!top.length) return;
    grid.classList.remove('repo-grid--loading');
    grid.textContent = '';
    top.forEach(function (repo, index) { grid.appendChild(repoCard(normaliseRepo(repo), index)); });
    var count = $('#repoCount');
    if (count) count.textContent = (typeof total === 'number' ? total : top.length) + ' repos';
    var all = $('#allReposLink');
    if (all && typeof total === 'number') all.textContent = 'See all ' + total + ' repos on GitHub';
  }

  function initGitHub() {
    var hasGitHubUI = $('[data-github-name], [data-stat-repos], #repoGrid');
    if (!hasGitHubUI) return;
    var liveApplied = false;
    var snapshotLoaded = false;
    var lastLiveAttempt = 0;

    function applyProfile(user, stats, source, syncedAt, repos) {
      if (!user) return;
      if (source !== 'live' && liveApplied) return;
      if (source === 'live') liveApplied = true;
      if (source === 'snapshot') snapshotLoaded = true;

      var displayName = user.name || user.login || 'Tudustech';
      setText('[data-github-name]', displayName);
      setText('[data-github-login]', user.login || GH_USER);
      setText('[data-github-bio]', user.bio || FALLBACK_BIO);
      $$('[data-github-link]').forEach(function (link) { link.href = user.html_url || GH_PROFILE; });

      var safeStats = stats || {};
      var starCount = typeof safeStats.stars === 'number' ? safeStats.stars : undefined;
      if (typeof starCount !== 'number' && Array.isArray(repos)) {
        starCount = repos.reduce(function (sum, repo) { return sum + (Number(repo.stars) || 0); }, 0);
      }
      setText('[data-stat-repos]', formatNumber(typeof safeStats.repos === 'number' ? safeStats.repos : user.public_repos || 0));
      if (typeof starCount === 'number') setText('[data-stat-stars]', formatNumber(starCount));
      setText('[data-stat-followers]', formatNumber(typeof safeStats.followers === 'number' ? safeStats.followers : user.followers || 0));

      if (source === 'live') {
        setAvatar(avatarWithSize(user.avatar_url));
        setSyncStatus('live', syncedAt);
      } else {
        setAvatar(asset(user.avatar_local || 'assets/github-avatar.jpg'));
        setSyncStatus('snapshot', syncedAt);
      }
      if (Array.isArray(repos)) renderRepos(repos, typeof safeStats.repos === 'number' ? safeStats.repos : user.public_repos);
    }

    function loadSnapshot() {
      return fetch(asset('data/github.json'), { cache: 'no-store' })
        .then(function (response) {
          if (!response.ok) throw new Error('snapshot ' + response.status);
          return response.json();
        })
        .then(function (data) {
          if (!data || !data.user) return null;
          applyProfile(data.user, data.stats, 'snapshot', data.synced_at, data.repos);
          return data;
        })
        .catch(function () { return null; });
    }

    function loadLive() {
      lastLiveAttempt = Date.now();
      var headers = { Accept: 'application/vnd.github+json' };
      return Promise.all([
        fetch('https://api.github.com/users/' + GH_USER, { headers: headers, cache: 'no-store' }),
        fetch('https://api.github.com/users/' + GH_USER + '/repos?per_page=100&sort=pushed', { headers: headers, cache: 'no-store' })
      ]).then(function (responses) {
        if (!responses[0].ok) throw new Error('GitHub profile ' + responses[0].status);
        var userPromise = responses[0].json();
        var reposPromise = responses[1].ok ? responses[1].json() : Promise.resolve([]);
        return Promise.all([userPromise, reposPromise]);
      }).then(function (result) {
        var user = result[0];
        var repos = (Array.isArray(result[1]) ? result[1] : []).filter(function (repo) { return !repo.fork; }).map(normaliseRepo).sort(function (a, b) {
          if (b.stars !== a.stars) return b.stars - a.stars;
          return new Date(b.pushed_at || 0).getTime() - new Date(a.pushed_at || 0).getTime();
        });
        var stats = {
          repos: typeof user.public_repos === 'number' ? user.public_repos : repos.length,
          stars: repos.reduce(function (sum, repo) { return sum + repo.stars; }, 0),
          followers: typeof user.followers === 'number' ? user.followers : 0,
          following: typeof user.following === 'number' ? user.following : 0
        };
        applyProfile(user, stats, 'live', new Date().toISOString(), repos);
      }).catch(function () {
        if (!liveApplied) setSyncStatus(snapshotLoaded ? 'snapshot' : 'offline');
      });
    }

    loadSnapshot().then(function (data) {
      if (!data && !liveApplied && !$('#syncBadge')) setSyncStatus('offline');
    });
    loadLive();

    window.setInterval(function () {
      if (!document.hidden) loadLive();
    }, SYNC_INTERVAL);
    document.addEventListener('visibilitychange', function () {
      if (!document.hidden && Date.now() - lastLiveAttempt > SYNC_INTERVAL) loadLive();
    });
  }

  /* ---------------- Discord presence ---------------- */
  function initDiscord() {
    var card = $('#discordCard');
    if (!card) return;
    var DISCORD_AVATAR_DEFAULT = 'https://cdn.discordapp.com/embed/avatars/0.png';
    var statusLabels = { online: 'Online', idle: 'Idle', dnd: 'Do not disturb', offline: 'Offline' };
    var activityLabels = { 0: 'Playing', 1: 'Streaming', 2: 'Listening to', 3: 'Watching', 5: 'Competing in' };
    var dot = $('[data-discord-dot]', card);
    var avatar = $('[data-discord-avatar]', card);

    function setNameAndDetail(name, detail, status) {
      setText('[data-discord-name]', name);
      setText('[data-discord-detail]', detail);
      if (dot) dot.className = 'live-dot ' + (status || 'offline');
    }
    if (avatar) avatar.addEventListener('error', function () {
      if (avatar.getAttribute('src') !== DISCORD_AVATAR_DEFAULT) avatar.src = DISCORD_AVATAR_DEFAULT;
    });

    function loadPresence() {
      fetch('https://api.lanyard.rest/v1/users/1351298614567112835', { cache: 'no-store' })
        .then(function (response) { if (!response.ok) throw new Error('Lanyard ' + response.status); return response.json(); })
        .then(function (json) {
          if (!json || !json.success || !json.data || !json.data.discord_user) throw new Error('Presence unavailable');
          var data = json.data;
          var user = data.discord_user;
          var status = typeof data.discord_status === 'string' ? data.discord_status : 'offline';
          if (avatar) {
            if (user.avatar) {
              avatar.src = 'https://cdn.discordapp.com/avatars/' + user.id + '/' + user.avatar + '.png?size=96';
            } else {
              avatar.src = 'https://cdn.discordapp.com/embed/avatars/' + ((Number(user.discriminator) || 0) % 5) + '.png';
            }
            avatar.alt = (user.global_name || user.username || 'Discord user') + ' Discord avatar';
          }
          var activities = Array.isArray(data.activities) ? data.activities : [];
          var activity = activities.find(function (item) { return item.type !== 4 && item.id !== 'custom'; });
          var custom = activities.find(function (item) { return item.id === 'custom'; });
          var detail;
          if (activity) detail = ((activityLabels[activity.type] || '') + ' ' + (activity.name || '')).trim();
          else if (custom && custom.state) detail = custom.state;
          else detail = statusLabels[status] || 'Offline';
          setNameAndDetail(user.global_name || user.username || 'Tudustech', detail, status);
        })
        .catch(function () {
          setNameAndDetail('Tudustech HQ', 'Community server · open invite', 'offline');
        });
    }
    loadPresence();
    window.setInterval(function () { if (!document.hidden) loadPresence(); }, 30000);
  }

  function init() {
    initTheme();
    initRipples();
    initReveal();
    initProgress();
    initGitHub();
    initDiscord();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
