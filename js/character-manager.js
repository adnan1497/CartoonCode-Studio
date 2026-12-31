/* Character data: validation, saving, duplicating, import and export. No UI code here. */
(function (root) {
  'use strict';

  var art = root.CCArt, store = root.CCStorage;
  var MAX_NAME = 40;
  var MAX_FILE = 200 * 1024;

  function invalid(message) { var e = new Error(message); e.name = 'ValidationError'; return e; }
  function has(obj, key) { return Object.prototype.hasOwnProperty.call(obj, key); }
  function cleanName(name) { return String(name || '').normalize('NFC').replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim(); }
  function newId() { return 'character_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 10); }

  /* Keep only known options and #RRGGBB colours. Anything else falls back to the type default,
     which also makes imported files safe to turn into SVG. */
  function fill(source, fallback) {
    var out = {};
    Object.keys(fallback).forEach(function (key) {
      var def = fallback[key], value = source && source[key];
      if (typeof def === 'object') out[key] = fill(value, def);
      else if (def.charAt(0) === '#') out[key] = typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value) ? value : def;
      else out[key] = typeof value === 'string' && has(art.OPTIONS[key], value) ? value : def;
    });
    return out;
  }

  function normalize(data) {
    var type = data && has(art.OPTIONS.type, data.type) ? data.type : 'boy';
    return {
      id: typeof data.id === 'string' ? data.id : null,
      name: cleanName(data.name).slice(0, MAX_NAME),
      type: type,
      appearance: fill(data.appearance, art.defaults(type)),
      expression: has(art.OPTIONS.expression, data.expression) ? data.expression : 'happy',
      defaultAction: has(art.OPTIONS.action, data.defaultAction) ? data.defaultAction : 'idle',
      createdAt: Number(data.createdAt) || Date.now(),
      updatedAt: Number(data.updatedAt) || Date.now(),
      schemaVersion: 1
    };
  }

  function create(type) { return normalize({ type: type }); }

  async function list() {
    var all = await store.getAll('characters');
    return all.map(normalize).sort(function (a, b) { return b.updatedAt - a.updatedAt; });
  }

  async function get(id) {
    var found = await store.get('characters', id);
    return found ? normalize(found) : null;
  }

  async function save(character) {
    var name = cleanName(character.name);
    if (!name) throw invalid('Enter a character name.');
    if (name.length > MAX_NAME) throw invalid('Use ' + MAX_NAME + ' characters or fewer.');
    var record = normalize(character);
    record.id = record.id || newId();
    record.updatedAt = Date.now();
    await store.put('characters', record);
    return record;
  }

  async function duplicate(id) {
    var source = await get(id);
    if (!source) throw invalid('This character no longer exists.');
    source.id = null;
    source.createdAt = Date.now();
    source.name = source.name.slice(0, MAX_NAME - 7) + ' (copy)';
    return save(source);
  }

  function toJSON(character) { return JSON.stringify(normalize(character), null, 2); }

  /* Always saves as a new character, so an import never overwrites an existing one. */
  async function importJSON(text) {
    if (text.length > MAX_FILE) throw invalid('This file is too large to be a character.');
    var data;
    try { data = JSON.parse(text); } catch (e) { throw invalid('This file is not valid JSON.'); }
    if (!data || typeof data !== 'object' || !has(art.OPTIONS.type, data.type) || !data.appearance || typeof data.appearance !== 'object') {
      throw invalid('This is not a character file.');
    }
    var record = normalize(data);
    record.id = null;
    record.name = record.name || 'Imported character';
    record.createdAt = Date.now();
    return save(record);
  }

  root.CCCharacters = {
    MAX_FILE: MAX_FILE, normalize: normalize, create: create, list: list, get: get, save: save,
    duplicate: duplicate, toJSON: toJSON, importJSON: importJSON,
    remove: function (id) { return store.remove('characters', id); }
  };
})(window);
