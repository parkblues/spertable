(function () {
  'use strict';

  var S = window.Spertable = window.Spertable || {};
  var thumbObserver = null;
  var THUMB_CONCURRENCY = 2;
  var thumbQueue = [];
  var thumbRunning = 0;

  function renderGrabHandState() {
    var el = S.el;
    var state = S.state;
    if (!el.grabHandBtn) return;

    var grab = Boolean(state.grabHand);
    el.grabHandBtn.setAttribute('aria-pressed', String(grab));
    el.grabHandBtn.setAttribute(
      'aria-label',
      grab
        ? 'Grab hand mode active. Press G to switch to tap navigation.'
        : 'Tap navigation mode active. Tap left or right to change photos. Press G to enable grab hand.'
    );
    el.grabHandBtn.title = grab ? 'Grab Hand mode (G)' : 'Tap Nav mode (G)';
    el.grabHandLabel.textContent = grab ? 'Grab' : 'Tap Nav';
    el.handIconGrab.hidden = !grab;
    el.handIconNav.hidden = grab;
    el.grabHandBtn.classList.toggle('is-active', !grab || state.zoom > 1);
    el.photoFrame.classList.toggle('no-grab-mode', !grab);
    el.stageViewport.classList.toggle('no-grab-mode', !grab);
  }

  function renderPhotoExif(photo) {
    var el = S.el;
    if (!el.photoExif) return;
    if (!photo) {
      el.photoExif.textContent = '';
      el.photoExif.title = '';
      return;
    }
    if (photo.meta) {
      el.photoExif.textContent = photo.meta.summaryLine;
      el.photoExif.title = photo.meta.tooltipText;
      prefetchNextMetadata();
      return;
    }
    var fallbackDate = S.Exif.formatPhotoDate(photo.mtimeMs);
    el.photoExif.textContent = fallbackDate ? fallbackDate + ' | Reading metadata...' : 'Reading metadata...';
    el.photoExif.title = '';
    S.Exif.readPhotoMetadata(photo).then(function (meta) {
      if (!meta || S.state.photos[S.state.activeIndex] !== photo) return;
      el.photoExif.textContent = meta.summaryLine;
      el.photoExif.title = meta.tooltipText;
    });
    prefetchNextMetadata();
  }

  // Warm the next photo's header while the user studies the current one.
  function prefetchNextMetadata() {
    var next = S.state.photos[S.state.activeIndex + 1];
    if (!next || next.meta || next.metaPromise || next.prefetchQueued) return;
    next.prefetchQueued = true;
    var run = function () {
      next.prefetchQueued = false;
      S.Exif.readPhotoMetadata(next).catch(function () {});
    };
    if (typeof window.requestIdleCallback === 'function') {
      window.requestIdleCallback(run, { timeout: 1500 });
    } else {
      window.setTimeout(run, 200);
    }
  }

  function updateSpecs() {
    var el = S.el;
    var photo = S.state.photos[S.state.activeIndex];
    if (!photo) {
      el.photoSpecs.textContent = '';
      return;
    }
    var parts = [];
    if (el.stagePhoto.naturalWidth > 0 && el.stagePhoto.naturalHeight > 0) {
      parts.push(el.stagePhoto.naturalWidth + ' x ' + el.stagePhoto.naturalHeight);
    }
    var sizeText = S.Utils.formatBytes(photo.size);
    if (sizeText) parts.push(sizeText);
    el.photoSpecs.textContent = parts.join(' | ');
  }

  function renderLastAction() {
    var el = S.el;
    var state = S.state;
    var last = state.history[state.history.length - 1];
    if (!last) {
      el.lastActionCard.hidden = true;
      el.emptyUndoBtn.hidden = true;
      return;
    }
    el.lastActionCard.hidden = false;
    el.lastActionSummary.textContent = last.summary;
    el.dockUndoBtn.disabled = state.busyAction;
    el.emptyUndoBtn.hidden = false;
  }

  function renderStage() {
    var el = S.el;
    var state = S.state;
    var copy = S.CONFIG.COPY;
    var trashName = S.CONFIG.TRASH_DIR_NAME;
    var hasSource = Boolean(state.sourceDir);
    var activeDir = state.viewingTrash ? state.trashDir : state.sourceDir;
    var count = state.photos.length;

    el.demoModeTag.hidden = state.mode !== 'sample';
    el.activeFolderLabel.textContent = !hasSource
      ? copy.openFolderLabel
      : (state.viewingTrash ? trashName : activeDir.name);

    if (!hasSource) {
      el.statusFolderPath.textContent = 'No folder open';
    } else if (state.mode === 'sample') {
      el.statusFolderPath.textContent = state.viewingTrash
        ? 'Sample Workspace / ' + trashName
        : 'Sample Workspace / Inbox';
    } else {
      el.statusFolderPath.textContent = state.viewingTrash
        ? state.sourceDir.name + ' / ' + trashName
        : state.sourceDir.name;
    }

    el.trashViewBtn.disabled = !hasSource;
    el.trashViewBtn.classList.toggle('is-active', state.viewingTrash);
    el.trashViewLabel.textContent = state.viewingTrash
      ? 'Back to ' + (state.sourceDir ? state.sourceDir.name : 'Source')
      : 'View ' + trashName;
    el.trashViewBtn.title = el.trashViewLabel.textContent;
    el.trashCount.textContent = String(state.trashCount || 0);

    el.trashBtn.hidden = state.viewingTrash;
    el.restoreBtn.hidden = !state.viewingTrash;

    if (count === 0) {
      el.stagePhoto.removeAttribute('src');
      el.photoFrame.hidden = true;
      el.stageBar.hidden = true;
      el.prevPhotoBtn.hidden = true;
      el.nextPhotoBtn.hidden = true;
      el.stageLoading.hidden = true;
      el.stageEmpty.hidden = false;
      el.emptyClearFilterBtn.hidden = true;

      var filteredOut = hasSource && state.allPhotos.length > 0 &&
        ((state.filterColors || []).length > 0 || (state.filterTech || []).length > 0);

      if (filteredOut) {
        el.emptyTitle.textContent = 'No photos match these tags';
        el.emptyBody.textContent = 'Clear a filter or choose another tag combination.';
        el.emptyNote.hidden = true;
        el.emptyOpenBtn.textContent = 'Open Another Folder';
        el.trySampleBtn.hidden = true;
        el.emptyBackBtn.hidden = true;
        el.emptyClearFilterBtn.hidden = false;
      } else if (!hasSource) {
        el.emptyTitle.textContent = copy.emptyTitleNoFolder;
        el.emptyBody.textContent = copy.emptyBodyNoFolder;
        el.emptyNote.hidden = false;
        el.emptyNote.textContent = copy.emptyNoteTrash;
        el.emptyOpenBtn.textContent = copy.openFolderLabel;
        el.trySampleBtn.hidden = false;
        el.emptyBackBtn.hidden = true;
      } else if (state.viewingTrash) {
        el.emptyTitle.textContent = copy.emptyTitleTrash;
        el.emptyBody.textContent = copy.emptyBodyTrash;
        el.emptyNote.hidden = true;
        el.emptyOpenBtn.textContent = 'Open Another Folder';
        el.trySampleBtn.hidden = true;
        el.emptyBackBtn.hidden = false;
        el.emptyBackBtn.textContent = 'Back to ' + state.sourceDir.name;
      } else {
        el.emptyTitle.textContent = copy.emptyTitleDone;
        el.emptyBody.textContent = activeDir.name + ' has no supported image files left. Open another folder, view ' + trashName + ', or undo the last action.';
        el.emptyNote.hidden = true;
        el.emptyOpenBtn.textContent = 'Open Another Folder';
        el.trySampleBtn.hidden = true;
        el.emptyBackBtn.hidden = true;
      }
      renderLastAction();
      if (S.Tags) S.Tags.sync();
      return;
    }

    state.activeIndex = Math.max(0, Math.min(count - 1, state.activeIndex));
    var photo = state.photos[state.activeIndex];

    el.stageEmpty.hidden = true;
    el.stageLoading.hidden = true;
    el.photoFrame.hidden = false;
    el.stageBar.hidden = false;
    el.prevPhotoBtn.hidden = count < 2;
    el.nextPhotoBtn.hidden = count < 2;
    el.prevPhotoBtn.disabled = state.activeIndex === 0;
    el.nextPhotoBtn.disabled = state.activeIndex >= count - 1;

    if (el.stagePhoto.getAttribute('src') !== photo.url) {
      el.stagePhoto.setAttribute('src', photo.url);
    }
    el.stagePhoto.setAttribute('alt', photo.name);
    el.photoCounter.textContent = (state.activeIndex + 1) + ' / ' + count;
    el.photoName.textContent = photo.name;
    updateSpecs();
    renderPhotoExif(photo);
    renderGrabHandState();
    renderLastAction();
    if (S.Tags) S.Tags.sync();
  }

  function makeThumbnail(photo) {
    var ext = S.Utils.extOf(photo.name);
    if (ext === '.svg' || !photo.file || typeof createImageBitmap !== 'function') {
      return Promise.resolve({ url: photo.url, owns: false });
    }
    var maxEdge = S.CONFIG.THUMB_MAX_SIZE || 128;
    return createImageBitmap(photo.file, { resizeWidth: maxEdge, resizeQuality: 'high' })
      .catch(function () { return createImageBitmap(photo.file); })
      .then(function (bitmap) {
        var scale = Math.min(1, maxEdge / Math.max(bitmap.width, bitmap.height));
        var w = Math.max(1, Math.round(bitmap.width * scale));
        var h = Math.max(1, Math.round(bitmap.height * scale));
        var canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        canvas.getContext('2d').drawImage(bitmap, 0, 0, w, h);
        if (typeof bitmap.close === 'function') bitmap.close();
        return new Promise(function (resolve) {
          canvas.toBlob(resolve, 'image/jpeg', 0.8);
        });
      })
      .then(function (blob) {
        return blob ? { url: URL.createObjectURL(blob), owns: true } : { url: photo.url, owns: false };
      })
      .catch(function () {
        return { url: photo.url, owns: false };
      });
  }

  function pumpThumbQueue() {
    while (thumbRunning < THUMB_CONCURRENCY && thumbQueue.length > 0) {
      var job = thumbQueue.shift();
      thumbRunning += 1;
      makeThumbnail(job.photo).then(
        function (result) { job.resolve(result); },
        function () { job.resolve({ url: job.photo.url, owns: false }); }
      ).then(function () {
        thumbRunning -= 1;
        pumpThumbQueue();
      });
    }
  }

  // One shared promise per photo, so a rebuilt filmstrip never loses a thumbnail
  // that was still decoding when its <img> was replaced.
  function thumbPromiseFor(photo) {
    if (photo.thumbPromise) return photo.thumbPromise;
    photo.thumbPromise = new Promise(function (resolve) {
      thumbQueue.push({ photo: photo, resolve: resolve });
      pumpThumbQueue();
    }).then(function (result) {
      var stillListed = S.state.photos.indexOf(photo) >= 0 || S.state.allPhotos.indexOf(photo) >= 0;
      if (result.owns && !stillListed) {
        URL.revokeObjectURL(result.url);
        return photo.url;
      }
      photo.thumbUrl = result.url;
      photo.ownsThumbUrl = result.owns;
      return result.url;
    });
    return photo.thumbPromise;
  }

  function ensureThumbnail(photo, imgEl) {
    if (!photo || !imgEl) return;
    if (photo.thumbUrl) {
      if (imgEl.getAttribute('src') !== photo.thumbUrl) imgEl.src = photo.thumbUrl;
      return;
    }
    thumbPromiseFor(photo).then(function (url) {
      if (!imgEl.isConnected) return;
      if (imgEl.getAttribute('src') !== url) imgEl.src = url;
    });
  }

  function disconnectThumbObserver() {
    if (thumbObserver) {
      thumbObserver.disconnect();
      thumbObserver = null;
    }
  }

  function setupThumbObserver() {
    disconnectThumbObserver();
    if (typeof IntersectionObserver !== 'function') return;
    thumbObserver = new IntersectionObserver(function (entries) {
      for (var i = 0; i < entries.length; i += 1) {
        var entry = entries[i];
        if (!entry.isIntersecting) continue;
        var img = entry.target;
        var idx = Number(img.dataset.photoIndex);
        var photo = S.state.photos[idx];
        if (photo) ensureThumbnail(photo, img);
        thumbObserver.unobserve(img);
      }
    }, { root: S.el.filmstrip, rootMargin: '200px' });
  }

  function scrollActiveThumbIntoView() {
    var active = S.el.filmstrip.querySelector('[aria-current="true"]');
    if (active && typeof active.scrollIntoView === 'function') {
      active.scrollIntoView({
        behavior: S.Physics.prefersReducedMotion() ? 'auto' : 'smooth',
        block: 'nearest',
        inline: 'nearest'
      });
    }
  }

  function updateFilmstripActive() {
    var prev = S.el.filmstrip.querySelector('[aria-current="true"]');
    if (prev) prev.removeAttribute('aria-current');
    var next = S.el.filmstrip.querySelector('[data-photo-index="' + S.state.activeIndex + '"].thumb-btn');
    if (next) {
      next.setAttribute('aria-current', 'true');
      var img = next.querySelector('.thumb-img');
      if (img && S.state.photos[S.state.activeIndex]) {
        ensureThumbnail(S.state.photos[S.state.activeIndex], img);
      }
    }
    scrollActiveThumbIntoView();
  }

  // Remove one filmstrip item and renumber the rest, instead of rebuilding the list.
  function removeFilmstripPhoto(removedIndex) {
    var el = S.el;
    var btn = el.filmstrip.querySelector('.thumb-btn[data-photo-index="' + removedIndex + '"]');
    if (!btn) {
      updateFilmstripActive();
      return;
    }
    var item = btn.parentElement;
    var hadFocus = item.contains(document.activeElement);
    item.remove();

    for (var i = removedIndex; i < S.state.photos.length; i += 1) {
      var nextItem = el.filmstrip.children[i];
      if (!nextItem) break;
      var nextBtn = nextItem.querySelector('.thumb-btn');
      var nextImg = nextItem.querySelector('.thumb-img');
      if (nextBtn) nextBtn.dataset.photoIndex = String(i);
      if (nextImg) nextImg.dataset.photoIndex = String(i);
    }

    updateFilmstripActive();
    if (hadFocus) {
      var active = el.filmstrip.querySelector('.thumb-btn[aria-current="true"]');
      if (active) active.focus({ preventScroll: true });
    }
  }

  function renderFilmstrip() {
    var el = S.el;
    var state = S.state;
    var focusedBtn = el.filmstrip.contains(document.activeElement) ? document.activeElement : null;
    var hadFocus = Boolean(focusedBtn);

    setupThumbObserver();
    el.filmstrip.replaceChildren();
    var frag = document.createDocumentFragment();

    state.photos.forEach(function (photo, index) {
      var item = document.createElement('div');
      item.setAttribute('role', 'listitem');

      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'thumb-btn';
      btn.dataset.photoIndex = String(index);
      btn.setAttribute('aria-label', 'Preview ' + photo.name);
      if (index === state.activeIndex) {
        btn.setAttribute('aria-current', 'true');
      }

      var img = document.createElement('img');
      img.className = 'thumb-img';
      img.dataset.photoIndex = String(index);
      img.alt = photo.name;
      img.width = 72;
      img.height = 72;
      img.loading = 'lazy';
      img.decoding = 'async';

      if (photo.thumbUrl) {
        img.src = photo.thumbUrl;
      } else if (thumbObserver) {
        thumbObserver.observe(img);
      } else {
        ensureThumbnail(photo, img);
      }

      btn.appendChild(img);
      if (S.Tags) {
        var tagDesc = S.Tags.describe(photo);
        if (tagDesc) btn.setAttribute('aria-label', 'Preview ' + photo.name + ', ' + tagDesc);
        S.Tags.decorateThumb(btn, photo);
      }
      btn.addEventListener('click', function () { S.Actions.selectPhoto(index); });
      item.appendChild(btn);
      frag.appendChild(item);
    });

    el.filmstrip.appendChild(frag);
    if (hadFocus && state.photos.length > 0) {
      var target = el.filmstrip.querySelector('[data-photo-index="' + state.activeIndex + '"].thumb-btn');
      if (target) target.focus({ preventScroll: true });
    }
    scrollActiveThumbIntoView();
  }

  function updateDestinationStates() {
    var el = S.el;
    var state = S.state;
    var hasActivePhoto = state.photos.length > 0;
    var rows = el.destinationsList.querySelectorAll('.dest-row');
    el.trashCount.textContent = String(state.trashCount || 0);

    for (var i = 0; i < rows.length; i += 1) {
      var row = rows[i];
      var idx = Number(row.dataset.destIndex);
      var dest = state.destinations[idx];
      if (!dest) continue;
      var moveBtn = row.querySelector('.dest-move-btn');
      if (moveBtn) moveBtn.disabled = !hasActivePhoto || state.busyAction;
      var countSpan = row.querySelector('.dest-count');
      if (typeof dest.count === 'number') {
        if (!countSpan && moveBtn) {
          countSpan = document.createElement('span');
          countSpan.className = 'dest-count';
          moveBtn.appendChild(countSpan);
        }
        if (countSpan) {
          countSpan.textContent = String(dest.count);
          countSpan.setAttribute('aria-label', dest.count + ' photos');
        }
      }
    }
  }

  function renderDestinations() {
    var el = S.el;
    var state = S.state;
    var count = state.destinations.length;

    // Preserve keyboard focus inside the destinations list across rebuilds.
    var focusInfo = null;
    if (el.destinationsList.contains(document.activeElement)) {
      var activeEl = document.activeElement;
      var activeRow = activeEl.closest('.dest-row');
      if (activeRow) {
        focusInfo = {
          index: Number(activeRow.dataset.destIndex),
          role: activeEl.classList.contains('dest-unpin-btn') ? 'unpin' : 'move'
        };
      }
    }

    el.destinationsCount.textContent = String(count);
    el.destinationsList.replaceChildren();

    if (count === 0) {
      el.destinationsEmpty.hidden = false;
      return;
    }
    el.destinationsEmpty.hidden = true;

    var hasActivePhoto = state.photos.length > 0;
    var frag = document.createDocumentFragment();

    state.destinations.forEach(function (dest, idx) {
      var row = document.createElement('div');
      row.className = 'dest-row';
      row.setAttribute('role', 'listitem');
      row.dataset.destIndex = String(idx);

      var moveBtn = document.createElement('button');
      moveBtn.type = 'button';
      moveBtn.className = 'dest-move-btn';
      moveBtn.disabled = !hasActivePhoto || state.busyAction;
      moveBtn.setAttribute(
        'aria-label',
        idx < 9
          ? 'Move photo to ' + dest.label + ', shortcut ' + (idx + 1)
          : 'Move photo to ' + dest.label
      );

      if (idx < 9) {
        var kbd = document.createElement('kbd');
        kbd.className = 'keycap';
        kbd.textContent = String(idx + 1);
        moveBtn.appendChild(kbd);
      }

      var meta = document.createElement('div');
      meta.className = 'dest-meta';

      var name = document.createElement('span');
      name.className = 'dest-name';
      name.textContent = dest.label;

      var sub = document.createElement('span');
      sub.className = 'dest-sub';
      sub.textContent = dest.originLabel;

      meta.appendChild(name);
      meta.appendChild(sub);
      moveBtn.appendChild(meta);

      if (typeof dest.count === 'number') {
        var countSpan = document.createElement('span');
        countSpan.className = 'dest-count';
        countSpan.textContent = String(dest.count);
        countSpan.setAttribute('aria-label', dest.count + ' photos');
        moveBtn.appendChild(countSpan);
      }

      moveBtn.addEventListener('click', function () { S.Actions.moveActivePhotoTo(idx); });

      var unpinBtn = document.createElement('button');
      unpinBtn.type = 'button';
      unpinBtn.className = 'dest-unpin-btn';
      unpinBtn.setAttribute('aria-label', 'Remove ' + dest.label + ' from destinations');
      unpinBtn.innerHTML = '<svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>';
      unpinBtn.addEventListener('click', function () { S.Actions.removeDestination(idx); });

      row.appendChild(moveBtn);
      row.appendChild(unpinBtn);
      frag.appendChild(row);
    });

    el.destinationsList.appendChild(frag);

    if (focusInfo) {
      var clampedIdx = Math.min(focusInfo.index, count - 1);
      var targetRow = el.destinationsList.querySelector('[data-dest-index="' + clampedIdx + '"]');
      if (targetRow) {
        var selector = focusInfo.role === 'unpin' ? '.dest-unpin-btn' : '.dest-move-btn';
        var targetBtn = targetRow.querySelector(selector);
        if (targetBtn && !targetBtn.disabled) {
          targetBtn.focus();
        } else if (targetRow.querySelector('.dest-unpin-btn')) {
          targetRow.querySelector('.dest-unpin-btn').focus();
        }
      }
    }
  }

  S.Render = {
    updateSpecs: updateSpecs,
    renderGrabHandState: renderGrabHandState,
    renderPhotoExif: renderPhotoExif,
    renderLastAction: renderLastAction,
    renderStage: renderStage,
    renderFilmstrip: renderFilmstrip,
    removeFilmstripPhoto: removeFilmstripPhoto,
    updateFilmstripActive: updateFilmstripActive,
    renderDestinations: renderDestinations,
    updateDestinationStates: updateDestinationStates
  };
})();
