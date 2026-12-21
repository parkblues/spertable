(function () {
  'use strict';

  var S = window.Spertable = window.Spertable || {};

  function hasFsApi() {
    return typeof window.showDirectoryPicker === 'function';
  }

  function validateFolderName(name) {
    var trimmed = (name || '').trim();
    if (!trimmed) throw new Error('Folder name cannot be empty.');
    if (trimmed === '.' || trimmed === '..') throw new Error('Folder name cannot be "." or "..".');
    if (trimmed.indexOf('/') >= 0 || trimmed.indexOf('\\') >= 0 || trimmed.indexOf('\0') >= 0) {
      throw new Error('Folder name cannot contain path separators.');
    }
    if (trimmed === S.CONFIG.TRASH_DIR_NAME) throw new Error('"_Trash" is reserved for deleted photos.');
    return trimmed;
  }

  async function ensureReadWritePermission(handle) {
    if (!handle || typeof handle.queryPermission !== 'function') return true;
    var opts = { mode: 'readwrite' };
    if ((await handle.queryPermission(opts)) === 'granted') return true;
    if ((await handle.requestPermission(opts)) === 'granted') return true;
    throw new Error('Read and write permission is required for "' + handle.name + '".');
  }

  async function isSameDir(a, b) {
    if (!a || !b) return false;
    if (a === b) return true;
    if (a.kind === 'virtual' || b.kind === 'virtual') return a.id === b.id;
    if (typeof a.isSameEntry === 'function') {
      try {
        return await a.isSameEntry(b);
      } catch (e) {
        return false;
      }
    }
    return false;
  }

  async function listPhotosFromDir(dirHandle) {
    var extOf = S.Utils.extOf;
    var exts = S.CONFIG.SUPPORTED_EXTS;

    if (dirHandle.kind === 'virtual') {
      return dirHandle.files.map(function (entry) {
        return {
          name: entry.name,
          size: entry.blob.size,
          mtimeMs: entry.mtimeMs,
          file: entry.blob,
          url: entry.url,
          ownsUrl: false,
          thumbUrl: null,
          ownsThumbUrl: false,
          dirHandle: dirHandle
        };
      });
    }

    var results = [];
    for await (var pair of dirHandle.entries()) {
      var name = pair[0];
      var handle = pair[1];
      if (handle.kind !== 'file' || name.charAt(0) === '.') continue;
      if (!exts[extOf(name)]) continue;
      var file = await handle.getFile();
      results.push({
        name: name,
        size: file.size,
        mtimeMs: file.lastModified,
        file: file,
        url: URL.createObjectURL(file),
        ownsUrl: true,
        thumbUrl: null,
        ownsThumbUrl: false,
        dirHandle: dirHandle
      });
    }
    return results;
  }

  async function countPhotosInDir(dirHandle) {
    if (!dirHandle) return 0;
    if (dirHandle.kind === 'virtual') return dirHandle.files.length;
    var extOf = S.Utils.extOf;
    var exts = S.CONFIG.SUPPORTED_EXTS;
    var count = 0;
    try {
      for await (var pair of dirHandle.entries()) {
        var name = pair[0];
        var handle = pair[1];
        if (handle.kind === 'file' && name.charAt(0) !== '.' && exts[extOf(name)]) {
          count += 1;
        }
      }
    } catch (e) {
      return null;
    }
    return count;
  }

  async function listSubfolders(dirHandle) {
    if (!dirHandle) return [];
    if (dirHandle.kind === 'virtual') {
      return (S.state.sampleFolders || [])
        .filter(function (f) { return f.id !== dirHandle.id && f.id !== 'trash' && f.id !== 'inbox'; })
        .map(function (f) { return { name: f.name, handle: f }; });
    }
    var dirs = [];
    for await (var pair of dirHandle.entries()) {
      var name = pair[0];
      var handle = pair[1];
      if (handle.kind === 'directory' && name.charAt(0) !== '.' && name !== S.CONFIG.TRASH_DIR_NAME) {
        dirs.push({ name: name, handle: handle });
      }
    }
    dirs.sort(function (a, b) {
      return S.Utils.NAME_COLLATOR.compare(a.name, b.name);
    });
    return dirs;
  }

  async function resolveUniqueFileName(destDir, desiredName) {
    var ext = S.Utils.extOf(desiredName);
    var stem = S.Utils.stemOf(desiredName);
    var candidate = desiredName;
    var index = 1;

    if (destDir.kind === 'virtual') {
      while (destDir.files.some(function (f) { return f.name === candidate; })) {
        candidate = stem + ' (' + index + ')' + ext;
        index += 1;
      }
      return { name: candidate, renamed: index > 1 };
    }

    while (true) {
      try {
        await destDir.getFileHandle(candidate, { create: false });
        candidate = stem + ' (' + index + ')' + ext;
        index += 1;
      } catch (e) {
        return { name: candidate, renamed: index > 1 };
      }
    }
  }

  async function safeMoveEntry(fileName, fromDir, toDir) {
    if (await isSameDir(fromDir, toDir)) {
      throw new Error('Photo is already in that folder.');
    }

    var fromVirtual = fromDir.kind === 'virtual';
    var toVirtual = toDir.kind === 'virtual';
    if (fromVirtual !== toVirtual) {
      throw new Error('Cannot move files between sample mode and local disk folders.');
    }

    if (fromVirtual && toVirtual) {
      var idx = fromDir.files.findIndex(function (f) { return f.name === fileName; });
      if (idx < 0) throw new Error('File not found: ' + fileName);
      var item = fromDir.files[idx];
      var uniqueVirt = await resolveUniqueFileName(toDir, fileName);
      fromDir.files.splice(idx, 1);
      toDir.files.push({
        name: uniqueVirt.name,
        blob: item.blob,
        url: item.url,
        mtimeMs: item.mtimeMs
      });
      return {
        fromName: fileName,
        toName: uniqueVirt.name,
        fromDir: fromDir,
        toDir: toDir,
        renamed: uniqueVirt.renamed
      };
    }

    await ensureReadWritePermission(fromDir);
    await ensureReadWritePermission(toDir);

    var srcFileHandle = await fromDir.getFileHandle(fileName, { create: false });
    var unique = await resolveUniqueFileName(toDir, fileName);

    // Prefer native move() to preserve modified timestamps and skip byte copying.
    if (typeof srcFileHandle.move === 'function') {
      try {
        await srcFileHandle.move(toDir, unique.name);
        return {
          fromName: fileName,
          toName: unique.name,
          fromDir: fromDir,
          toDir: toDir,
          renamed: unique.renamed
        };
      } catch (moveErr) {
        // Fall through to verified copy-then-delete when move() fails across volumes or browsers.
      }
    }

    var srcFile = await srcFileHandle.getFile();
    var destFileHandle = await toDir.getFileHandle(unique.name, { create: true });
    var writable = await destFileHandle.createWritable();
    await writable.write(srcFile);
    await writable.close();

    var writtenFile = await destFileHandle.getFile();
    if (writtenFile.size !== srcFile.size) {
      await toDir.removeEntry(unique.name).catch(function () {});
      throw new Error('Copy verification failed; original file was kept untouched.');
    }

    await fromDir.removeEntry(fileName);
    return {
      fromName: fileName,
      toName: unique.name,
      fromDir: fromDir,
      toDir: toDir,
      renamed: unique.renamed
    };
  }

  async function ensureTrashDir() {
    var state = S.state;
    if (!state.sourceDir) throw new Error('Open a folder first.');
    if (state.sourceDir.kind === 'virtual') {
      return state.trashDir;
    }
    await ensureReadWritePermission(state.sourceDir);
    state.trashDir = await state.sourceDir.getDirectoryHandle(S.CONFIG.TRASH_DIR_NAME, { create: true });
    return state.trashDir;
  }

  async function refreshCounts() {
    var state = S.state;
    for (var i = 0; i < state.destinations.length; i += 1) {
      state.destinations[i].count = await countPhotosInDir(state.destinations[i].handle);
    }
    if (state.sourceDir && state.sourceDir.kind === 'virtual') {
      state.trashCount = state.trashDir ? state.trashDir.files.length : 0;
    } else if (state.sourceDir) {
      try {
        var existingTrash = await state.sourceDir.getDirectoryHandle(S.CONFIG.TRASH_DIR_NAME, { create: false });
        state.trashDir = existingTrash;
        state.trashCount = await countPhotosInDir(existingTrash);
      } catch (e) {
        state.trashDir = null;
        state.trashCount = 0;
      }
    } else {
      state.trashCount = 0;
    }
  }

  S.FS = {
    hasFsApi: hasFsApi,
    validateFolderName: validateFolderName,
    ensureReadWritePermission: ensureReadWritePermission,
    isSameDir: isSameDir,
    listPhotosFromDir: listPhotosFromDir,
    countPhotosInDir: countPhotosInDir,
    listSubfolders: listSubfolders,
    resolveUniqueFileName: resolveUniqueFileName,
    safeMoveEntry: safeMoveEntry,
    ensureTrashDir: ensureTrashDir,
    refreshCounts: refreshCounts
  };
})();
