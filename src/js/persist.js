(function () {
  'use strict';

  var S = window.Spertable = window.Spertable || {};
  var DB_NAME = 'spertable-workspace';
  var DB_VERSION = 1;
  var STORE = 'handles';
  var KEY = 'workspace';
  var dbPromise = null;

  // Directory handles survive a reload only in IndexedDB. Chrome and Edge
  // structured-clone them; other browsers simply fail and the app starts empty.
  function openDb() {
    if (!window.indexedDB) return Promise.reject(new Error('IndexedDB is unavailable.'));
    if (dbPromise) return dbPromise;
    dbPromise = new Promise(function (resolve, reject) {
      var req = window.indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = function () {
        var db = req.result;
        if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE);
      };
      req.onsuccess = function () { resolve(req.result); };
      req.onerror = function () { reject(req.error); };
    });
    return dbPromise;
  }

  function loadWorkspace() {
    return openDb().then(function (db) {
      return new Promise(function (resolve) {
        var tx = db.transaction(STORE, 'readonly');
        var req = tx.objectStore(STORE).get(KEY);
        req.onsuccess = function () { resolve(req.result || null); };
        req.onerror = function () { resolve(null); };
      });
    }).catch(function () { return null; });
  }

  function saveWorkspace(data) {
    return openDb().then(function (db) {
      return new Promise(function (resolve, reject) {
        var tx = db.transaction(STORE, 'readwrite');
        tx.objectStore(STORE).put(data, KEY);
        tx.oncomplete = function () { resolve(true); };
        tx.onerror = function () { reject(tx.error); };
        tx.onabort = function () { reject(tx.error); };
      });
    }).catch(function () { return false; });
  }

  function clearWorkspace() {
    return openDb().then(function (db) {
      return new Promise(function (resolve, reject) {
        var tx = db.transaction(STORE, 'readwrite');
        tx.objectStore(STORE).delete(KEY);
        tx.oncomplete = function () { resolve(true); };
        tx.onerror = function () { reject(tx.error); };
      });
    }).catch(function () { return false; });
  }

  S.Persist = {
    loadWorkspace: loadWorkspace,
    saveWorkspace: saveWorkspace,
    clearWorkspace: clearWorkspace
  };
})();
