/* Full backup and restore of projects, characters, scenes, stories, voices and settings.
   Videos are left out because of their size; download them from My Videos. */
(function (root) {
  'use strict';

  var storage = root.CCStorage;
  var STORES = ['projects', 'characters', 'scenes', 'animations', 'audio', 'settings'];
  var MAX = 80 * 1024 * 1024;

  function invalid(m) { var e = new Error(m); e.name = 'ValidationError'; return e; }
  function toData(blob) { return new Promise(function (res, rej) { var r = new FileReader(); r.onload = function () { res(r.result); }; r.onerror = rej; r.readAsDataURL(blob); }); }
  function toBlob(data) {
    var m = /^data:(audio\/[\w.+-]+(?:;[^,]*)?|video\/webm(?:;[^,]*)?);base64,([A-Za-z0-9+/=]*)$/.exec(data);
    if (!m) throw invalid('The backup has a damaged voice clip.');
    var bin = atob(m[2]), bytes = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new Blob([bytes], { type: m[1].split(';')[0] });
  }

  async function exportAll() {
    var data = {};
    for (var i = 0; i < STORES.length; i++) data[STORES[i]] = await storage.getAll(STORES[i]);
    data.animations = data.animations.filter(function (r) { return r.kind !== 'video'; });
    for (var j = 0; j < data.audio.length; j++) {
      var a = data.audio[j];
      if (a.blob) data.audio[j] = Object.assign({}, a, { blob: await toData(a.blob) });
    }
    return JSON.stringify({ app: 'cartoon-studio-backup', version: 1, createdAt: Date.now(), data: data });
  }

  /* Adds what is missing. An item already on this device is replaced only if the backup copy is newer. */
  async function restore(text) {
    if (text.length > MAX) throw invalid('This backup file is too large.');
    var file;
    try { file = JSON.parse(text); } catch (e) { throw invalid('This file is not valid JSON.'); }
    if (!file || file.app !== 'cartoon-studio-backup' || file.version !== 1 || !file.data) throw invalid('This is not a Cartoon Studio backup.');
    var clean = {};
    STORES.forEach(function (s) {
      var key = s === 'settings' ? 'key' : 'id';
      clean[s] = (Array.isArray(file.data[s]) ? file.data[s] : []).filter(function (r) { return r && typeof r[key] === 'string'; });
    });
    // Everything goes through the same checks as normal imports before it is stored.
    clean.projects = clean.projects.filter(function (p) { return typeof p.name === 'string' && root.CCProjects.RATIOS[p.ratio]; });
    clean.characters = clean.characters.map(root.CCCharacters.normalize);
    clean.scenes = clean.scenes.map(root.CCScenes.normalize);
    clean.animations = clean.animations.filter(function (r) { return r.kind === 'story' && typeof r.text === 'string'; });
    clean.audio = clean.audio.map(function (a) { return Object.assign({}, a, { blob: toBlob(String(a.blob)) }); });

    var count = 0;
    await storage.run(STORES, 'readwrite', function (tx) {
      STORES.forEach(function (s) {
        var os = tx.objectStore(s);
        clean[s].forEach(function (record) {
          var req = os.get(s === 'settings' ? record.key : record.id);
          req.onsuccess = function () {
            var old = req.result;
            if (old && !((record.updatedAt || 0) > (old.updatedAt || 0))) return;
            os.put(record); count++;
          };
        });
      });
    });
    return count;
  }

  root.CCBackup = { exportAll: exportAll, restore: restore };
})(window);
