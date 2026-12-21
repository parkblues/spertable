(function () {
  'use strict';

  var S = window.Spertable = window.Spertable || {};
  var REDUCED_MOTION_QUERY = window.matchMedia('(prefers-reduced-motion: reduce)');

  function prefersReducedMotion() {
    return REDUCED_MOTION_QUERY.matches;
  }

  // Exponential-decay momentum projection (Apple WWDC Designing Fluid Interfaces).
  function project(initialVelocityPxPerSec, decelerationRate) {
    var d = typeof decelerationRate === 'number' ? decelerationRate : 0.998;
    return (initialVelocityPxPerSec / 1000) * d / (1 - d);
  }

  // Progressive resistance past edges so boundaries feel responsive instead of frozen.
  function rubberband(overshoot, dimension, constant) {
    var c = typeof constant === 'number' ? constant : 0.55;
    if (dimension <= 0) return 0;
    return (overshoot * dimension * c) / (dimension + c * Math.abs(overshoot));
  }

  function VelocityTracker(windowMs) {
    this.windowMs = windowMs || 110;
    this.samples = [];
  }

  VelocityTracker.prototype.reset = function () {
    this.samples.length = 0;
  };

  VelocityTracker.prototype.add = function (x, y, time) {
    var t = typeof time === 'number' ? time : performance.now();
    this.samples.push({ x: x, y: y, time: t });
    var cutoff = t - this.windowMs;
    while (this.samples.length > 2 && this.samples[0].time < cutoff) {
      this.samples.shift();
    }
  };

  VelocityTracker.prototype.getVelocity = function () {
    if (this.samples.length < 2) return { vx: 0, vy: 0 };
    var first = this.samples[0];
    var last = this.samples[this.samples.length - 1];
    var dtSec = (last.time - first.time) / 1000;
    if (dtSec <= 0.001) return { vx: 0, vy: 0 };
    return {
      vx: (last.x - first.x) / dtSec,
      vy: (last.y - first.y) / dtSec
    };
  };

  function Spring2D(onUpdate, opts) {
    var o = opts || {};
    this.onUpdate = onUpdate;
    this.damping = typeof o.damping === 'number' ? o.damping : 1.0;
    this.response = typeof o.response === 'number' ? o.response : 0.35;
    this.x = 0;
    this.y = 0;
    this.vx = 0;
    this.vy = 0;
    this.tx = 0;
    this.ty = 0;
    this.rafId = 0;
    this.lastTime = 0;
    this.onComplete = null;
    this.tickBound = this.tick.bind(this);
  }

  Spring2D.prototype.stop = function () {
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = 0;
    }
    this.onComplete = null;
  };

  Spring2D.prototype.setImmediate = function (x, y) {
    this.stop();
    this.x = x;
    this.y = y;
    this.tx = x;
    this.ty = y;
    this.vx = 0;
    this.vy = 0;
    this.onUpdate(x, y);
  };

  Spring2D.prototype.animateTo = function (tx, ty, opts) {
    var o = opts || {};
    this.tx = tx;
    this.ty = ty;
    if (typeof o.damping === 'number') this.damping = o.damping;
    if (typeof o.response === 'number') this.response = o.response;
    if (typeof o.vx === 'number') this.vx = o.vx;
    if (typeof o.vy === 'number') this.vy = o.vy;
    this.onComplete = o.onComplete || null;

    if (prefersReducedMotion()) {
      var done = this.onComplete;
      this.setImmediate(tx, ty);
      if (done) done();
      return;
    }

    if (!this.rafId) {
      this.lastTime = performance.now();
      this.rafId = requestAnimationFrame(this.tickBound);
    }
  };

  Spring2D.prototype.tick = function (now) {
    var dt = Math.min((now - this.lastTime) / 1000, 0.05);
    this.lastTime = now;

    // Parameterize stiffness and damping via (dampingRatio, response).
    var omega = (2 * Math.PI) / Math.max(this.response, 0.05);
    var stiffness = omega * omega;
    var dampCoeff = 2 * this.damping * omega;

    // Semi-implicit Euler keeps velocity continuous across mid-flight re-targets.
    var ax = -stiffness * (this.x - this.tx) - dampCoeff * this.vx;
    var ay = -stiffness * (this.y - this.ty) - dampCoeff * this.vy;

    this.vx += ax * dt;
    this.vy += ay * dt;
    this.x += this.vx * dt;
    this.y += this.vy * dt;

    var settled =
      Math.abs(this.x - this.tx) < 0.35 &&
      Math.abs(this.y - this.ty) < 0.35 &&
      Math.abs(this.vx) < 2 &&
      Math.abs(this.vy) < 2;

    if (settled) {
      this.x = this.tx;
      this.y = this.ty;
      this.vx = 0;
      this.vy = 0;
      this.rafId = 0;
      this.onUpdate(this.x, this.y);
      var done = this.onComplete;
      this.onComplete = null;
      if (done) done();
      return;
    }

    this.onUpdate(this.x, this.y);
    this.rafId = requestAnimationFrame(this.tickBound);
  };

  S.Physics = {
    prefersReducedMotion: prefersReducedMotion,
    project: project,
    rubberband: rubberband,
    VelocityTracker: VelocityTracker,
    Spring2D: Spring2D
  };
})();
