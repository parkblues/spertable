(function () {
  'use strict';

  var S = window.Spertable = window.Spertable || {};
  var NAME_COLLATOR = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });

  S.state = {
    mode: 'none', // 'none' | 'fs' | 'sample'
    sourceDir: null,
    trashDir: null,
    viewingTrash: false,
    photos: [],
    allPhotos: [],
    filterColors: [],
    filterTech: [],
    activeIndex: 0,
    sort: 'name',
    destinations: [],
    trashCount: 0,
    theme: 'light',
    history: [],
    zoom: 1,
    panX: 0,
    panY: 0,
    grabHand: true,
    toastTimer: 0,
    loadSeq: 0,
    busyAction: false,
    sampleFolders: null,
    pendingWorkspace: null
  };

  S.el = {};

  function cacheElements() {
    S.el = {
      html: document.documentElement,
      brandWordmark: document.getElementById('brand-wordmark'),
      openFolderBtn: document.getElementById('open-folder-btn'),
      activeFolderLabel: document.getElementById('active-folder-label'),
      demoModeTag: document.getElementById('demo-mode-tag'),
      sortTriggerValue: document.getElementById('sort-trigger-value'),
      sortFilterCount: document.getElementById('sort-filter-count'),
      themeToggleBtn: document.getElementById('theme-toggle-btn'),
      themeToggleLabel: document.getElementById('theme-toggle-label'),
      themeIconSun: document.getElementById('theme-icon-sun'),
      themeIconMoon: document.getElementById('theme-icon-moon'),
      errorBanner: document.getElementById('error-banner'),
      errorBannerText: document.getElementById('error-banner-text'),
      errorDismissBtn: document.getElementById('error-dismiss-btn'),
      restoreBanner: document.getElementById('restore-banner'),
      restoreWorkspaceBtn: document.getElementById('restore-workspace-btn'),
      stageViewport: document.getElementById('stage-viewport'),
      prevPhotoBtn: document.getElementById('prev-photo-btn'),
      nextPhotoBtn: document.getElementById('next-photo-btn'),
      stageLoading: document.getElementById('stage-loading'),
      stageEmpty: document.getElementById('stage-empty'),
      emptyTitle: document.getElementById('empty-title'),
      emptyBody: document.getElementById('empty-body'),
      emptyNote: document.getElementById('empty-note'),
      browserSupportWarning: document.getElementById('browser-support-warning'),
      emptyOpenBtn: document.getElementById('empty-open-btn'),
      trySampleBtn: document.getElementById('try-sample-btn'),
      emptyBackBtn: document.getElementById('empty-back-btn'),
      emptyUndoBtn: document.getElementById('empty-undo-btn'),
      emptyClearFilterBtn: document.getElementById('empty-clear-filter-btn'),
      photoFrame: document.getElementById('photo-frame'),
      stagePhoto: document.getElementById('stage-photo'),
      stageBar: document.getElementById('stage-bar'),
      photoCounter: document.getElementById('photo-counter'),
      photoName: document.getElementById('photo-name'),
      photoSpecs: document.getElementById('photo-specs'),
      photoExif: document.getElementById('photo-exif'),
      zoomOutBtn: document.getElementById('zoom-out-btn'),
      zoomFitBtn: document.getElementById('zoom-fit-btn'),
      zoomInBtn: document.getElementById('zoom-in-btn'),
      grabHandBtn: document.getElementById('grab-hand-btn'),
      grabHandLabel: document.getElementById('grab-hand-label'),
      handIconGrab: document.getElementById('hand-icon-grab'),
      handIconNav: document.getElementById('hand-icon-nav'),
      trashBtn: document.getElementById('trash-btn'),
      restoreBtn: document.getElementById('restore-btn'),
      filmstrip: document.getElementById('filmstrip'),
      destinationsCount: document.getElementById('destinations-count'),
      addDestBtn: document.getElementById('add-dest-btn'),
      emptyAddDestBtn: document.getElementById('empty-add-dest-btn'),
      destinationsList: document.getElementById('destinations-list'),
      destinationsEmpty: document.getElementById('destinations-empty'),
      trashViewBtn: document.getElementById('trash-view-btn'),
      trashViewLabel: document.getElementById('trash-view-label'),
      trashCount: document.getElementById('trash-count'),
      lastActionCard: document.getElementById('last-action-card'),
      lastActionSummary: document.getElementById('last-action-summary'),
      dockUndoBtn: document.getElementById('dock-undo-btn'),
      statusFolderPath: document.getElementById('status-folder-path'),
      statusEngine: document.getElementById('status-engine'),
      toast: document.getElementById('toast'),
      toastMessage: document.getElementById('toast-message'),
      toastUndoBtn: document.getElementById('toast-undo-btn'),
      addFolderDialog: document.getElementById('add-folder-dialog'),
      addFolderClose: document.getElementById('add-folder-close'),
      addFolderCancel: document.getElementById('add-folder-cancel'),
      pickAnyFolderBtn: document.getElementById('pick-any-folder-btn'),
      pickAnyHint: document.getElementById('pick-any-hint'),
      subfolderList: document.getElementById('subfolder-list'),
      mkdirForm: document.getElementById('mkdir-form'),
      mkdirInput: document.getElementById('mkdir-input'),
      mkdirSubmitBtn: document.getElementById('mkdir-submit-btn'),
      dialogError: document.getElementById('dialog-error')
    };
  }

  function extOf(fileName) {
    var idx = fileName.lastIndexOf('.');
    return idx >= 0 ? fileName.slice(idx).toLowerCase() : '';
  }

  function stemOf(fileName) {
    var idx = fileName.lastIndexOf('.');
    return idx >= 0 ? fileName.slice(0, idx) : fileName;
  }

  function formatBytes(bytes) {
    if (!Number.isFinite(bytes) || bytes < 0) return '';
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
  }

  function sortPhotos(list, sortBy) {
    var copy = list.slice();
    if (sortBy === 'newest') {
      copy.sort(function (a, b) {
        return b.mtimeMs - a.mtimeMs || NAME_COLLATOR.compare(a.name, b.name);
      });
    } else if (sortBy === 'oldest') {
      copy.sort(function (a, b) {
        return a.mtimeMs - b.mtimeMs || NAME_COLLATOR.compare(a.name, b.name);
      });
    } else if (sortBy === 'largest') {
      copy.sort(function (a, b) {
        return b.size - a.size || NAME_COLLATOR.compare(a.name, b.name);
      });
    } else {
      copy.sort(function (a, b) {
        return NAME_COLLATOR.compare(a.name, b.name);
      });
    }
    return copy;
  }

  function revokePhotos(list) {
    for (var i = 0; i < list.length; i += 1) {
      var item = list[i];
      if (!item) continue;
      if (item.url && item.ownsUrl) {
        URL.revokeObjectURL(item.url);
      }
      if (item.thumbUrl && item.ownsThumbUrl) {
        URL.revokeObjectURL(item.thumbUrl);
      }
    }
  }

  function showError(message) {
    S.el.errorBannerText.textContent = message;
    S.el.errorBanner.hidden = false;
  }

  function clearError() {
    S.el.errorBanner.hidden = true;
    S.el.errorBannerText.textContent = '';
  }

  function showToast(message, opts) {
    var o = opts || {};
    var duration = typeof o.duration === 'number' ? o.duration : 4500;
    clearTimeout(S.state.toastTimer);
    S.el.toastMessage.textContent = message;
    S.el.toastUndoBtn.hidden = !o.showUndo;
    S.el.toast.hidden = false;
    if (duration > 0) {
      S.state.toastTimer = window.setTimeout(function () {
        S.el.toast.hidden = true;
      }, duration);
    }
  }

  // Resolution order from DESIGN.md: saved choice, then system, then light.
  function loadSavedTheme() {
    try {
      var saved = window.localStorage.getItem(S.CONFIG.THEME_STORAGE_KEY);
      if (saved === 'light' || saved === 'dark') return saved;
    } catch (e) {
      // Fall through to the system preference.
    }
    try {
      if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) return 'dark';
    } catch (e) {
      // Fall through to light.
    }
    return 'light';
  }

  function applyTheme(theme, persist) {
    S.state.theme = theme === 'light' ? 'light' : 'dark';
    S.el.html.setAttribute('data-theme', S.state.theme);
    var isLight = S.state.theme === 'light';
    S.el.themeToggleBtn.setAttribute('aria-label', isLight ? 'Switch to dark mode' : 'Switch to light mode');
    S.el.themeToggleLabel.textContent = isLight ? 'Dark' : 'Light';
    S.el.themeIconSun.hidden = isLight;
    S.el.themeIconMoon.hidden = !isLight;
    if (!persist) return;
    try {
      window.localStorage.setItem(S.CONFIG.THEME_STORAGE_KEY, S.state.theme);
    } catch (e) {
      // Ignore storage failures in restricted contexts.
    }
  }

  S.Utils = {
    NAME_COLLATOR: NAME_COLLATOR,
    cacheElements: cacheElements,
    extOf: extOf,
    stemOf: stemOf,
    formatBytes: formatBytes,
    sortPhotos: sortPhotos,
    revokePhotos: revokePhotos,
    showError: showError,
    clearError: clearError,
    showToast: showToast,
    loadSavedTheme: loadSavedTheme,
    applyTheme: applyTheme
  };
})();
