/* Scene data: validation, storage, duplicate, import and export. No screen code here. */
(function (root) {
  'use strict';

  var store = root.CCStorage, assets = root.CCSceneAssets, characters = root.CCCharacters, projects = root.CCProjects;
  var MAX_NAME = 50, MAX_ELEMENTS = 60, MAX_IMPORT = 15 * 1024 * 1024, MAX_UPLOAD = 12 * 1024 * 1024;
  var STYLES = ['speech', 'thought', 'box', 'caption', 'none'];

  function invalid(message) { var e = new Error(message); e.name = 'ValidationError'; return e; }
  function has(o, k) { return Object.prototype.hasOwnProperty.call(o, k); }
  function newId(prefix) { return prefix + '_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 9); }
  function num(v, min, max, def) { v = Number(v); return isFinite(v) ? Math.min(max, Math.max(min, v)) : def; }
  function safeId(v) { return typeof v === 'string' && /^[\w-]{1,80}$/.test(v) ? v : null; }
  function cleanName(n) { return String(n || '').normalize('NFC').replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim(); }
  function dataImage(v) { return typeof v === 'string' && /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(v); }

  function element(e) {
    if (!e || ['character', 'object', 'text'].indexOf(e.type) < 0) return null;
    var out = {
      id: safeId(e.id) || newId('element'), type: e.type,
      x: num(e.x, -600, 1900, 360), y: num(e.y, -600, 1900, 640),
      scale: num(e.scale, 0.05, 8, 1), rotation: num(e.rotation, -360, 360, 0), layer: 1
    };
    if (e.type === 'character') { out.characterId = safeId(e.characterId); if (!out.characterId) return null; }
    if (e.type === 'object') {
      if (safeId(e.assetId)) { out.assetId = e.assetId; out.width = num(e.width, 1, 2000, 300); out.height = num(e.height, 1, 2000, 300); }
      else if (has(assets.OBJECTS, e.objectId)) out.objectId = e.objectId;
      else return null;
    }
    if (e.type === 'text') {
      out.text = String(e.text || '').slice(0, 300);
      out.fontSize = num(e.fontSize, 20, 120, 46);
      out.color = /^#[0-9a-f]{6}$/i.test(e.color) ? e.color : '#1b1b2a';
      out.align = ['left', 'center', 'right'].indexOf(e.align) >= 0 ? e.align : 'center';
      out.style = STYLES.indexOf(e.style) >= 0 ? e.style : 'speech';
    }
    return out;
  }

  /* One dialogue entry per text element. The Audio Engine will fill in audioId and timing. */
  function dialogueFor(scene, old) {
    return scene.elements.filter(function (e) { return e.type === 'text'; }).map(function (e) {
      var d = (old || []).find(function (x) { return x && x.elementId === e.id; }) || {};
      var speaker = safeId(d.speakerElementId);
      if (!scene.elements.some(function (x) { return x.id === speaker && x.type === 'character'; })) speaker = null;
      return { id: safeId(d.id) || newId('dialogue'), elementId: e.id, speakerElementId: speaker, text: e.text,
        start: num(d.start, 0, scene.duration, 0), duration: num(d.duration, 0, 60, scene.duration), audioId: safeId(d.audioId) };
    });
  }

  function normalize(data) {
    var bg = data.background || {};
    var scene = {
      schemaVersion: 1,
      id: safeId(data.id), projectId: safeId(data.projectId),
      name: cleanName(data.name).slice(0, MAX_NAME),
      duration: Math.round(num(data.duration, 1, 60, 5) * 10) / 10,
      aspectRatio: data.aspectRatio === '16:9' ? '16:9' : '9:16',
      background: bg.type === 'custom' && safeId(bg.id) ? { type: 'custom', id: bg.id } : { type: 'preset', id: has(assets.BACKGROUNDS, bg.id) ? bg.id : 'park' },
      elements: (Array.isArray(data.elements) ? data.elements : []).slice(0, MAX_ELEMENTS).map(element).filter(Boolean),
      assets: {}, characterCache: {},
      createdAt: Number(data.createdAt) || Date.now(), updatedAt: Number(data.updatedAt) || Date.now()
    };
    var seen = {};
    scene.elements.forEach(function (e, i) {
      if (seen[e.id]) e.id = newId('element');
      seen[e.id] = true;
      e.layer = i + 1;
    });
    // Keep only the pictures and characters the scene still uses.
    var usedAssets = scene.elements.map(function (e) { return e.assetId; }).concat(scene.background.type === 'custom' ? scene.background.id : null);
    usedAssets.forEach(function (id) { if (id && data.assets && dataImage(data.assets[id])) scene.assets[id] = data.assets[id]; });
    scene.elements.forEach(function (e) {
      var c = e.characterId && data.characterCache && data.characterCache[e.characterId];
      if (c) scene.characterCache[e.characterId] = characters.normalize(c);
    });
    scene.dialogue = dialogueFor(scene, data.dialogue);
    return scene;
  }

  /* The library is the source of truth; the cached copy only covers deleted characters. */
  async function refreshCharacters(scene) {
    for (var i = 0; i < scene.elements.length; i++) {
      var id = scene.elements[i].characterId;
      if (!id) continue;
      var found = await characters.get(id);
      if (found) scene.characterCache[id] = found;
    }
    return scene;
  }

  async function get(id) {
    var found = await store.get('scenes', id);
    return found ? refreshCharacters(normalize(found)) : null;
  }

  async function list(projectId) {
    var all = (await store.getAll('scenes')).map(normalize);
    if (projectId) all = all.filter(function (s) { return s.projectId === projectId; });
    return all.sort(function (a, b) { return b.updatedAt - a.updatedAt; });
  }

  /* Saves the scene and bumps its project's modified date in one transaction. */
  async function save(scene) {
    var name = cleanName(scene.name);
    if (!name) throw invalid('Enter a scene name.');
    if (name.length > MAX_NAME) throw invalid('Use ' + MAX_NAME + ' characters or fewer.');
    var record = normalize(scene);
    record.id = record.id || newId('scene');
    record.updatedAt = Date.now();
    await store.run(['projects', 'scenes'], 'readwrite', function (tx, done, fail) {
      var req = tx.objectStore('projects').get(record.projectId || '');
      req.onsuccess = function () {
        var project = req.result;
        if (!project) return fail(invalid('The project for this scene no longer exists.'));
        record.aspectRatio = project.ratio;
        project.updatedAt = record.updatedAt;
        tx.objectStore('projects').put(project);
        tx.objectStore('scenes').put(record);
        done(record);
      };
    });
    return record;
  }

  async function create(name, projectId, start) {
    var project = await projects.get(projectId);
    if (!project) throw invalid('Choose a project.');
    var dim = root.CCRenderer.size(project.ratio);
    var template = start && assets.TEMPLATES[start.template];
    var scene = { name: name, projectId: projectId, aspectRatio: project.ratio, duration: 5, elements: [],
      background: { type: 'preset', id: template ? template.background : (start && start.background) || 'park' } };
    if (template) {
      scene.elements = template.items.map(function (it) {
        if (it[0] === 'text') return { type: 'text', text: it[3], x: dim.w * it[1], y: dim.h * it[2], fontSize: 46, style: 'box' };
        var o = assets.OBJECTS[it[0]];
        return { type: 'object', objectId: it[0], x: dim.w * it[1], y: dim.h * it[2] - o.h / 2 * (Math.min(dim.w, dim.h) * it[3] / o.w) + o.h / 4, scale: Math.min(dim.w, dim.h) * it[3] / o.w };
      });
    }
    return save(scene);
  }

  async function rename(id, name) {
    var scene = await get(id);
    if (!scene) throw invalid('This scene no longer exists.');
    scene.name = name;
    return save(scene);
  }

  async function duplicate(id) {
    var scene = await get(id);
    if (!scene) throw invalid('This scene no longer exists.');
    scene.id = null;
    scene.createdAt = Date.now();
    scene.name = scene.name.slice(0, MAX_NAME - 7) + ' (copy)';
    return save(scene);
  }

  function toJSON(scene) {
    var out = normalize(scene);
    delete out.projectId;
    return JSON.stringify(out, null, 2);
  }

  /* Always creates a new scene. Characters missing from this device are added to the library. */
  async function importJSON(text) {
    if (text.length > MAX_IMPORT) throw invalid('This file is too large to be a scene.');
    var data;
    try { data = JSON.parse(text); } catch (e) { throw invalid('This file is not valid JSON.'); }
    if (!data || data.schemaVersion !== 1 || !Array.isArray(data.elements) || !data.background) throw invalid('This is not a scene file.');
    var scene = normalize(data);
    scene.id = null;
    scene.name = scene.name || 'Imported scene';
    scene.createdAt = Date.now();
    var project = (await projects.list()).find(function (p) { return p.ratio === scene.aspectRatio; });
    if (!project) project = await projects.create('Imported ' + scene.aspectRatio.replace(':', 'x') + ' ' + Date.now().toString(36), scene.aspectRatio);
    scene.projectId = project.id;
    for (var id in scene.characterCache) {
      if (!(await characters.get(id))) await store.put('characters', Object.assign({}, scene.characterCache[id], { id: id, name: scene.characterCache[id].name || 'Imported character' }));
    }
    var saved = await save(scene);
    return { scene: saved, project: project };
  }

  /* Turn an uploaded picture into a size-limited bitmap. SVG is rasterised, so its scripts never run. */
  async function readImage(file, kind) {
    var isSvg = file.type === 'image/svg+xml' || /\.svg$/i.test(file.name);
    var allowed = kind === 'background' ? ['image/jpeg', 'image/png', 'image/webp'] : ['image/png', 'image/webp'];
    if (!(allowed.indexOf(file.type) >= 0 || (kind === 'object' && isSvg))) throw invalid(kind === 'background' ? 'Choose a JPG, PNG or WebP picture.' : 'Choose a PNG, SVG or WebP picture.');
    if (file.size > MAX_UPLOAD) throw invalid('This picture is larger than 12 MB. Choose a smaller one.');
    var blob = file;
    if (isSvg) {
      var doc = new DOMParser().parseFromString(await file.text(), 'image/svg+xml');
      var svg = doc.documentElement;
      if (svg.localName !== 'svg') throw invalid('This SVG file could not be read.');
      var box = (svg.getAttribute('viewBox') || '').trim().split(/[\s,]+/).map(Number);
      if (box.length === 4 && box[2] > 0 && box[3] > 0) {
        var k = 800 / Math.max(box[2], box[3]);
        svg.setAttribute('width', box[2] * k); svg.setAttribute('height', box[3] * k);
      }
      blob = new Blob([new XMLSerializer().serializeToString(doc)], { type: 'image/svg+xml' });
    }
    var url = URL.createObjectURL(blob);
    try {
      var img = new Image();
      img.src = url;
      try { await img.decode(); } catch (e) { throw invalid('This picture could not be read.'); }
      var w = img.naturalWidth, h = img.naturalHeight;
      if (!w || !h) throw invalid('This picture has no size.');
      if (w * h > 40e6) throw invalid('This picture has too many pixels. Choose one under 40 megapixels.');
      var limit = kind === 'background' ? 1600 : 800, scale = Math.min(1, limit / Math.max(w, h));
      var canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(w * scale)); canvas.height = Math.max(1, Math.round(h * scale));
      canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
      var data = canvas.toDataURL('image/webp', 0.85);
      var out = { id: newId('asset'), data: data, width: canvas.width, height: canvas.height };
      canvas.width = canvas.height = 0; // release memory early on phones
      return out;
    } finally { URL.revokeObjectURL(url); }
  }

  root.CCScenes = {
    MAX_ELEMENTS: MAX_ELEMENTS, newId: newId, normalize: normalize, get: get, list: list, save: save, create: create,
    rename: rename, duplicate: duplicate, toJSON: toJSON, importJSON: importJSON, readImage: readImage,
    remove: function (id) { return store.remove('scenes', id); }
  };
})(window);
