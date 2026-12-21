(function () {
  'use strict';

  var S = window.Spertable = window.Spertable || {};

  function canvasToBlob(canvas) {
    return new Promise(function (resolve) {
      canvas.toBlob(function (blob) { resolve(blob); }, 'image/png');
    });
  }

  // Generate 4 deterministic sample scenes on offscreen canvas so sample mode works offline.
  async function buildSampleScene(kind, width, height) {
    var canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    var ctx = canvas.getContext('2d');
    var i;

    if (kind === 'cedar') {
      var sky = ctx.createLinearGradient(0, 0, 0, height);
      sky.addColorStop(0, '#c8d1cb');
      sky.addColorStop(0.55, '#687968');
      sky.addColorStop(1, '#262d24');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, width, height);

      // Textured canopy strokes make this portrait image naturally the largest PNG.
      for (i = 0; i < 420; i += 1) {
        var px = (i * 197) % width;
        var py = (i * 113) % (height * 0.85);
        ctx.fillStyle = i % 2 === 0 ? 'rgba(30,44,32,0.45)' : 'rgba(130,152,126,0.22)';
        ctx.beginPath();
        ctx.ellipse(px, py, 22 + (i % 26), 10 + (i % 14), ((i % 7) - 3) * 0.2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#4e3c2f';
      ctx.beginPath();
      ctx.moveTo(width * 0.42, height * 0.56);
      ctx.quadraticCurveTo(width * 0.55, height * 0.78, width * 0.34, height);
      ctx.lineTo(width * 0.68, height);
      ctx.quadraticCurveTo(width * 0.62, height * 0.78, width * 0.49, height * 0.56);
      ctx.closePath();
      ctx.fill();

      var trunks = [0.09, 0.22, 0.36, 0.64, 0.79, 0.91];
      for (i = 0; i < trunks.length; i += 1) {
        var tx = width * trunks[i];
        var tw = 24 + (i % 3) * 14;
        ctx.fillStyle = i % 2 === 0 ? '#2f2923' : '#3d342b';
        ctx.fillRect(tx - tw / 2, 0, tw, height * (0.86 + (i % 2) * 0.08));
      }
    } else if (kind === 'ceramic') {
      ctx.fillStyle = '#c8bfb3';
      ctx.fillRect(0, 0, width, height);
      ctx.fillStyle = '#9f8b76';
      ctx.fillRect(0, height * 0.66, width, height * 0.34);
      ctx.fillStyle = '#ebe4d8';
      ctx.beginPath();
      ctx.moveTo(width * 0.14, height * 0.72);
      ctx.lineTo(width * 0.88, height * 0.7);
      ctx.lineTo(width * 0.94, height * 0.92);
      ctx.lineTo(width * 0.08, height * 0.94);
      ctx.closePath();
      ctx.fill();

      for (i = 0; i < 4; i += 1) {
        var y = height * (0.64 - i * 0.09);
        ctx.fillStyle = i % 2 === 0 ? '#b7aa97' : '#d2c7b7';
        ctx.beginPath();
        ctx.ellipse(width * 0.5, y, width * 0.23, height * 0.09, 0, 0, Math.PI);
        ctx.fill();
        ctx.fillStyle = '#8d806e';
        ctx.beginPath();
        ctx.ellipse(width * 0.5, y, width * 0.23, height * 0.045, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (kind === 'coastal') {
      var dusk = ctx.createLinearGradient(0, 0, 0, height);
      dusk.addColorStop(0, '#4f5d75');
      dusk.addColorStop(0.38, '#d9985a');
      dusk.addColorStop(0.5, '#f2c179');
      dusk.addColorStop(0.52, '#3d4c5c');
      dusk.addColorStop(1, '#1c1d20');
      ctx.fillStyle = dusk;
      ctx.fillRect(0, 0, width, height);

      ctx.fillStyle = '#252326';
      ctx.beginPath();
      ctx.moveTo(0, height * 0.56);
      ctx.lineTo(width * 0.34, height * 0.52);
      ctx.lineTo(width * 0.56, height * 0.72);
      ctx.lineTo(0, height * 0.85);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = 'rgba(242,193,121,0.5)';
      ctx.beginPath();
      ctx.ellipse(width * 0.62, height * 0.76, width * 0.22, height * 0.08, 0, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = '#d9d3c9';
      ctx.fillRect(0, 0, width, height);
      ctx.fillStyle = '#9c6e45';
      ctx.fillRect(width * 0.14, 0, width * 0.18, height * 0.74);
      ctx.fillStyle = '#b9b2a7';
      ctx.fillRect(width * 0.32, 0, width * 0.68, height * 0.74);
      ctx.fillStyle = '#6c6860';
      ctx.beginPath();
      ctx.moveTo(width * 0.32, height * 0.26);
      ctx.lineTo(width * 0.78, height * 0.74);
      ctx.lineTo(width * 0.32, height * 0.74);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#a8a298';
      ctx.fillRect(0, height * 0.74, width, height * 0.26);
      ctx.fillStyle = '#536247';
      ctx.beginPath();
      ctx.arc(width * 0.23, height * 0.5, width * 0.11, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#8b573b';
      ctx.fillRect(width * 0.18, height * 0.67, width * 0.1, height * 0.14);
    }

    return canvasToBlob(canvas);
  }

  function revokeSampleWorkspace() {
    var state = S.state;
    if (!state.sampleFolders) return;
    state.sampleFolders.forEach(function (f) {
      f.files.forEach(function (file) {
        if (file.url) URL.revokeObjectURL(file.url);
      });
    });
    state.sampleFolders = null;
  }

  async function loadSampleWorkspace() {
    var state = S.state;
    S.Utils.clearError();
    revokeSampleWorkspace();

    var specs = [
      { name: 'cedar-trail.png', kind: 'cedar', w: 864, h: 1152, mtimeMs: Date.parse('2026-12-15T08:00:00Z') },
      { name: 'ceramic-study.png', kind: 'ceramic', w: 960, h: 960, mtimeMs: Date.parse('2026-12-16T10:30:00Z') },
      { name: 'coastal-dusk.png', kind: 'coastal', w: 1200, h: 800, mtimeMs: Date.parse('2026-12-17T14:15:00Z') },
      { name: 'courtyard-light.png', kind: 'courtyard', w: 1120, h: 840, mtimeMs: Date.parse('2026-12-18T17:45:00Z') }
    ];

    var inbox = { id: 'inbox', name: 'Sample Inbox', kind: 'virtual', files: [] };
    var favorites = { id: 'favorites', name: 'Favorites', kind: 'virtual', files: [] };
    var archive = { id: 'archive', name: 'Archive', kind: 'virtual', files: [] };
    var trash = { id: 'trash', name: S.CONFIG.TRASH_DIR_NAME, kind: 'virtual', files: [] };

    for (var i = 0; i < specs.length; i += 1) {
      var s = specs[i];
      var blob = await buildSampleScene(s.kind, s.w, s.h);
      inbox.files.push({
        name: s.name,
        blob: blob,
        url: URL.createObjectURL(blob),
        mtimeMs: s.mtimeMs
      });
    }

    state.sampleFolders = [inbox, favorites, archive, trash];
    state.mode = 'sample';
    state.sourceDir = inbox;
    state.trashDir = trash;
    state.viewingTrash = false;
    state.history = [];
    state.destinations = [
      { label: favorites.name, originLabel: 'Sample subfolder', handle: favorites, count: 0 },
      { label: archive.name, originLabel: 'Sample subfolder', handle: archive, count: 0 }
    ];

    await S.Actions.reloadActiveFolder();
    S.Utils.showToast('Loaded 4 sample photos', { duration: 3000 });
  }

  S.Sample = {
    revokeSampleWorkspace: revokeSampleWorkspace,
    loadSampleWorkspace: loadSampleWorkspace
  };
})();
