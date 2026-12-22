(function () {
  'use strict';

  var S = window.Spertable = window.Spertable || {};
  var subfolderSeq = 0;

  function setGrabHand(enabled, announce) {
    S.state.grabHand = Boolean(enabled);
    if (!S.state.grabHand && S.Gestures && typeof S.Gestures.cancelActiveGesture === 'function') {
      S.Gestures.cancelActiveGesture();
    }
    S.Render.renderGrabHandState();
    if (announce) {
      S.Utils.showToast(
        S.state.grabHand
          ? 'Grab Hand mode: drag to pan'
          : 'Tap Nav mode: grab off, tap left or right for prev/next',
        { duration: 2400 }
      );
    }
  }

  function toggleGrabHand() {
    setGrabHand(!S.state.grabHand, true);
  }

  function selectPhoto(nextIndex, velocityX) {
    var state = S.state;
    if (state.photos.length === 0) return;
    var clamped = Math.max(0, Math.min(state.photos.length - 1, nextIndex));
    if (clamped === state.activeIndex && state.panX === 0 && state.panY === 0) return;

    var direction = clamped > state.activeIndex ? 1 : -1;
    var keepZoom = !state.grabHand && state.zoom > 1;
    state.activeIndex = clamped;

    if (keepZoom) {
      S.Render.renderStage();
      S.Render.updateFilmstripActive();
      var keptPan = S.Gestures.clampPan(state.panX, state.panY, state.zoom);
      S.Gestures.setFrameImmediate(keptPan.x, keptPan.y);
      return;
    }

    S.Gestures.updateZoom(1, false);
    S.Render.renderStage();
    S.Render.updateFilmstripActive();

    if (!S.Physics.prefersReducedMotion()) {
      S.Gestures.setFrameImmediate(direction * 34, 0);
      S.Gestures.springTo(0, 0, {
        damping: 1.0,
        response: 0.34,
        vx: typeof velocityX === 'number' ? velocityX : 0
      });
    } else {
      S.Gestures.setFrameImmediate(0, 0);
    }
  }

  var SORT_LABELS = { name: 'Name', newest: 'Newest', oldest: 'Oldest', largest: 'Largest' };

  function sortLabel(value) {
    return SORT_LABELS[value] || 'Name';
  }

  function hasActiveFilters() {
    var state = S.state;
    return (state.filterColors && state.filterColors.length > 0) ||
      (state.filterTech && state.filterTech.length > 0);
  }

  function filterList(list) {
    if (!S.Tags || !hasActiveFilters()) return list.slice();
    return list.filter(function (photo) { return S.Tags.matches(photo); });
  }

  function changeSort(nextSort) {
    var state = S.state;
    state.sort = nextSort;
    if (S.el.sortTriggerValue) S.el.sortTriggerValue.textContent = sortLabel(nextSort);
    if (state.allPhotos.length > 0) {
      var current = state.photos[state.activeIndex];
      var currentName = current ? current.name : null;
      state.allPhotos = S.Utils.sortPhotos(state.allPhotos, state.sort);
      state.photos = filterList(state.allPhotos);
      if (currentName) {
        var found = state.photos.findIndex(function (p) { return p.name === currentName; });
        state.activeIndex = found >= 0 ? found : 0;
      } else {
        state.activeIndex = 0;
      }
      S.Gestures.updateZoom(1, false);
      S.Render.renderStage();
      S.Render.renderFilmstrip();
    }
  }

  function refreshFilteredPhotos() {
    var state = S.state;
    var current = state.photos[state.activeIndex];
    var currentName = current ? current.name : null;
    state.photos = filterList(state.allPhotos);
    if (currentName) {
      var found = state.photos.findIndex(function (p) { return p.name === currentName; });
      state.activeIndex = found >= 0 ? found : 0;
    } else {
      state.activeIndex = 0;
    }
    S.Gestures.updateZoom(1, false);
    S.Render.renderStage();
    S.Render.renderFilmstrip();
  }

  async function reloadActiveFolder(keepName) {
    var state = S.state;
    var el = S.el;
    var seq = ++state.loadSeq;
    var dirHandle = state.viewingTrash ? state.trashDir : state.sourceDir;
    S.Utils.clearError();

    if (!dirHandle) {
      S.Utils.revokePhotos(state.allPhotos);
      state.allPhotos = [];
      state.photos = [];
      state.activeIndex = 0;
      await S.FS.refreshCounts();
      S.Render.renderStage();
      S.Render.renderFilmstrip();
      S.Render.renderDestinations();
      return;
    }

    el.stageEmpty.hidden = true;
    el.photoFrame.hidden = true;
    el.stageBar.hidden = true;
    el.stageLoading.hidden = false;

    try {
      var list = await S.FS.listPhotosFromDir(dirHandle);
      if (seq !== state.loadSeq) {
        S.Utils.revokePhotos(list);
        return;
      }
      S.Utils.revokePhotos(state.allPhotos);
      state.allPhotos = S.Utils.sortPhotos(list, state.sort);
      state.photos = filterList(state.allPhotos);

      if (keepName) {
        var idx = state.photos.findIndex(function (p) { return p.name === keepName; });
        state.activeIndex = idx >= 0 ? idx : Math.min(state.activeIndex, Math.max(0, state.photos.length - 1));
      } else {
        state.activeIndex = 0;
      }

      S.FS.refreshCounts().then(function (applied) {
        if (!applied || seq !== state.loadSeq) return;
        S.Render.updateDestinationStates();
        if (S.el.trashCount) S.el.trashCount.textContent = String(state.trashCount || 0);
      }).catch(function () {});
      S.Gestures.updateZoom(1, false);
      S.Render.renderStage();
      S.Render.renderFilmstrip();
      S.Render.renderDestinations();
    } catch (err) {
      if (seq !== state.loadSeq) return;
      el.stageLoading.hidden = true;
      S.Utils.showError(err && err.message ? err.message : 'Could not read folder.');
      S.Render.renderStage();
    }
  }

  async function openLocalFolderPicker() {
    var state = S.state;
    S.Utils.clearError();
    if (!S.FS.hasFsApi()) {
      S.el.browserSupportWarning.hidden = false;
      S.Utils.showError('This browser does not support direct local folder access. Open index.html directly in Chrome or Edge.');
      return;
    }
    try {
      var handle = await window.showDirectoryPicker({ mode: 'readwrite' });
      S.Sample.revokeSampleWorkspace();
      state.mode = 'fs';
      state.sourceDir = handle;
      state.trashDir = null;
      state.viewingTrash = false;
      state.destinations = [];
      state.history = [];
      state.pendingWorkspace = null;
      if (S.el.restoreBanner) S.el.restoreBanner.hidden = true;
      persistWorkspace();
      await reloadActiveFolder();
      S.Utils.showToast('Opened ' + handle.name, { duration: 2800 });
    } catch (err) {
      if (err && err.name === 'AbortError') return;
      if (err && err.name === 'SecurityError') {
        S.el.browserSupportWarning.hidden = false;
        S.Utils.showError('Browser blocked folder picker inside this frame. Download and open index.html directly in Chrome or Edge.');
        return;
      }
      S.Utils.showError(err && err.message ? err.message : 'Could not open folder.');
    }
  }

  async function addDestinationHandle(handle, originLabel) {
    var state = S.state;
    if (state.sourceDir && await S.FS.isSameDir(handle, state.sourceDir)) {
      throw new Error('Cannot pin the currently open source folder as a destination.');
    }
    for (var i = 0; i < state.destinations.length; i += 1) {
      if (await S.FS.isSameDir(handle, state.destinations[i].handle)) {
        throw new Error('"' + handle.name + '" is already pinned.');
      }
    }
    var dest = {
      label: handle.name,
      originLabel: originLabel || (handle.kind === 'virtual' ? 'Sample subfolder' : 'Local folder'),
      handle: handle,
      count: undefined
    };
    state.destinations.push(dest);
    S.Render.renderDestinations();
    persistWorkspace();
    S.FS.countPhotosInDir(handle).then(function (count) {
      if (count === null || state.destinations.indexOf(dest) < 0) return;
      dest.count = count;
      S.Render.updateDestinationStates();
    }).catch(function () {});
  }

  function revokeSinglePhoto(photo) {
    if (!photo) return;
    if (photo.url && photo.ownsUrl) URL.revokeObjectURL(photo.url);
    if (photo.thumbUrl && photo.ownsThumbUrl) URL.revokeObjectURL(photo.thumbUrl);
  }

  // Saved handles let the next session reopen the same source and destinations.
  function persistWorkspace() {
    var state = S.state;
    if (!S.Persist || state.mode !== 'fs' || !state.sourceDir) return;
    if (typeof state.sourceDir.queryPermission !== 'function') return;
    S.Persist.saveWorkspace({
      source: state.sourceDir,
      destinations: state.destinations.map(function (d) {
        return { label: d.label, originLabel: d.originLabel, handle: d.handle };
      })
    });
  }

  function canReuse(handle) {
    if (!handle || typeof handle.queryPermission !== 'function') return Promise.resolve(false);
    return handle.queryPermission({ mode: 'readwrite' })
      .then(function (result) { return result === 'granted'; })
      .catch(function () { return false; });
  }

  function requestReuse(handle) {
    if (!handle || typeof handle.requestPermission !== 'function') return Promise.resolve(false);
    return handle.requestPermission({ mode: 'readwrite' })
      .then(function (result) { return result === 'granted'; })
      .catch(function () { return false; });
  }

  async function restoreWorkspace(ws) {
    var state = S.state;
    S.Sample.revokeSampleWorkspace();
    state.mode = 'fs';
    state.sourceDir = ws.source;
    state.trashDir = null;
    state.viewingTrash = false;
    state.history = [];
    state.destinations = [];
    var savedDestinations = Array.isArray(ws.destinations) ? ws.destinations : [];
    for (var i = 0; i < savedDestinations.length; i += 1) {
      var d = savedDestinations[i];
      if (!d || !d.handle) continue;
      state.destinations.push({
        label: d.label || d.handle.name || 'Folder',
        originLabel: d.originLabel || 'Local folder',
        handle: d.handle,
        count: await S.FS.countPhotosInDir(d.handle)
      });
    }
    await reloadActiveFolder();
    S.Render.renderDestinations();
  }

  async function initWorkspaceRestore() {
    if (!S.Persist || !S.el.restoreBanner) return;
    var ws = await S.Persist.loadWorkspace();
    if (!ws || !ws.source || typeof ws.source.queryPermission !== 'function') return;
    if (await canReuse(ws.source)) {
      await restoreWorkspace(ws);
    } else {
      S.state.pendingWorkspace = ws;
      S.el.restoreBanner.hidden = false;
    }
  }

  async function restoreSavedWorkspace() {
    var ws = S.state.pendingWorkspace;
    if (!ws) return;
    if (!(await requestReuse(ws.source))) {
      S.Utils.showError('Folder access was not granted. Open the folder again.');
      return;
    }
    var destinations = Array.isArray(ws.destinations) ? ws.destinations : [];
    for (var i = 0; i < destinations.length; i += 1) {
      if (destinations[i] && destinations[i].handle) await requestReuse(destinations[i].handle);
    }
    S.state.pendingWorkspace = null;
    S.el.restoreBanner.hidden = true;
    await restoreWorkspace(ws);
    S.Utils.showToast('Restored last folders', { duration: 2800 });
  }

  async function resetSavedWorkspace() {
    if (S.Persist) await S.Persist.clearWorkspace();
    if (S.Sample) S.Sample.revokeSampleWorkspace();
    var state = S.state;
    state.pendingWorkspace = null;
    if (S.el.restoreBanner) S.el.restoreBanner.hidden = true;
    state.mode = 'none';
    state.sourceDir = null;
    state.trashDir = null;
    state.viewingTrash = false;
    state.destinations = [];
    state.history = [];
    state.activeIndex = 0;
    await reloadActiveFolder();
    S.Render.renderDestinations();
    S.Utils.showToast('Saved folders cleared', { duration: 2800 });
  }

  async function moveActivePhotoTo(destIndex) {
    var state = S.state;
    if (state.busyAction || state.photos.length === 0) return;
    var dest = state.destinations[destIndex];
    var photo = state.photos[state.activeIndex];
    if (!dest || !photo) return;

    state.busyAction = true;
    S.Render.updateDestinationStates();
    S.Utils.clearError();

    try {
      var removedIndex = state.activeIndex;
      var result = await S.FS.safeMoveEntry(photo.name, photo.dirHandle, dest.handle);
      state.photos.splice(removedIndex, 1);
      var allIdx = state.allPhotos.indexOf(photo);
      if (allIdx >= 0) state.allPhotos.splice(allIdx, 1);
      if (state.activeIndex >= state.photos.length) {
        state.activeIndex = Math.max(0, state.photos.length - 1);
      }
      S.Render.removeFilmstripPhoto(removedIndex);
      revokeSinglePhoto(photo);

      if (typeof dest.count === 'number') dest.count += 1;
      if (state.viewingTrash) state.trashCount = Math.max(0, state.trashCount - 1);

      var summary = result.renamed
        ? 'Moved ' + photo.name + ' as ' + result.toName + ' to ' + dest.label
        : 'Moved ' + photo.name + ' to ' + dest.label;

      state.history.push({
        fromDir: result.fromDir,
        toDir: result.toDir,
        fromName: result.fromName,
        toName: result.toName,
        summary: summary
      });

      S.Gestures.updateZoom(1, false);
      S.Render.renderStage();
      S.Utils.showToast(summary, { showUndo: true });
    } catch (err) {
      S.Utils.showError(err && err.message ? err.message : 'Move failed.');
      S.Gestures.springTo(0, 0, { damping: 0.85, response: 0.35 });
    } finally {
      state.busyAction = false;
      S.Render.updateDestinationStates();
      S.Render.renderLastAction();
    }
  }

  async function trashActivePhoto() {
    var state = S.state;
    if (state.busyAction || state.photos.length === 0 || state.viewingTrash) return;
    var photo = state.photos[state.activeIndex];
    if (!photo) return;

    state.busyAction = true;
    S.el.trashBtn.disabled = true;
    S.Utils.clearError();

    try {
      var removedIndex = state.activeIndex;
      var trashDir = await S.FS.ensureTrashDir();
      var result = await S.FS.safeMoveEntry(photo.name, photo.dirHandle, trashDir);
      state.photos.splice(removedIndex, 1);
      var allIdx = state.allPhotos.indexOf(photo);
      if (allIdx >= 0) state.allPhotos.splice(allIdx, 1);
      if (state.activeIndex >= state.photos.length) {
        state.activeIndex = Math.max(0, state.photos.length - 1);
      }
      S.Render.removeFilmstripPhoto(removedIndex);
      revokeSinglePhoto(photo);

      state.trashCount = (state.trashCount || 0) + 1;

      var summary = 'Moved ' + photo.name + ' to ' + S.CONFIG.TRASH_DIR_NAME;
      state.history.push({
        fromDir: result.fromDir,
        toDir: result.toDir,
        fromName: result.fromName,
        toName: result.toName,
        summary: summary
      });

      S.Gestures.updateZoom(1, false);
      S.Render.renderStage();
      S.Render.updateDestinationStates();
      S.Utils.showToast(summary, { showUndo: true });
    } catch (err) {
      S.Utils.showError(err && err.message ? err.message : 'Could not move photo to ' + S.CONFIG.TRASH_DIR_NAME + '.');
      S.Gestures.springTo(0, 0, { damping: 0.85, response: 0.35 });
    } finally {
      state.busyAction = false;
      S.el.trashBtn.disabled = false;
      S.Render.renderLastAction();
    }
  }

  async function restoreActiveTrashPhoto() {
    var state = S.state;
    if (state.busyAction || state.photos.length === 0 || !state.viewingTrash || !state.sourceDir) return;
    var photo = state.photos[state.activeIndex];
    if (!photo) return;

    state.busyAction = true;
    S.el.restoreBtn.disabled = true;
    S.Utils.clearError();

    try {
      var removedIndex = state.activeIndex;
      var result = await S.FS.safeMoveEntry(photo.name, state.trashDir, state.sourceDir);
      state.photos.splice(removedIndex, 1);
      var allIdx = state.allPhotos.indexOf(photo);
      if (allIdx >= 0) state.allPhotos.splice(allIdx, 1);
      if (state.activeIndex >= state.photos.length) {
        state.activeIndex = Math.max(0, state.photos.length - 1);
      }
      S.Render.removeFilmstripPhoto(removedIndex);
      revokeSinglePhoto(photo);

      state.trashCount = Math.max(0, (state.trashCount || 0) - 1);

      var summary = 'Restored ' + result.toName + ' to ' + state.sourceDir.name;
      state.history.push({
        fromDir: result.fromDir,
        toDir: result.toDir,
        fromName: result.fromName,
        toName: result.toName,
        summary: summary
      });

      S.Gestures.updateZoom(1, false);
      S.Render.renderStage();
      S.Render.updateDestinationStates();
      S.Utils.showToast(summary, { showUndo: true });
    } catch (err) {
      S.Utils.showError(err && err.message ? err.message : 'Restore failed.');
    } finally {
      state.busyAction = false;
      S.el.restoreBtn.disabled = false;
      S.Render.renderLastAction();
    }
  }

  async function undoLastAction() {
    var state = S.state;
    var last = state.history[state.history.length - 1];
    if (!last || state.busyAction) return;

    state.busyAction = true;
    S.Utils.clearError();

    try {
      var undone = await S.FS.safeMoveEntry(last.toName, last.toDir, last.fromDir);
      state.history.pop();
      await reloadActiveFolder(undone.toName);
      S.Utils.showToast('Restored ' + undone.toName, { showUndo: false, duration: 3500 });
    } catch (err) {
      S.Utils.showError(err && err.message ? err.message : 'Undo failed.');
    } finally {
      state.busyAction = false;
      S.Render.updateDestinationStates();
      S.Render.renderLastAction();
    }
  }

  function removeDestination(idx) {
    var removed = S.state.destinations.splice(idx, 1)[0];
    S.Render.renderDestinations();
    persistWorkspace();
    if (removed) {
      S.Utils.showToast('Removed ' + removed.label + ' from destinations', { duration: 2800 });
    }
  }

  async function openAddFolderDialog() {
    var state = S.state;
    var el = S.el;
    var copy = S.CONFIG.COPY;
    var hasSource = Boolean(state.sourceDir);
    var canPickDisk = S.FS.hasFsApi() && state.mode !== 'sample';

    el.dialogError.hidden = true;
    el.mkdirInput.removeAttribute('aria-invalid');
    el.mkdirInput.value = '';
    el.mkdirInput.disabled = !hasSource;
    el.mkdirSubmitBtn.disabled = !hasSource;
    el.pickAnyFolderBtn.disabled = !canPickDisk;

    if (state.mode === 'sample') {
      el.pickAnyHint.textContent = copy.pickAnyHintSample;
    } else if (!S.FS.hasFsApi()) {
      el.pickAnyHint.textContent = copy.pickAnyHintUnsupported;
    } else {
      el.pickAnyHint.textContent = copy.pickAnyHintFs;
    }

    el.subfolderList.replaceChildren();
    if (!hasSource) {
      var noSrc = document.createElement('p');
      noSrc.className = 'dir-empty';
      noSrc.textContent = 'Open a local folder (or click Try Sample Photos) to browse or create subfolders.';
      el.subfolderList.appendChild(noSrc);
    } else {
      var loading = document.createElement('p');
      loading.className = 'dir-empty';
      loading.textContent = 'Reading subfolders...';
      el.subfolderList.appendChild(loading);
    }

    if (!el.addFolderDialog.open) el.addFolderDialog.showModal();
    if (!hasSource) return;

    // The dialog is already visible; a slow folder must not delay it.
    var seq = ++subfolderSeq;
    try {
      var subs = await S.FS.listSubfolders(state.sourceDir);
      if (seq !== subfolderSeq || !el.addFolderDialog.open) return;
      el.subfolderList.replaceChildren();
      if (subs.length === 0) {
        var none = document.createElement('p');
        none.className = 'dir-empty';
        none.textContent = 'No subfolders yet. Create one below.';
        el.subfolderList.appendChild(none);
      } else {
        for (var i = 0; i < subs.length; i += 1) {
          (function (sub) {
            var item = document.createElement('div');
            item.className = 'dir-list-item';
            item.setAttribute('role', 'listitem');

            var btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'dir-item';

            var left = document.createElement('span');
            left.className = 'dir-item-left';
            left.innerHTML = '<svg class="icon" viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M3 7a2 2 0 0 1 2-2h4.2a2 2 0 0 1 1.4.58l1.2 1.2a2 2 0 0 0 1.4.58H19a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/></svg>';

            var label = document.createElement('span');
            label.textContent = sub.name;
            left.appendChild(label);

            var tag = document.createElement('span');
            tag.className = 'dir-item-tag';
            tag.textContent = 'Pin';
            btn.appendChild(left);
            btn.appendChild(tag);

            btn.addEventListener('click', async function () {
              el.dialogError.hidden = true;
              try {
                await addDestinationHandle(sub.handle, state.mode === 'sample' ? 'Sample folder' : 'Subfolder of ' + state.sourceDir.name);
                el.addFolderDialog.close();
                S.Utils.showToast('Pinned ' + sub.name, { duration: 2800 });
              } catch (err) {
                el.dialogError.textContent = err.message;
                el.dialogError.hidden = false;
              }
            });

            item.appendChild(btn);
            el.subfolderList.appendChild(item);
          })(subs[i]);
        }
      }
    } catch (err) {
      if (seq !== subfolderSeq) return;
      el.subfolderList.replaceChildren();
      var fail = document.createElement('p');
      fail.className = 'dir-empty';
      fail.textContent = 'Could not read subfolders.';
      el.subfolderList.appendChild(fail);
    }
  }

  S.Actions = {
    setGrabHand: setGrabHand,
    toggleGrabHand: toggleGrabHand,
    selectPhoto: selectPhoto,
    changeSort: changeSort,
    reloadActiveFolder: reloadActiveFolder,
    openLocalFolderPicker: openLocalFolderPicker,
    addDestinationHandle: addDestinationHandle,
    moveActivePhotoTo: moveActivePhotoTo,
    trashActivePhoto: trashActivePhoto,
    restoreActiveTrashPhoto: restoreActiveTrashPhoto,
    undoLastAction: undoLastAction,
    removeDestination: removeDestination,
    openAddFolderDialog: openAddFolderDialog,
    initWorkspaceRestore: initWorkspaceRestore,
    restoreSavedWorkspace: restoreSavedWorkspace,
    resetSavedWorkspace: resetSavedWorkspace,
    refreshFilteredPhotos: refreshFilteredPhotos
  };
})();
