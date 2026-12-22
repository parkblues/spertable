(function () {
  'use strict';

  var S = window.Spertable = window.Spertable || {};
  var frameSpring = null;
  var velocityTracker = null;
  var activeGesture = null;

  function getPanBounds(zoom) {
    var z = typeof zoom === 'number' ? zoom : S.state.zoom;
    return {
      maxPanX: Math.max(0, (S.el.stagePhoto.clientWidth * (z - 1)) / 2),
      maxPanY: Math.max(0, (S.el.stagePhoto.clientHeight * (z - 1)) / 2)
    };
  }

  function clampPan(x, y, zoom) {
    var bounds = getPanBounds(zoom);
    return {
      x: Math.max(-bounds.maxPanX, Math.min(bounds.maxPanX, x)),
      y: Math.max(-bounds.maxPanY, Math.min(bounds.maxPanY, y))
    };
  }

  function updateZoom(nextZoom, animate, focalPoint) {
    var state = S.state;
    var el = S.el;
    var prevZoom = state.zoom;
    var clamped = Math.max(1, Math.min(4, Number(nextZoom.toFixed(2))));
    state.zoom = clamped;
    el.zoomFitBtn.textContent = Math.round(clamped * 100) + '%';
    el.zoomOutBtn.disabled = clamped <= 1;
    el.zoomInBtn.disabled = clamped >= 4;

    if (!frameSpring) return;

    if (clamped === 1) {
      if (animate === false) {
        frameSpring.setImmediate(0, 0);
      } else {
        frameSpring.animateTo(0, 0, { damping: 1.0, response: 0.3 });
      }
      if (S.Render && typeof S.Render.renderGrabHandState === 'function') {
        S.Render.renderGrabHandState();
      }
      return;
    }

    var targetX = state.panX * (clamped / prevZoom);
    var targetY = state.panY * (clamped / prevZoom);

    if (focalPoint && typeof focalPoint.clientX === 'number' && typeof focalPoint.clientY === 'number') {
      var rect = el.stagePhoto.getBoundingClientRect();
      var cx = rect.left + rect.width / 2;
      var cy = rect.top + rect.height / 2;
      var ratio = clamped / prevZoom;
      targetX = (cx - focalPoint.clientX) * (ratio - 1) + state.panX * ratio;
      targetY = (cy - focalPoint.clientY) * (ratio - 1) + state.panY * ratio;
    }

    // Always pull pan back inside bounds so zooming out never leaves the photo off-screen.
    var bound = clampPan(targetX, targetY, clamped);
    if (animate === false) {
      frameSpring.setImmediate(bound.x, bound.y);
    } else {
      frameSpring.animateTo(bound.x, bound.y, { damping: 1.0, response: 0.25 });
    }
    if (S.Render && typeof S.Render.renderGrabHandState === 'function') {
      S.Render.renderGrabHandState();
    }
  }

  function cancelActiveGesture() {
    activeGesture = null;
    if (S.el.photoFrame) S.el.photoFrame.classList.remove('is-dragging');
    clearDropHighlights();
  }

  function clearDropHighlights() {
    var nodes = document.querySelectorAll('.drop-active');
    for (var i = 0; i < nodes.length; i += 1) {
      nodes[i].classList.remove('drop-active');
    }
  }

  function findDropTarget(clientX, clientY) {
    var el = S.el;
    if (!S.state.viewingTrash) {
      var trashRect = el.trashBtn.getBoundingClientRect();
      if (clientX >= trashRect.left && clientX <= trashRect.right && clientY >= trashRect.top && clientY <= trashRect.bottom) {
        return { type: 'trash', node: el.trashBtn };
      }
    }

    var rows = el.destinationsList.querySelectorAll('.dest-row');
    for (var i = 0; i < rows.length; i += 1) {
      var row = rows[i];
      var moveBtn = row.querySelector('.dest-move-btn');
      if (moveBtn && moveBtn.disabled) continue;
      var rect = row.getBoundingClientRect();
      if (clientX >= rect.left && clientX <= rect.right && clientY >= rect.top && clientY <= rect.bottom) {
        return { type: 'dest', node: row, index: Number(row.dataset.destIndex) };
      }
    }
    return null;
  }

  function finishGesture(e) {
    if (!activeGesture || e.pointerId !== activeGesture.pointerId) return;
    var state = S.state;
    var gesture = activeGesture;
    activeGesture = null;
    S.el.photoFrame.classList.remove('is-dragging');
    clearDropHighlights();

    var vel = velocityTracker.getVelocity();
    var dx = e.clientX - gesture.startX;

    if (state.zoom > 1) {
      var bound = clampPan(state.panX, state.panY, state.zoom);
      frameSpring.animateTo(bound.x, bound.y, { damping: 0.85, response: 0.35, vx: vel.vx, vy: vel.vy });
      return;
    }

    if (gesture.dropTarget && gesture.committed) {
      if (gesture.dropTarget.type === 'trash') {
        S.Actions.trashActivePhoto();
        return;
      }
      if (gesture.dropTarget.type === 'dest') {
        S.Actions.moveActivePhotoTo(gesture.dropTarget.index);
        return;
      }
    }

    var projectedX = dx + S.Physics.project(vel.vx, 0.996);
    if (projectedX < -120 && state.activeIndex < state.photos.length - 1) {
      S.Actions.selectPhoto(state.activeIndex + 1, vel.vx * 0.25);
      return;
    }
    if (projectedX > 120 && state.activeIndex > 0) {
      S.Actions.selectPhoto(state.activeIndex - 1, vel.vx * 0.25);
      return;
    }

    frameSpring.animateTo(0, 0, { damping: 0.82, response: 0.38, vx: vel.vx, vy: vel.vy });
  }

  // A cancelled pointer (browser scroll, lost capture) must never commit a drop or a swipe.
  function cancelGesture(e) {
    if (!activeGesture || (e && e.pointerId !== activeGesture.pointerId)) return;
    activeGesture = null;
    S.el.photoFrame.classList.remove('is-dragging');
    clearDropHighlights();
    if (frameSpring) frameSpring.animateTo(0, 0, { damping: 0.85, response: 0.35 });
  }

  function initGestures() {
    var el = S.el;
    var rubberband = S.Physics.rubberband;

    frameSpring = new S.Physics.Spring2D(function (x, y) {
      S.state.panX = x;
      S.state.panY = y;
      el.photoFrame.style.transform = 'translate3d(' + x.toFixed(2) + 'px, ' + y.toFixed(2) + 'px, 0) scale(' + S.state.zoom + ')';
    });
    velocityTracker = new S.Physics.VelocityTracker(110);

    el.photoFrame.addEventListener('pointerdown', function (e) {
      if (!S.state.grabHand) return;
      if (e.button !== 0 || S.state.photos.length === 0 || S.state.busyAction) return;
      frameSpring.stop();
      el.photoFrame.setPointerCapture(e.pointerId);
      velocityTracker.reset();
      velocityTracker.add(e.clientX, e.clientY, e.timeStamp);

      activeGesture = {
        pointerId: e.pointerId,
        startX: e.clientX,
        startY: e.clientY,
        originPanX: S.state.panX,
        originPanY: S.state.panY,
        committed: false,
        dropTarget: null
      };
      el.photoFrame.classList.add('is-dragging');
    });

    el.photoFrame.addEventListener('pointermove', function (e) {
      if (!activeGesture || e.pointerId !== activeGesture.pointerId) return;
      var state = S.state;
      var dx = e.clientX - activeGesture.startX;
      var dy = e.clientY - activeGesture.startY;
      velocityTracker.add(e.clientX, e.clientY, e.timeStamp);

      if (!activeGesture.committed && Math.hypot(dx, dy) > 8) {
        activeGesture.committed = true;
      }

      if (state.zoom > 1) {
        var bounds = getPanBounds(state.zoom);
        var nx = activeGesture.originPanX + dx;
        var ny = activeGesture.originPanY + dy;
        if (nx > bounds.maxPanX) nx = bounds.maxPanX + rubberband(nx - bounds.maxPanX, 240);
        if (nx < -bounds.maxPanX) nx = -bounds.maxPanX - rubberband(-bounds.maxPanX - nx, 240);
        if (ny > bounds.maxPanY) ny = bounds.maxPanY + rubberband(ny - bounds.maxPanY, 240);
        if (ny < -bounds.maxPanY) ny = -bounds.maxPanY - rubberband(-bounds.maxPanY - ny, 240);
        frameSpring.setImmediate(nx, ny);
        return;
      }

      var atStart = state.activeIndex === 0 && dx > 0;
      var atEnd = state.activeIndex >= state.photos.length - 1 && dx < 0;
      var target = findDropTarget(e.clientX, e.clientY);

      clearDropHighlights();
      activeGesture.dropTarget = target;
      if (target) {
        target.node.classList.add('drop-active');
        frameSpring.setImmediate(activeGesture.originPanX + dx, activeGesture.originPanY + dy);
        return;
      }

      var displayX = atStart || atEnd ? rubberband(dx, Math.max(el.stageViewport.clientWidth, 300)) : dx;
      frameSpring.setImmediate(activeGesture.originPanX + displayX, activeGesture.originPanY + dy * 0.85);
    });

    el.photoFrame.addEventListener('pointerup', finishGesture);
    el.photoFrame.addEventListener('pointercancel', cancelGesture);
    el.photoFrame.addEventListener('dblclick', function (e) {
      if (!S.state.grabHand) return;
      if (S.state.zoom > 1) {
        updateZoom(1);
      } else {
        updateZoom(2, true, { clientX: e.clientX, clientY: e.clientY });
      }
    });

    // In Tap Nav mode (grabHand off), tapping left or right halves switches photos.
    el.stageViewport.addEventListener('click', function (e) {
      if (S.state.grabHand || S.state.photos.length === 0 || S.state.busyAction) return;
      if (e.target.closest('button, a, input, select, .stage-bar')) return;
      var rect = el.stageViewport.getBoundingClientRect();
      var isLeftHalf = (e.clientX - rect.left) < (rect.width / 2);
      S.Actions.selectPhoto(S.state.activeIndex + (isLeftHalf ? -1 : 1));
    });

    el.stageViewport.addEventListener('wheel', function (e) {
      if (S.state.photos.length === 0) return;
      if (e.ctrlKey || e.metaKey) {
        e.preventDefault();
        updateZoom(S.state.zoom + (e.deltaY < 0 ? 0.25 : -0.25), true, { clientX: e.clientX, clientY: e.clientY });
      }
    }, { passive: false });
  }

  function springTo(x, y, opts) {
    if (frameSpring) frameSpring.animateTo(x, y, opts);
  }

  function setFrameImmediate(x, y) {
    if (frameSpring) frameSpring.setImmediate(x, y);
  }

  S.Gestures = {
    initGestures: initGestures,
    updateZoom: updateZoom,
    cancelActiveGesture: cancelActiveGesture,
    springTo: springTo,
    setFrameImmediate: setFrameImmediate,
    clampPan: clampPan
  };
})();
