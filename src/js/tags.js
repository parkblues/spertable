(function () {
  'use strict';

  var S = window.Spertable = window.Spertable || {};
  var STORAGE_KEY = 'spertable-tags';

  var COLORS = [
    { id: 'cyan', label: 'Cyan' },
    { id: 'magenta', label: 'Magenta' },
    { id: 'yellow', label: 'Yellow' },
    { id: 'purple', label: 'Purple' }
  ];

  // In-house glyphs, 24 viewBox, 1.5 stroke, drawn for these exact states.
  var TECH = [
    {
      id: 'blurry',
      label: 'Blurry',
      body: '<circle cx="12" cy="12" r="3.2"/><circle cx="12" cy="12" r="5.8" opacity=".55"/><circle cx="12" cy="12" r="8.4" opacity=".25"/>'
    },
    {
      id: 'overexposure',
      label: 'Over Exposure',
      body: '<circle cx="12" cy="12" r="4" fill="currentColor" stroke="none"/><path d="M12 2.5v2.4M12 19.1v2.4M2.5 12h2.4M19.1 12h2.4M5.3 5.3l1.7 1.7M17 17l1.7 1.7M18.7 5.3 17 7M7 17l-1.7 1.7"/>'
    },
    {
      id: 'underexposure',
      label: 'Under Exposure',
      body: '<circle cx="12" cy="12" r="4.2"/><path d="M12 7.8a4.2 4.2 0 0 1 0 8.4z" fill="currentColor" stroke="none"/><path d="M12 2.5v2.4M12 19.1v2.4M2.5 12h2.4M19.1 12h2.4M5.3 5.3l1.7 1.7M17 17l1.7 1.7M18.7 5.3 17 7M7 17l-1.7 1.7" opacity=".3"/>'
    },
    {
      id: 'noisy',
      label: 'Noisy',
      body: '<g fill="currentColor" stroke="none"><circle cx="7" cy="8" r="1.4"/><circle cx="12" cy="6" r="1"/><circle cx="16.5" cy="9" r="1.6"/><circle cx="9" cy="13" r="1.2"/><circle cx="14" cy="14" r="1.7"/><circle cx="17.5" cy="16.5" r="1"/><circle cx="6.5" cy="17" r="1.5"/></g>'
    },
    {
      id: 'invalid',
      label: 'Invalid Photo',
      body: '<rect x="3" y="4.5" width="18" height="15" rx="2.5"/><path d="M3.5 16.5l4.5-4.5 3.5 3.5 3-3 4.5 4.5"/><circle cx="8.5" cy="9" r="1.4" fill="currentColor" stroke="none"/><path d="M4 4l16 16" stroke-width="1.8"/>'
    }
  ];

  var COLOR_KEYS = ['q', 'w', 'e', 'r'];
  var TECH_KEYS = {
    '\\': 'blurry',
    ']': 'overexposure',
    '[': 'underexposure',
    'p': 'noisy',
    'i': 'invalid'
  };

  var store = {};
  var colorButtons = [];
  var techButtons = [];
  var colorFilterButtons = [];
  var techFilterButtons = [];
  var clearBtn = null;

  function load() {
    try {
      var raw = window.localStorage.getItem(STORAGE_KEY);
      var parsed = raw ? JSON.parse(raw) : {};
      store = parsed && typeof parsed === 'object' ? parsed : {};
    } catch (e) {
      store = {};
    }
  }

  function save() {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
    } catch (e) {
      // Tags stay in memory when storage is unavailable.
    }
  }

  function keyFor(photo) {
    if (!photo) return '';
    return photo.name + '|' + photo.size + '|' + photo.mtimeMs;
  }

  function techById(id) {
    for (var i = 0; i < TECH.length; i += 1) {
      if (TECH[i].id === id) return TECH[i];
    }
    return null;
  }

  function iconSvg(id) {
    var t = techById(id);
    if (!t) return '';
    return '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + t.body + '</svg>';
  }

  function knownColor(id) {
    for (var i = 0; i < COLORS.length; i += 1) {
      if (COLORS[i].id === id) return true;
    }
    return false;
  }

  function getEntry(photo) {
    var k = keyFor(photo);
    var e = k ? store[k] : null;
    if (!e || typeof e !== 'object') return null;
    var tech = Array.isArray(e.tech) ? e.tech.filter(function (id) { return Boolean(techById(id)); }) : [];
    return { color: knownColor(e.color) ? e.color : null, tech: tech };
  }

  function ensureEntry(photo) {
    var k = keyFor(photo);
    var e = store[k];
    if (!e || typeof e !== 'object') {
      e = { color: null, tech: [] };
      store[k] = e;
    }
    if (!Array.isArray(e.tech)) e.tech = [];
    return e;
  }

  function cleanup(k, e) {
    if (!e.color && e.tech.length === 0) delete store[k];
  }

  function describe(photo) {
    var e = getEntry(photo);
    if (!e) return '';
    var parts = [];
    if (e.color) parts.push(e.color + ' tag');
    e.tech.forEach(function (id) {
      var t = techById(id);
      if (t) parts.push(t.label);
    });
    return parts.join(', ');
  }

  // Within a group any selected tag matches. Both groups must match.
  function matches(photo) {
    var state = S.state;
    var colors = state.filterColors || [];
    var tech = state.filterTech || [];
    if (!colors.length && !tech.length) return true;
    var e = getEntry(photo);
    if (colors.length && (!e || !e.color || colors.indexOf(e.color) < 0)) return false;
    if (tech.length) {
      if (!e) return false;
      var hit = false;
      for (var i = 0; i < tech.length; i += 1) {
        if (e.tech.indexOf(tech[i]) >= 0) { hit = true; break; }
      }
      if (!hit) return false;
    }
    return true;
  }

  function syncFilterChips() {
    var state = S.state;
    colorFilterButtons.forEach(function (btn) {
      btn.setAttribute('aria-pressed', String(state.filterColors.indexOf(btn.dataset.filterColor) >= 0));
    });
    techFilterButtons.forEach(function (btn) {
      btn.setAttribute('aria-pressed', String(state.filterTech.indexOf(btn.dataset.filterTech) >= 0));
    });
    var count = state.filterColors.length + state.filterTech.length;
    var chip = document.getElementById('sort-filter-count');
    if (chip) {
      chip.textContent = String(count);
      chip.hidden = count === 0;
    }
    var clearFiltersBtn = document.getElementById('clear-filters-btn');
    if (clearFiltersBtn) clearFiltersBtn.disabled = count === 0;
  }

  function toggleFilterColor(id) {
    var arr = S.state.filterColors;
    var i = arr.indexOf(id);
    if (i >= 0) arr.splice(i, 1); else arr.push(id);
    syncFilterChips();
    S.Actions.refreshFilteredPhotos();
  }

  function toggleFilterTech(id) {
    var arr = S.state.filterTech;
    var i = arr.indexOf(id);
    if (i >= 0) arr.splice(i, 1); else arr.push(id);
    syncFilterChips();
    S.Actions.refreshFilteredPhotos();
  }

  function clearFilters() {
    S.state.filterColors = [];
    S.state.filterTech = [];
    syncFilterChips();
    S.Actions.refreshFilteredPhotos();
  }

  function sync() {
    var photo = S.state.photos[S.state.activeIndex];
    var e = photo ? getEntry(photo) : null;

    colorButtons.forEach(function (btn) {
      var on = Boolean(e && e.color === btn.dataset.tagColor);
      btn.setAttribute('aria-pressed', String(on));
      btn.disabled = !photo;
    });

    techButtons.forEach(function (btn) {
      var on = Boolean(e && e.tech.indexOf(btn.dataset.tagTech) >= 0);
      btn.setAttribute('aria-pressed', String(on));
      btn.disabled = !photo;
    });

    if (clearBtn) clearBtn.disabled = !e;
    renderStageTags(photo, e);
  }

  function renderStageTags(photo, entry) {
    var host = document.getElementById('stage-tags');
    if (!host) return;
    host.replaceChildren();
    if (!photo || !entry) {
      host.hidden = true;
      host.removeAttribute('aria-label');
      return;
    }

    var labels = [];
    host.hidden = false;

    if (entry.color) {
      var dot = document.createElement('span');
      dot.className = 'stage-tag-dot tag-' + entry.color;
      host.appendChild(dot);
      labels.push(entry.color + ' tag');
    }

    entry.tech.forEach(function (id) {
      var t = techById(id);
      if (!t) return;
      var span = document.createElement('span');
      span.className = 'stage-tag-icon';
      span.innerHTML = iconSvg(id);
      host.appendChild(span);
      labels.push(t.label);
    });

    host.setAttribute('aria-label', 'Tags: ' + labels.join(', '));
  }

  function decorateThumb(btn, photo) {
    var old = btn.querySelector('.thumb-badges');
    if (old) old.remove();

    var e = getEntry(photo);
    if (!e) return;

    var wrap = document.createElement('span');
    wrap.className = 'thumb-badges';
    wrap.setAttribute('aria-hidden', 'true');

    if (e.color) {
      var corner = document.createElement('span');
      corner.className = 'thumb-tag-corner tag-' + e.color;
      wrap.appendChild(corner);
    }

    if (e.tech.length) {
      var row = document.createElement('span');
      row.className = 'thumb-tech';
      e.tech.forEach(function (id) {
        var tmp = document.createElement('span');
        tmp.innerHTML = iconSvg(id);
        if (tmp.firstChild) row.appendChild(tmp.firstChild);
      });
      wrap.appendChild(row);
    }

    btn.appendChild(wrap);
  }

  function refreshActiveThumb(photo) {
    var idx = S.state.photos.indexOf(photo);
    if (idx < 0) return;
    var btn = S.el.filmstrip.querySelector('[data-photo-index="' + idx + '"].thumb-btn');
    if (!btn) return;
    var desc = describe(photo);
    btn.setAttribute('aria-label', 'Preview ' + photo.name + (desc ? ', ' + desc : ''));
    decorateThumb(btn, photo);
  }

  function afterChange(photo) {
    sync();
    refreshActiveThumb(photo);
  }

  function setColor(photo, color) {
    if (!photo) return;
    var k = keyFor(photo);
    var e = ensureEntry(photo);
    e.color = e.color === color ? null : color;
    cleanup(k, e);
    save();
    afterChange(photo);
  }

  function toggleTech(photo, id) {
    if (!photo) return;
    var k = keyFor(photo);
    var e = ensureEntry(photo);
    var i = e.tech.indexOf(id);
    if (i >= 0) {
      e.tech.splice(i, 1);
    } else {
      e.tech.push(id);
    }
    cleanup(k, e);
    save();
    afterChange(photo);
  }

  function clearTags(photo) {
    if (!photo) return;
    delete store[keyFor(photo)];
    save();
    afterChange(photo);
  }

  function techKey(id) {
    for (var key in TECH_KEYS) {
      if (Object.prototype.hasOwnProperty.call(TECH_KEYS, key) && TECH_KEYS[key] === id) return key;
    }
    return '';
  }

  // Returns true when the key was a tag shortcut, so the caller can swallow it.
  function handleShortcut(e) {
    if (!e || e.ctrlKey || e.metaKey || e.altKey) return false;
    var photo = S.state.photos[S.state.activeIndex];
    if (!photo) return false;
    var key = e.key;
    if (typeof key !== 'string') return false;
    if (key.length === 1) key = key.toLowerCase();
    if (Object.prototype.hasOwnProperty.call(TECH_KEYS, key)) {
      toggleTech(photo, TECH_KEYS[key]);
      return true;
    }
    var colorIndex = COLOR_KEYS.indexOf(key);
    if (colorIndex >= 0) {
      setColor(photo, COLORS[colorIndex].id);
      return true;
    }
    return false;
  }

  function init() {
    load();

    var colorHost = document.getElementById('tag-color-group');
    COLORS.forEach(function (c, ci) {
      var key = COLOR_KEYS[ci].toUpperCase();
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'tag-color tag-' + c.id;
      btn.dataset.tagColor = c.id;
      btn.setAttribute('aria-pressed', 'false');
      btn.setAttribute('aria-label', c.label + ' tag, shortcut ' + key);
      btn.title = c.label + ' tag (' + key + ')';
      var swatch = document.createElement('span');
      swatch.className = 'tag-swatch';
      btn.appendChild(swatch);
      btn.addEventListener('click', function () {
        setColor(S.state.photos[S.state.activeIndex], c.id);
      });
      if (colorHost) colorHost.appendChild(btn);
      colorButtons.push(btn);
    });

    var techHost = document.getElementById('tag-tech-group');
    TECH.forEach(function (t) {
      var key = techKey(t.id);
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'tag-tech-btn';
      btn.dataset.tagTech = t.id;
      btn.setAttribute('aria-pressed', 'false');
      btn.setAttribute('aria-label', t.label + (key ? ', shortcut ' + key : ''));
      btn.title = t.label + (key ? ' (' + key + ')' : '');
      btn.innerHTML = iconSvg(t.id);
      btn.addEventListener('click', function () {
        toggleTech(S.state.photos[S.state.activeIndex], t.id);
      });
      if (techHost) techHost.appendChild(btn);
      techButtons.push(btn);
    });

    var filterColorHost = document.getElementById('filter-colors');
    COLORS.forEach(function (c) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'filter-chip';
      btn.dataset.filterColor = c.id;
      btn.setAttribute('aria-pressed', 'false');
      var swatch = document.createElement('span');
      swatch.className = 'tag-swatch tag-' + c.id;
      var text = document.createElement('span');
      text.textContent = c.label;
      btn.appendChild(swatch);
      btn.appendChild(text);
      btn.addEventListener('click', function () { toggleFilterColor(c.id); });
      if (filterColorHost) filterColorHost.appendChild(btn);
      colorFilterButtons.push(btn);
    });

    var filterTechHost = document.getElementById('filter-tech');
    TECH.forEach(function (t) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'filter-chip';
      btn.dataset.filterTech = t.id;
      btn.setAttribute('aria-pressed', 'false');
      btn.innerHTML = iconSvg(t.id);
      var text = document.createElement('span');
      text.textContent = t.label;
      btn.appendChild(text);
      btn.addEventListener('click', function () { toggleFilterTech(t.id); });
      if (filterTechHost) filterTechHost.appendChild(btn);
      techFilterButtons.push(btn);
    });

    var clearFiltersBtn = document.getElementById('clear-filters-btn');
    if (clearFiltersBtn) clearFiltersBtn.addEventListener('click', clearFilters);
    syncFilterChips();

    clearBtn = document.getElementById('tag-clear-btn');
    if (clearBtn) {
      clearBtn.addEventListener('click', function () {
        clearTags(S.state.photos[S.state.activeIndex]);
      });
    }

    sync();
  }

  S.Tags = {
    COLORS: COLORS,
    TECH: TECH,
    init: init,
    sync: sync,
    decorateThumb: decorateThumb,
    describe: describe,
    getEntry: getEntry,
    matches: matches,
    clearFilters: clearFilters,
    syncFilterChips: syncFilterChips,
    handleShortcut: handleShortcut
  };
})();
