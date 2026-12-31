/* Project rules: validation, create, open, rename, delete. No UI code here. */
(function (root) {
  'use strict';

  var store = root.CCStorage;
  var RATIOS = { '9:16': 'Vertical', '16:9': 'Landscape' };
  var MAX_NAME = 50;

  function cleanName(name) {
    return String(name || '').normalize('NFC').replace(/\s+/g, ' ').trim();
  }

  function validationError(message) {
    var err = new Error(message);
    err.name = 'ValidationError';
    return err;
  }

  function checkName(name) {
    if (!name) throw validationError('Enter a project name.');
    if (name.length > MAX_NAME) throw validationError('Use ' + MAX_NAME + ' characters or fewer.');
    if (/[\u0000-\u001f\u007f]/.test(name)) throw validationError('The name contains characters that are not allowed.');
  }

  function newId() {
    return 'p-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10);
  }

  /* The duplicate check and the write share a transaction, so two tabs cannot both win. */
  function saveWithUniqueName(name, build) {
    return store.run(['projects'], 'readwrite', function (tx, done, fail) {
      var projects = tx.objectStore('projects');
      var req = projects.getAll();
      req.onsuccess = function () {
        try {
          var record = build(req.result);
          var taken = req.result.some(function (p) {
            return p.id !== record.id && p.name.toLowerCase() === name.toLowerCase();
          });
          if (taken) throw validationError('A project with this name already exists.');
          projects.put(record);
          done(record);
        } catch (err) { fail(err); }
      };
    });
  }

  root.CCProjects = {
    RATIOS: RATIOS,

    list: function () {
      return store.getAll('projects').then(function (all) {
        return all.sort(function (a, b) { return b.updatedAt - a.updatedAt; });
      });
    },

    get: function (id) { return store.get('projects', id); },

    create: async function (rawName, ratio) {
      var name = cleanName(rawName);
      checkName(name);
      if (!RATIOS.hasOwnProperty(ratio)) throw validationError('Choose an aspect ratio.');
      var now = Date.now();
      return saveWithUniqueName(name, function () {
        return { id: newId(), name: name, ratio: ratio, createdAt: now, updatedAt: now, lastOpenedAt: now, settings: {}, schemaVersion: 1 };
      });
    },

    rename: async function (id, rawName) {
      var name = cleanName(rawName);
      checkName(name);
      return saveWithUniqueName(name, function (all) {
        var project = all.find(function (p) { return p.id === id; });
        if (!project) throw validationError('This project no longer exists.');
        return Object.assign({}, project, { name: name, updatedAt: Date.now() });
      });
    },

    /* Opening updates "recent" order but not the last modified date. */
    open: function (id) {
      return store.run(['projects'], 'readwrite', function (tx, done) {
        var projects = tx.objectStore('projects');
        var req = projects.get(id);
        req.onsuccess = function () {
          if (!req.result) return;
          req.result.lastOpenedAt = Date.now();
          projects.put(req.result);
          done(req.result);
        };
      });
    },

    remove: function (id) { return store.deleteProject(id); }
  };
})(window);
