(function () {
  'use strict';

  var S = window.Spertable = window.Spertable || {};

  function init() {
    var win = document.getElementById('app-window');
    var desk = document.getElementById('desk');
    var closeBtn = document.getElementById('window-close-btn');
    var minBtn = document.getElementById('window-min-btn');
    var maxBtn = document.getElementById('window-max-btn');
    var reopenBtn = document.getElementById('reopen-window-btn');
    var menuClose = document.getElementById('menu-close-window');
    var menuFsLabel = document.getElementById('menu-fullscreen-label');
    var aboutDialog = document.getElementById('about-dialog');
    var clock = document.getElementById('menubar-clock');
    var minimized = false;
    var fullscreen = false;

    function setMinimized(next) {
      minimized = Boolean(next);
      win.classList.toggle('is-minimized', minimized);
      minBtn.setAttribute('aria-pressed', String(minimized));
      minBtn.setAttribute('aria-label', minimized ? 'Restore window' : 'Minimize window');
      minBtn.title = minimized ? 'Restore window' : 'Minimize window';
    }

    function setFullscreen(next) {
      fullscreen = Boolean(next);
      if (fullscreen) setMinimized(false);
      win.classList.toggle('is-fullscreen', fullscreen);
      desk.classList.toggle('is-fullscreen', fullscreen);
      maxBtn.setAttribute('aria-pressed', String(fullscreen));
      maxBtn.setAttribute('aria-label', fullscreen ? 'Exit fullscreen' : 'Enter fullscreen');
      maxBtn.title = fullscreen ? 'Exit fullscreen' : 'Enter fullscreen';
      if (menuFsLabel) menuFsLabel.textContent = fullscreen ? 'Exit Fullscreen' : 'Enter Fullscreen';
    }

    function setClosed(next) {
      win.hidden = Boolean(next);
      reopenBtn.hidden = !next;
      if (menuClose) menuClose.disabled = Boolean(next);
      if (next) reopenBtn.focus();
    }

    closeBtn.addEventListener('click', function () { setClosed(true); });
    reopenBtn.addEventListener('click', function () {
      setClosed(false);
      if (minimized) setMinimized(false);
      closeBtn.focus();
    });
    minBtn.addEventListener('click', function () { setMinimized(!minimized); });
    maxBtn.addEventListener('click', function () { setFullscreen(!fullscreen); });

    var resetBtn = document.getElementById('reset-folders-btn');
    if (resetBtn) {
      resetBtn.addEventListener('click', function () {
        S.Actions.resetSavedWorkspace();
      });
    }

    // Double-click the titlebar to collapse or restore, like a desktop window.
    var titlebar = document.querySelector('.titlebar');
    titlebar.addEventListener('dblclick', function (e) {
      if (e.target.closest('button, input, select, label')) return;
      setMinimized(!minimized);
    });

    var openMenu = null;
    var openBtn = null;

    function menuItems(menu) {
      return Array.prototype.slice.call(menu.querySelectorAll('[role="menuitem"]'));
    }

    function closeMenu(returnFocus) {
      if (!openMenu) return;
      openMenu.hidden = true;
      openBtn.setAttribute('aria-expanded', 'false');
      if (returnFocus) openBtn.focus();
      openMenu = null;
      openBtn = null;
    }

    function openMenuFor(btn, menu) {
      if (openMenu === menu) {
        closeMenu(false);
        return;
      }
      closeShortcut(false);
      closeSort(false);
      closeMenu(false);
      openMenu = menu;
      openBtn = btn;
      menu.hidden = false;
      btn.setAttribute('aria-expanded', 'true');
      var items = menuItems(menu);
      if (items.length) items[0].focus();
    }

    function setupMenu(btnId, menuId) {
      var btn = document.getElementById(btnId);
      var menu = document.getElementById(menuId);
      if (!btn || !menu) return;

      btn.addEventListener('click', function (e) {
        e.stopPropagation();
        openMenuFor(btn, menu);
      });

      btn.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowDown') {
          e.preventDefault();
          openMenuFor(btn, menu);
        }
      });

      menu.addEventListener('keydown', function (e) {
        var items = menuItems(menu);
        var idx = items.indexOf(document.activeElement);
        if (e.key === 'Escape') {
          e.preventDefault();
          closeMenu(true);
        } else if (e.key === 'ArrowDown') {
          e.preventDefault();
          items[(idx + 1) % items.length].focus();
        } else if (e.key === 'ArrowUp') {
          e.preventDefault();
          items[(idx - 1 + items.length) % items.length].focus();
        } else if (e.key === 'Home') {
          e.preventDefault();
          items[0].focus();
        } else if (e.key === 'End') {
          e.preventDefault();
          items[items.length - 1].focus();
        } else if (e.key === 'Tab') {
          closeMenu(false);
        }
      });
    }

    setupMenu('menu-file-btn', 'menu-file');
    setupMenu('menu-view-btn', 'menu-view');

    var shortcutBtn = document.getElementById('shortcut-btn');
    var shortcutPop = document.getElementById('shortcut-pop');

    function closeShortcut(returnFocus) {
      if (!shortcutPop || shortcutPop.hidden) return;
      shortcutPop.hidden = true;
      shortcutBtn.setAttribute('aria-expanded', 'false');
      if (returnFocus) shortcutBtn.focus();
    }

    function openShortcut() {
      if (!shortcutPop) return;
      closeMenu(false);
      closeSort(false);
      shortcutPop.hidden = false;
      shortcutBtn.setAttribute('aria-expanded', 'true');
    }

    if (shortcutBtn && shortcutPop) {
      shortcutBtn.addEventListener('click', function (e) {
        e.stopPropagation();
        if (shortcutPop.hidden) {
          openShortcut();
        } else {
          closeShortcut(false);
        }
      });
    }

    var sortBtn = document.getElementById('sort-btn');
    var sortPop = document.getElementById('sort-pop');

    function closeSort(returnFocus) {
      if (!sortPop || sortPop.hidden) return;
      sortPop.hidden = true;
      sortBtn.setAttribute('aria-expanded', 'false');
      if (returnFocus) sortBtn.focus();
    }

    function openSort() {
      if (!sortPop) return;
      closeShortcut(false);
      closeMenu(false);
      sortPop.hidden = false;
      sortBtn.setAttribute('aria-expanded', 'true');
    }

    if (sortBtn && sortPop) {
      sortBtn.addEventListener('click', function (e) {
        e.stopPropagation();
        if (sortPop.hidden) {
          openSort();
        } else {
          closeSort(false);
        }
      });
    }

    document.addEventListener('click', function (e) {
      if (openMenu && !openMenu.contains(e.target)) closeMenu(false);
      if (shortcutPop && !shortcutPop.hidden && !shortcutPop.contains(e.target) && e.target !== shortcutBtn) {
        closeShortcut(false);
      }
      if (sortPop && !sortPop.hidden && !sortPop.contains(e.target) && e.target !== sortBtn) {
        closeSort(false);
      }
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        if (openMenu) {
          e.preventDefault();
          closeMenu(true);
        } else if (shortcutPop && !shortcutPop.hidden) {
          e.preventDefault();
          closeShortcut(true);
        } else if (sortPop && !sortPop.hidden) {
          e.preventDefault();
          closeSort(true);
        }
        return;
      }
      if (e.key !== '?') return;
      var tag = e.target && e.target.tagName ? e.target.tagName.toLowerCase() : '';
      if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
      if (document.querySelector('dialog[open]')) return;
      e.preventDefault();
      if (shortcutPop && shortcutPop.hidden) {
        openShortcut();
      } else {
        closeShortcut(true);
      }
    });

    var menuActions = document.querySelectorAll('[data-menu-action]');
    Array.prototype.forEach.call(menuActions, function (item) {
      item.addEventListener('click', function () {
        var action = item.getAttribute('data-menu-action');
        // Return focus to the menu button so dialogs restore it when they close.
        closeMenu(true);
        if (action === 'open-folder') {
          S.Actions.openLocalFolderPicker();
        } else if (action === 'sample') {
          S.Sample.loadSampleWorkspace();
        } else if (action === 'close-window') {
          setClosed(true);
        } else if (action === 'toggle-theme') {
          S.Utils.applyTheme(S.state.theme === 'dark' ? 'light' : 'dark', true);
        } else if (action === 'fullscreen') {
          setFullscreen(!fullscreen);
        } else if (action === 'about' && aboutDialog) {
          aboutDialog.showModal();
        }
      });
    });

    if (aboutDialog) {
      document.getElementById('about-close').addEventListener('click', function () {
        aboutDialog.close();
      });
      document.getElementById('about-done').addEventListener('click', function () {
        aboutDialog.close();
      });
    }

    // The menu bar clock is data, not decoration.
    function tick() {
      var now = new Date();
      clock.textContent = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      clock.setAttribute('datetime', now.toISOString());
    }
    tick();
    window.setInterval(tick, 30000);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
