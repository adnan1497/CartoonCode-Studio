/* Storage module: the only file that talks to IndexedDB. */
(function (root) {
  'use strict';

  var DB_NAME = 'cartooncode-studio';
  var DB_VERSION = 1; // raise this and add a step in upgrade() when the schema changes
  // Stores prepared for later phases. Their records carry a projectId.
  var CHILD_STORES = ['characters', 'scenes', 'animations', 'audio'];
  var dbPromise = null;

  function upgrade(db) {
    if (!db.objectStoreNames.contains('projects')) db.createObjectStore('projects', { keyPath: 'id' });
    CHILD_STORES.forEach(function (name) {
      if (!db.objectStoreNames.contains(name)) {
        db.createObjectStore(name, { keyPath: 'id' }).createIndex('projectId', 'projectId');
      }
    });
    if (!db.objectStoreNames.contains('settings')) db.createObjectStore('settings', { keyPath: 'key' });
  }

  function open() {
    if (dbPromise) return dbPromise;
    dbPromise = new Promise(function (resolve, reject) {
      if (!root.indexedDB) return reject(new Error('This browser does not support IndexedDB.'));
      var req = root.indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = function () { upgrade(req.result); };
      req.onsuccess = function () {
        var db = req.result;
        db.onversionchange = function () { db.close(); dbPromise = null; };
        db.onclose = function () { dbPromise = null; };
        resolve(db);
      };
      req.onerror = function () { reject(req.error); };
    }).catch(function (err) { dbPromise = null; throw err; });
    return dbPromise;
  }

  /* Run work(transaction, setResult) and resolve only after the data is committed. */
  function run(stores, mode, work) {
    return open().then(function (db) {
      return new Promise(function (resolve, reject) {
        var tx = db.transaction(stores, mode);
        var result, failure;
        tx.oncomplete = function () { resolve(result); };
        tx.onabort = function () { reject(failure || tx.error || new Error('Storage operation failed.')); };
        try {
          work(tx, function (value) { result = value; }, function (err) { failure = err; tx.abort(); });
        } catch (err) { failure = err; tx.abort(); }
      });
    });
  }

  function request(store, mode, make) {
    return run([store], mode, function (tx, done) {
      var req = make(tx.objectStore(store));
      req.onsuccess = function () { done(req.result); };
    });
  }

  root.CCStorage = {
    run: run,
    get: function (store, key) { return request(store, 'readonly', function (s) { return s.get(key); }); },
    getAll: function (store) { return request(store, 'readonly', function (s) { return s.getAll(); }); },
    put: function (store, value) { return request(store, 'readwrite', function (s) { return s.put(value); }); },
    remove: function (store, key) { return request(store, 'readwrite', function (s) { return s.delete(key); }); },
    /* Delete a project and everything that belongs to it in one transaction. */
    deleteProject: function (id) {
      return run(['projects'].concat(CHILD_STORES), 'readwrite', function (tx) {
        tx.objectStore('projects').delete(id);
        CHILD_STORES.forEach(function (name) {
          var cursorReq = tx.objectStore(name).index('projectId').openKeyCursor(IDBKeyRange.only(id));
          cursorReq.onsuccess = function () {
            var cursor = cursorReq.result;
            if (!cursor) return;
            tx.objectStore(name).delete(cursor.primaryKey);
            cursor.continue();
          };
        });
      });
    }
  };
})(window);
