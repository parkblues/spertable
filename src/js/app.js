(function () {
  'use strict';

  var S = window.Spertable = window.Spertable || {};

  function applyConfigCopy() {
    var el = S.el;
    var copy = S.CONFIG.COPY;
    if (el.brandWordmark) el.brandWordmark.textContent = S.CONFIG.APP_NAME;
    if (el.demoModeTag) el.demoModeTag.textContent = copy.sampleTagLabel;
    if (el.trySampleBtn) el.trySampleBtn.textContent = copy.sampleButtonLabel;
    if (el.browserSupportWarning) el.browserSupportWarning.textContent = copy.browserWarning;
    if (el.statusEngine) el.statusEngine.textContent = copy.statusEngineText;
  }

  function bindEvents() {
    var el = S.el;
    var state = S.state;
    var Actions = S.Actions;
    var Gestures = S.Gestures;
    var Utils = S.Utils;

    el.stagePhoto.addEventListener('load', S.Render.updateSpecs);

    el.openFolderBtn.addEventListener('click', Actions.openLocalFolderPicker);
    el.emptyOpenBtn.addEventListener('click', Actions.openLocalFolderPicker);
    el.trySampleBtn.addEventListener('click', S.Sample.loadSampleWorkspace);
    el.emptyBackBtn.addEventListener('click', function () {
      state.viewingTrash = false;
      Actions.reloadActiveFolder();
    });

    el.addDestBtn.addEventListener('click', Actions.openAddFolderDialog);
    el.emptyAddDestBtn.addEventListener('click', Actions.openAddFolderDialog);
    el.addFolderClose.addEventListener('click', function () { el.addFolderDialog.close(); });
    el.addFolderCancel.addEventListener('click', function () { el.addFolderDialog.close(); });

    el.pickAnyFolderBtn.addEventListener('click', async function () {
      el.dialogError.hidden = true;
      if (state.mode === 'sample') {
        el.dialogError.textContent = S.CONFIG.COPY.pickAnyHintSample;
        el.dialogError.hidden = false;
        return;
      }
      try {
        var handle = await window.showDirectoryPicker({ mode: 'readwrite' });
        await Actions.addDestinationHandle(handle, 'Local folder');
        el.addFolderDialog.close();
        Utils.showToast('Pinned ' + handle.name, { duration: 2800 });
      } catch (err) {
        if (err && err.name === 'AbortError') return;
        el.dialogError.textContent = err && err.message ? err.message : 'Could not pick folder.';
        el.dialogError.hidden = false;
      }
    });

    el.mkdirForm.addEventListener('submit', async function (e) {
      e.preventDefault();
      el.dialogError.hidden = true;
      el.mkdirInput.removeAttribute('aria-invalid');
      if (!state.sourceDir) return;
      try {
        var validName = S.FS.validateFolderName(el.mkdirInput.value);
        var newHandle;
        if (state.sourceDir.kind === 'virtual') {
          var exists = state.sampleFolders.some(function (f) { return f.name.toLowerCase() === validName.toLowerCase(); });
          if (exists) throw new Error('Folder "' + validName + '" already exists.');
          newHandle = { id: 'custom-' + Date.now(), name: validName, kind: 'virtual', files: [] };
          state.sampleFolders.push(newHandle);
        } else {
          await S.FS.ensureReadWritePermission(state.sourceDir);
          newHandle = await state.sourceDir.getDirectoryHandle(validName, { create: true });
        }
        await Actions.addDestinationHandle(newHandle, state.mode === 'sample' ? 'Sample subfolder' : 'Subfolder of ' + state.sourceDir.name);
        el.mkdirInput.value = '';
        el.mkdirInput.removeAttribute('aria-invalid');
        el.addFolderDialog.close();
        Utils.showToast('Created and pinned ' + validName, { duration: 2800 });
      } catch (err) {
        el.dialogError.textContent = err && err.message ? err.message : 'Could not create subfolder.';
        el.dialogError.hidden = false;
        el.mkdirInput.setAttribute('aria-invalid', 'true');
      }
    });

    var sortRadios = document.querySelectorAll('input[name="sort-order"]');
    Array.prototype.forEach.call(sortRadios, function (radio) {
      radio.addEventListener('change', function () {
        if (radio.checked) Actions.changeSort(radio.value);
      });
    });

    el.prevPhotoBtn.addEventListener('click', function () { Actions.selectPhoto(state.activeIndex - 1); });
    el.nextPhotoBtn.addEventListener('click', function () { Actions.selectPhoto(state.activeIndex + 1); });

    el.zoomOutBtn.addEventListener('click', function () { Gestures.updateZoom(state.zoom - 0.5); });
    el.zoomInBtn.addEventListener('click', function () { Gestures.updateZoom(state.zoom + 0.5); });
    el.zoomFitBtn.addEventListener('click', function () { Gestures.updateZoom(1); });
    el.grabHandBtn.addEventListener('click', Actions.toggleGrabHand);

    el.trashBtn.addEventListener('click', Actions.trashActivePhoto);
    el.restoreBtn.addEventListener('click', Actions.restoreActiveTrashPhoto);
    el.trashViewBtn.addEventListener('click', async function () {
      if (!state.sourceDir) return;
      if (!state.viewingTrash) {
        try {
          await S.FS.ensureTrashDir();
        } catch (err) {
          Utils.showError(err && err.message ? err.message : 'Could not open ' + S.CONFIG.TRASH_DIR_NAME + '.');
          return;
        }
      }
      state.viewingTrash = !state.viewingTrash;
      Utils.setDockOpen(false);
      await Actions.reloadActiveFolder();
    });

    el.toastUndoBtn.addEventListener('click', Actions.undoLastAction);
    el.dockUndoBtn.addEventListener('click', Actions.undoLastAction);
    el.emptyUndoBtn.addEventListener('click', Actions.undoLastAction);

    el.themeToggleBtn.addEventListener('click', function () {
      Utils.applyTheme(state.theme === 'dark' ? 'light' : 'dark', true);
    });
    el.dockToggleBtn.addEventListener('click', function () {
      Utils.setDockOpen(!el.dock.classList.contains('is-open'));
    });
    el.dockCloseBtn.addEventListener('click', function () { Utils.setDockOpen(false); });
    el.dockBackdrop.addEventListener('click', function () { Utils.setDockOpen(false); });
    el.errorDismissBtn.addEventListener('click', Utils.clearError);
    el.restoreWorkspaceBtn.addEventListener('click', Actions.restoreSavedWorkspace);
    el.emptyClearFilterBtn.addEventListener('click', function () { S.Tags.clearFilters(); });

    if (typeof Utils.MOBILE_DOCK_QUERY.addEventListener === 'function') {
      Utils.MOBILE_DOCK_QUERY.addEventListener('change', Utils.syncDockInert);
    }

    document.addEventListener('keydown', function (e) {
      if (document.querySelector('dialog[open]')) return;

      var tag = e.target && e.target.tagName ? e.target.tagName.toLowerCase() : '';
      if (tag === 'input' || tag === 'textarea' || tag === 'select') return;

      if (e.key === 'Escape' && el.dock.classList.contains('is-open')) {
        Utils.setDockOpen(false);
        return;
      }

      if (e.key === 'ArrowRight') {
        e.preventDefault();
        Actions.selectPhoto(state.activeIndex + 1);
        return;
      }
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        Actions.selectPhoto(state.activeIndex - 1);
        return;
      }

      // Block key repeat on move, trash, undo, and toggle keys to prevent accidental chains.
      if (e.repeat) return;

      if (S.Tags && S.Tags.handleShortcut(e)) {
        e.preventDefault();
        return;
      }

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        Actions.undoLastAction();
        return;
      }
      if ((e.key === 'Delete' || e.key === 'Backspace') && !state.viewingTrash && state.photos.length > 0) {
        e.preventDefault();
        Actions.trashActivePhoto();
        return;
      }
      if (e.key.toLowerCase() === 'z' && !e.ctrlKey && !e.metaKey) {
        e.preventDefault();
        Gestures.updateZoom(state.zoom > 1 ? 1 : 2);
        return;
      }
      if (e.key.toLowerCase() === 'g' && !e.ctrlKey && !e.metaKey && !e.altKey) {
        e.preventDefault();
        Actions.toggleGrabHand();
        return;
      }
      if (e.key.toLowerCase() === 'o' && !e.ctrlKey && !e.metaKey) {
        e.preventDefault();
        Actions.openLocalFolderPicker();
        return;
      }
      if (/^[1-9]$/.test(e.key) && !e.ctrlKey && !e.metaKey && !e.altKey) {
        var idx = Number(e.key) - 1;
        if (state.destinations[idx] && state.photos.length > 0) {
          e.preventDefault();
          Actions.moveActivePhotoTo(idx);
        }
      }
    });
  }

  function init() {
    S.Utils.cacheElements();
    applyConfigCopy();
    S.Utils.applyTheme(S.Utils.loadSavedTheme(), false);
    S.Utils.syncDockInert();
    S.Gestures.initGestures();
    bindEvents();

    if (!S.FS.hasFsApi()) {
      S.el.browserSupportWarning.hidden = false;
    }
    S.Tags.init();
    S.Render.renderStage();
    S.Render.renderDestinations();
    S.Actions.initWorkspaceRestore();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
