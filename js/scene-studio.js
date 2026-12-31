/* Scene Studio screens: home (scenes, templates, backgrounds) and the visual editor. */
(function (root) {
  'use strict';

  var assets = root.CCSceneAssets, scenes = root.CCScenes, R = root.CCRenderer, projects = root.CCProjects, characters = root.CCCharacters;
  var drafts = {}; // unsaved edits, kept while the app stays open
  var homeTab = 'My Scenes';

  function ui() { return root.CCUI; }
  function el() { return ui().el.apply(null, arguments); }
  function btn(label, cls, fn, aria) { return ui().button(label, cls, fn, aria); }
  function copy(o) { // pictures and characters are never edited in place, so they can be shared
    var c = JSON.parse(JSON.stringify(Object.assign({}, o, { assets: {}, characterCache: {} })));
    c.assets = Object.assign({}, o.assets); c.characterCache = Object.assign({}, o.characterCache);
    return c;
  }
  function svgSrc(svg) { return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg); }

  function modal(title) {
    var error = el('p', { class: 'error', role: 'alert' });
    var body = el('div', {});
    var actions = el('div', { class: 'actions' });
    var dialog = el('dialog', { class: 'sheet' }, el('h2', {}, title), body, error, actions);
    var close = btn('Close', '', function () { dialog.close(); });
    actions.append(close);
    dialog.addEventListener('close', function () { dialog.remove(); });
    document.body.append(dialog);
    dialog.showModal();
    return { dialog: dialog, body: body, actions: actions, close: close, error: function (err) { error.textContent = ui().storageMessage(err); } };
  }

  function download(scene) {
    var url = URL.createObjectURL(new Blob([scenes.toJSON(scene)], { type: 'application/json' }));
    var safe = scene.name.replace(/[^\p{L}\p{M}\p{N} _-]/gu, '').trim() || 'scene';
    var a = el('a', { href: url, download: safe + '.scene.json' });
    document.body.append(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 2000);
    ui().toast('Saved ' + safe + '.scene.json to your downloads');
  }

  /* ---------- new scene ---------- */

  async function newScene(start) {
    start = start || {};
    var all = await projects.list();
    var m = modal('New Scene');
    m.close.textContent = 'Cancel';
    if (!all.length) {
      m.body.append(el('p', {}, 'A scene belongs to a project. The project sets 9:16 or 16:9.'));
      m.actions.append(btn('9:16 project', 'primary', function () { quick('9:16'); }), btn('16:9 project', 'primary', function () { quick('16:9'); }));
      return;
    }
    async function quick(ratio) {
      try { await projects.create('My Cartoon ' + ratio.replace(':', 'x'), ratio); m.dialog.close(); newScene(start); } catch (err) { m.error(err); }
    }
    var name = el('input', { type: 'text', id: 'scene-new-name', maxlength: '50', autocomplete: 'off' });
    name.value = start.template ? assets.TEMPLATES[start.template].label : start.background ? assets.BACKGROUNDS[start.background][0] + ' scene' : '';
    var select = el('select', { id: 'scene-new-project' });
    all.forEach(function (p) { select.append(el('option', { value: p.id }, p.name + ' (' + p.ratio + ')')); });
    if (start.projectId) select.value = start.projectId;
    var create = btn('Create Scene', 'primary', async function () {
      create.disabled = true;
      try {
        var scene = await scenes.create(name.value, select.value, start);
        m.dialog.close();
        location.hash = '#/scene/' + scene.id;
      } catch (err) { m.error(err); create.disabled = false; }
    });
    m.body.append(el('label', { for: 'scene-new-name' }, 'Scene name'), name, el('label', { for: 'scene-new-project' }, 'Project'), select);
    m.actions.append(create);
  }

  /* ---------- scene cards ---------- */

  function thumbnail(scene, renderer) {
    var s = R.size(scene.aspectRatio), k = 160 / Math.max(s.w, s.h);
    var canvas = el('canvas', { class: 'thumb', width: String(Math.round(s.w * k)), height: String(Math.round(s.h * k)), 'aria-hidden': 'true' });
    var ctx = canvas.getContext('2d');
    ctx.scale(k, k);
    renderer.ready(scene).then(function () { renderer.draw(ctx, scene); });
    return canvas;
  }

  async function sceneCards(projectId) {
    var all = await scenes.list(projectId);
    var renderer = new R.Renderer();
    var list = el('ul', { class: 'grid scenes' });
    for (var i = 0; i < all.length; i++) {
      (function (s) {
        var act = function (work, msg) {
          return async function () { try { await work(); ui().toast(msg); ui().render(); } catch (err) { ui().toast(ui().storageMessage(err)); } };
        };
        list.append(el('li', { class: 'card' },
          el('a', { class: 'card-main', href: '#/scene/' + s.id }, thumbnail(s, renderer),
            el('span', {}, el('strong', {}, s.name), el('small', {}, s.aspectRatio + ' · ' + s.duration + ' s'))),
          el('div', { class: 'card-actions' },
            el('a', { class: 'btn primary', href: '#/scene/' + s.id }, 'Edit'),
            btn('Rename', '', function () { renameScene(s); }, 'Rename ' + s.name),
            btn('Copy', '', act(function () { return scenes.duplicate(s.id); }, 'Scene duplicated'), 'Duplicate ' + s.name),
            btn('Export', '', async function () { download(await scenes.get(s.id)); }, 'Export ' + s.name),
            btn('Delete', 'danger-text', function () { deleteScene(s); }, 'Delete ' + s.name))));
      })(await refresh(all[i]));
    }
    return { list: list, count: all.length };
  }
  async function refresh(s) { return (await scenes.get(s.id)) || s; }

  function renameScene(scene) {
    var m = modal('Rename Scene');
    m.close.textContent = 'Cancel';
    var input = el('input', { type: 'text', id: 'scene-rename', maxlength: '50', autocomplete: 'off' });
    input.value = scene.name;
    m.body.append(el('label', { for: 'scene-rename' }, 'Scene name'), input);
    m.actions.append(btn('Save Name', 'primary', async function () {
      try { await scenes.rename(scene.id, input.value); if (drafts[scene.id]) drafts[scene.id].name = input.value; m.dialog.close(); ui().toast('Scene renamed'); ui().render(); } catch (err) { m.error(err); }
    }));
  }

  function deleteScene(scene) {
    var m = modal('Delete scene?');
    m.close.textContent = 'Cancel';
    m.body.append(el('p', {}, '“' + scene.name + '” will be permanently removed from this device.'));
    m.actions.append(btn('Delete', 'danger', async function () {
      try { await scenes.remove(scene.id); delete drafts[scene.id]; m.dialog.close(); ui().toast('Scene deleted'); ui().render(); } catch (err) { m.error(err); }
    }));
  }

  /* ---------- home ---------- */

  function tiles(entries) {
    var list = el('ul', { class: 'tiles' });
    entries.forEach(function (e) {
      list.append(el('li', {}, el('button', { type: 'button', class: 'tile', onclick: e.pick },
        el('img', { src: e.src, alt: '', loading: 'lazy' }), el('span', {}, e.label))));
    });
    return list;
  }

  function backgroundEntries(pick) {
    return Object.keys(assets.BACKGROUNDS).map(function (id) {
      return { label: assets.BACKGROUNDS[id][0], src: svgSrc(assets.backgroundSvg(id, 1280, 720)), pick: function () { pick(id); } };
    });
  }

  async function home() {
    var cards = await sceneCards();
    var file = el('input', { type: 'file', accept: '.json,application/json', hidden: '', id: 'scene-import' });
    file.addEventListener('change', async function () {
      var f = file.files[0];
      if (!f) return;
      try {
        if (f.size > 15 * 1024 * 1024) throw Object.assign(new Error('This file is too large to be a scene.'), { name: 'ValidationError' });
        var result = await scenes.importJSON(await f.text());
        ui().toast('Imported into project “' + result.project.name + '”');
        ui().render();
      } catch (err) { ui().toast(ui().storageMessage(err)); }
      file.value = '';
    });

    var content = el('div', {});
    var tabs = el('div', { class: 'tabs', role: 'tablist' });
    var views = {
      'My Scenes': function () {
        return cards.count ? cards.list : el('div', { class: 'empty' }, el('p', {}, 'No scenes yet.'), btn('Create your first scene', 'primary', function () { newScene(); }));
      },
      'Scene Templates': function () {
        return tiles(Object.keys(assets.TEMPLATES).map(function (id) {
          var t = assets.TEMPLATES[id];
          return { label: t.label, src: svgSrc(assets.backgroundSvg(t.background, 1280, 720)), pick: function () { newScene({ template: id }); } };
        }));
      },
      'Background Library': function () { return tiles(backgroundEntries(function (id) { newScene({ background: id }); })); }
    };
    function show(tab) {
      homeTab = tab;
      tabs.querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-selected', String(b.textContent === tab)); });
      content.replaceChildren(views[tab]());
    }
    Object.keys(views).forEach(function (tab) { tabs.append(el('button', { type: 'button', role: 'tab', onclick: function () { show(tab); } }, tab)); });
    show(homeTab);

    return [
      el('a', { class: 'back', href: '#/' }, '‹ Back to Dashboard'),
      el('div', { class: 'heading' }, el('h1', {}, 'Scene Studio'),
        el('div', { class: 'actions' }, btn('Import JSON', '', function () { file.click(); }), btn('+ Create New Scene', 'primary', function () { newScene(); }))),
      file, tabs, content
    ];
  }

  /* Scenes of one project, shown on the project page. */
  async function projectScenes(projectId) {
    var cards = await sceneCards(projectId);
    return el('section', {},
      el('div', { class: 'heading' }, el('h2', {}, 'Scenes'), btn('+ New Scene', 'primary', function () { newScene({ projectId: projectId }); })),
      cards.count ? cards.list : el('p', { class: 'muted' }, 'No scenes in this project yet.'));
  }

  /* ---------- editor ---------- */

  async function editor(id) {
    var saved = await scenes.get(id);
    if (!saved) return [el('h1', {}, 'Scene not found'), el('a', { class: 'btn', href: '#/studio/scenes' }, 'Back to Scene Studio')];
    var project = await projects.get(saved.projectId);
    if (project) saved.aspectRatio = project.ratio;
    var scene = drafts[id] ? copy(drafts[id]) : copy(saved);
    Object.assign(scene.characterCache, saved.characterCache); // pick up Character Studio edits
    var selected = null;
    var dim = R.size(scene.aspectRatio);

    var canvas = el('canvas', { id: 'scene-canvas', width: String(dim.w), height: String(dim.h), 'aria-label': 'Scene canvas. Drag items to move them.' });
    canvas.style.aspectRatio = dim.w + ' / ' + dim.h;
    canvas.style.width = 'min(100%, ' + (56 * dim.w / dim.h).toFixed(1) + 'vh)';
    var ctx = canvas.getContext('2d');
    var queued = false;
    var renderer = new R.Renderer(draw);
    function draw() {
      if (queued) return;
      queued = true;
      requestAnimationFrame(function () { queued = false; renderer.draw(ctx, scene, selected); });
    }

    var status = el('span', { class: 'muted status' });
    function touched() {
      drafts[id] = scene;
      status.textContent = 'Unsaved changes';
      draw();
    }
    function current() { return scene.elements.find(function (e) { return e.id === selected; }); }

    var toolbar = el('div', { class: 'toolbar', role: 'toolbar', 'aria-label': 'Selected item' });
    var textPanel = el('div', { class: 'card pad text-panel' });
    var layers = el('ul', { class: 'layers' });
    var hint = el('p', { class: 'muted hint' });

    function label(e) {
      if (e.type === 'text') return 'Text: ' + (e.text.slice(0, 24) || '(empty)');
      if (e.type === 'character') { var c = scene.characterCache[e.characterId]; return c ? c.name : 'Missing character'; }
      return e.objectId ? assets.OBJECTS[e.objectId].label : 'My picture';
    }

    function refreshLayers() {
      layers.replaceChildren.apply(layers, scene.elements.slice().reverse().map(function (e) {
        return el('li', {}, el('button', { type: 'button', class: 'layer', 'aria-pressed': String(e.id === selected), onclick: function () { select(e.id); } }, label(e)));
      }));
      if (!scene.elements.length) layers.append(el('li', { class: 'muted' }, 'Nothing added yet.'));
    }

    function refreshSelection() {
      var e = current();
      toolbar.querySelectorAll('button').forEach(function (b) { b.disabled = !e; });
      hint.textContent = e ? label(e) + ' selected. Drag to move, pinch to resize or turn.' : 'Tap an item to select it.';
      textPanel.hidden = !e || e.type !== 'text';
      if (!textPanel.hidden) fillTextPanel(e);
      refreshLayers();
    }
    function select(next) { selected = next; refreshSelection(); draw(); }

    function edit(fn) { var e = current(); if (!e) return; fn(e); touched(); refreshSelection(); }

    function move(to) { // array order is layer order
      edit(function (e) {
        var list = scene.elements, i = list.indexOf(e);
        var j = to === 'front' ? list.length - 1 : to === 'back' ? 0 : Math.min(list.length - 1, Math.max(0, i + to));
        list.splice(i, 1); list.splice(j, 0, e);
        list.forEach(function (x, n) { x.layer = n + 1; });
      });
    }

    function add(e) {
      if (scene.elements.length >= scenes.MAX_ELEMENTS) { ui().toast('A scene can hold ' + scenes.MAX_ELEMENTS + ' items.'); return false; }
      e.id = scenes.newId('element'); e.rotation = 0; e.layer = scene.elements.length + 1;
      scene.elements.push(e);
      selected = e.id;
      touched(); refreshSelection();
      return true;
    }

    [['− Smaller', function () { edit(function (e) { e.scale = Math.max(0.05, e.scale / 1.12); }); }],
     ['+ Bigger', function () { edit(function (e) { e.scale = Math.min(8, e.scale * 1.12); }); }],
     ['⟲ Turn left', function () { edit(function (e) { e.rotation = (e.rotation - 15) % 360; }); }],
     ['⟳ Turn right', function () { edit(function (e) { e.rotation = (e.rotation + 15) % 360; }); }],
     ['Duplicate', function () { var e = current(); if (e) add(Object.assign({}, e, { x: e.x + 40, y: e.y + 40 })); }],
     ['Delete', function () { edit(function (e) { scene.elements.splice(scene.elements.indexOf(e), 1); selected = null; }); }],
     ['Bring forward', function () { move(1); }],
     ['Send backward', function () { move(-1); }],
     ['To front', function () { move('front'); }],
     ['To back', function () { move('back'); }]
    ].forEach(function (t) { toolbar.append(btn(t[0], t[0] === 'Delete' ? 'danger-text' : '', t[1])); });

    /* ----- touch and mouse ----- */
    var pointers = new Map(), gesture = null;
    function point(ev) {
      var r = canvas.getBoundingClientRect();
      return { x: (ev.clientX - r.left - canvas.clientLeft) * dim.w / canvas.clientWidth, y: (ev.clientY - r.top - canvas.clientTop) * dim.h / canvas.clientHeight };
    }
    function startGesture() {
      var e = current(), p = Array.from(pointers.values());
      if (!e || !p.length) { gesture = null; return; }
      gesture = { x: e.x, y: e.y, scale: e.scale, rotation: e.rotation, p: p.map(function (q) { return { x: q.x, y: q.y }; }) };
    }
    canvas.addEventListener('pointerdown', function (ev) {
      ev.preventDefault();
      var p = point(ev);
      pointers.set(ev.pointerId, p);
      try { canvas.setPointerCapture(ev.pointerId); } catch (e) { /* pointer already gone */ }
      if (pointers.size === 1) {
        var found = renderer.hit(scene, p.x, p.y);
        select(found ? found.id : null);
      }
      startGesture();
    });
    canvas.addEventListener('pointermove', function (ev) {
      if (!pointers.has(ev.pointerId)) return;
      pointers.set(ev.pointerId, point(ev));
      var e = current();
      if (!e || !gesture) return;
      var p = Array.from(pointers.values()), g = gesture, x = g.x, y = g.y;
      if (p.length === 1 || g.p.length === 1) { x += p[0].x - g.p[0].x; y += p[0].y - g.p[0].y; }
      else {
        var d0 = Math.hypot(g.p[1].x - g.p[0].x, g.p[1].y - g.p[0].y), d1 = Math.hypot(p[1].x - p[0].x, p[1].y - p[0].y);
        if (d0 > 5) e.scale = Math.min(8, Math.max(0.05, g.scale * d1 / d0));
        var turn = (Math.atan2(p[1].y - p[0].y, p[1].x - p[0].x) - Math.atan2(g.p[1].y - g.p[0].y, g.p[1].x - g.p[0].x)) * 180 / Math.PI;
        e.rotation = (g.rotation + turn) % 360;
        x += (p[0].x + p[1].x - g.p[0].x - g.p[1].x) / 2; y += (p[0].y + p[1].y - g.p[0].y - g.p[1].y) / 2;
      }
      // Keep the centre on screen so an item can never be lost.
      x = Math.min(dim.w, Math.max(0, x)); y = Math.min(dim.h, Math.max(0, y));
      if (x !== e.x || y !== e.y || p.length > 1) { e.x = x; e.y = y; touched(); }
    });
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (type) {
      canvas.addEventListener(type, function (ev) { if (pointers.delete(ev.pointerId)) startGesture(); });
    });

    /* ----- pickers ----- */
    function fileButton(text, accept, kind, use, m) {
      var input = el('input', { type: 'file', accept: accept, hidden: '' });
      input.addEventListener('change', async function () {
        if (!input.files[0]) return;
        try { var picture = await scenes.readImage(input.files[0], kind); use(picture); m.dialog.close(); }
        catch (err) { m.error(err); }
        input.value = '';
      });
      return el('div', { class: 'upload' }, btn(text, 'primary', function () { input.click(); }), input);
    }

    function pickBackground() {
      var m = modal('Choose a background');
      m.body.append(
        fileButton('Upload from phone (JPG, PNG, WebP)', 'image/jpeg,image/png,image/webp', 'background', function (pic) {
          scene.assets[pic.id] = pic.data; scene.background = { type: 'custom', id: pic.id }; touched();
        }, m),
        tiles(backgroundEntries(function (bg) { scene.background = { type: 'preset', id: bg }; touched(); m.dialog.close(); })));
    }

    async function pickCharacter() {
      var all = await characters.list();
      var m = modal('Add a character');
      if (!all.length) m.body.append(el('p', {}, 'Your Character Library is empty.'), el('a', { class: 'btn primary', href: '#/character/new' }, 'Create a character'));
      else m.body.append(tiles(all.map(function (c) {
        return { label: c.name, src: svgSrc(root.CCArt.svg(c)), pick: function () {
          scene.characterCache[c.id] = c;
          add({ type: 'character', characterId: c.id, x: dim.w / 2, y: dim.h * 0.66, scale: (dim.h > dim.w ? dim.h * 0.42 : dim.h * 0.66) / 624 });
          m.dialog.close();
        } };
      })));
    }

    function pickObject() {
      var m = modal('Add an object');
      m.body.append(
        fileButton('Upload picture (transparent PNG, SVG, WebP)', 'image/png,image/webp,image/svg+xml,.svg', 'object', function (pic) {
          scene.assets[pic.id] = pic.data;
          add({ type: 'object', assetId: pic.id, width: pic.width, height: pic.height, x: dim.w / 2, y: dim.h / 2, scale: Math.min(dim.w, dim.h) * 0.4 / Math.max(pic.width, pic.height) });
        }, m),
        tiles(Object.keys(assets.OBJECTS).map(function (oid) {
          var o = assets.OBJECTS[oid];
          return { label: o.label, src: svgSrc(assets.objectSvg(oid)), pick: function () {
            add({ type: 'object', objectId: oid, x: dim.w / 2, y: dim.h * 0.72, scale: Math.min(dim.w, dim.h) * 0.3 / Math.max(o.w, o.h) });
            m.dialog.close();
          } };
        })));
    }

    function addText() { add({ type: 'text', text: 'Hello!', x: dim.w / 2, y: dim.h * 0.2, scale: 1, fontSize: 46, color: '#1b1b2a', align: 'center', style: 'speech' }); }

    /* ----- text panel ----- */
    function choices(entries) {
      var s = el('select', {});
      entries.forEach(function (o) { s.append(el('option', { value: o[0] }, o[1])); });
      return s;
    }
    var fields = {
      text: el('textarea', { id: 'text-content', rows: '3', maxlength: '300' }),
      fontSize: el('input', { type: 'range', id: 'text-size', min: '20', max: '120', step: '2' }),
      color: el('input', { type: 'color', id: 'text-color' }),
      align: choices([['left', 'Left'], ['center', 'Center'], ['right', 'Right']]),
      style: choices([['speech', 'Speech bubble'], ['thought', 'Thought bubble'], ['box', 'White box'], ['caption', 'Dark caption'], ['none', 'No background']]),
      speaker: el('select', {})
    };
    function dialogueEntry(e) {
      var d = scene.dialogue.find(function (x) { return x.elementId === e.id; });
      if (!d) { d = { elementId: e.id, speakerElementId: null, start: 0 }; scene.dialogue.push(d); }
      return d;
    }
    Object.keys(fields).forEach(function (key) {
      var f = fields[key];
      f.addEventListener(key === 'align' || key === 'style' || key === 'speaker' ? 'change' : 'input', function () {
        var e = current();
        if (!e) return;
        if (key === 'speaker') dialogueEntry(e).speakerElementId = f.value || null;
        else {
          e[key] = key === 'fontSize' ? Number(f.value) : f.value;
          // A dark caption needs light text, and the reverse.
          if (key === 'style' && f.value === 'caption') e.color = '#ffffff';
          if (key === 'style' && f.value !== 'caption' && e.color === '#ffffff') e.color = '#1b1b2a';
          if (key === 'style') fields.color.value = e.color;
        }
        touched(); refreshLayers();
      });
    });
    [['text', 'Text'], ['fontSize', 'Font size'], ['color', 'Text color'], ['align', 'Alignment'], ['style', 'Background style'], ['speaker', 'Spoken by']].forEach(function (f) {
      var node = fields[f[0]];
      if (!node.id) node.id = 'text-' + f[0];
      textPanel.append(el('label', { for: node.id }, f[1]), node);
    });
    function fillTextPanel(e) {
      ['text', 'fontSize', 'color', 'align', 'style'].forEach(function (k) { if (document.activeElement !== fields[k]) fields[k].value = e[k]; });
      fields.speaker.replaceChildren(el('option', { value: '' }, 'Narrator / none'));
      scene.elements.filter(function (x) { return x.type === 'character'; }).forEach(function (x) { fields.speaker.append(el('option', { value: x.id }, label(x))); });
      fields.speaker.value = dialogueEntry(e).speakerElementId || '';
    }

    /* ----- name, duration, save, preview ----- */
    var name = el('input', { type: 'text', id: 'scene-name', maxlength: '50', autocomplete: 'off' });
    name.value = scene.name;
    name.addEventListener('input', function () { scene.name = name.value; touched(); });
    var duration = el('input', { type: 'number', id: 'scene-duration', min: '1', max: '60', step: '1', inputmode: 'decimal' });
    duration.value = scene.duration;
    duration.addEventListener('change', function () {
      var v = parseFloat(duration.value);
      var fixed = isFinite(v) ? Math.min(60, Math.max(1, Math.round(v * 10) / 10)) : scene.duration;
      if (fixed !== v) ui().toast('Duration must be 1 to 60 seconds.');
      duration.value = scene.duration = fixed;
      touched();
    });

    async function save() {
      saveButton.disabled = true;
      try {
        var record = await scenes.save(scene);
        delete drafts[id];
        scene.name = name.value = record.name;
        scene.dialogue = record.dialogue;
        scene.assets = record.assets;
        status.textContent = 'Saved';
        ui().toast('Scene saved');
      } catch (err) { ui().toast(ui().storageMessage(err)); }
      finally { saveButton.disabled = false; }
    }
    var saveButton = btn('Save', 'primary', save);

    async function preview() {
      var m = modal('Preview · ' + scene.duration + ' s');
      m.body.append(el('p', { class: 'muted' }, 'Still picture for the scene length. Movement arrives with the Animation Engine.'));
      var view = el('canvas', { class: 'preview-canvas', width: String(dim.w), height: String(dim.h) });
      var bar = el('progress', { max: '1', value: '0' });
      m.body.append(view, bar);
      var snapshot = scenes.normalize(scene), total = snapshot.duration * 1000;
      await renderer.ready(snapshot);
      renderer.draw(view.getContext('2d'), snapshot);
      var start = performance.now();
      (function tick(now) {
        if (!view.isConnected) return;
        bar.value = Math.min(1, ((now || start) - start) / total);
        if (bar.value < 1) requestAnimationFrame(tick);
      })();
    }

    status.textContent = drafts[id] ? 'Unsaved changes' : 'Saved';
    refreshSelection();
    draw();

    return [
      el('div', { class: 'editor-bar' },
        el('a', { class: 'back', href: '#/studio/scenes' }, '‹ My Scenes'),
        el('a', { class: 'back', href: '#/project/' + scene.projectId }, 'Project ›')),
      el('label', { for: 'scene-name' }, 'Scene name'), name,
      el('div', { class: 'save-row top' }, saveButton, btn('Preview', '', preview),
        btn('Export', '', function () { try { download(scene); } catch (err) { ui().toast(ui().storageMessage(err)); } }), status),
      el('div', { class: 'scene-editor' },
        el('div', { class: 'stage-column' },
          canvas,
          el('div', { class: 'add-row' }, btn('Background', '', pickBackground), btn('Character', '', pickCharacter), btn('Object', '', pickObject), btn('Text', '', addText))),
        el('div', { class: 'side-column' },
          hint, toolbar, textPanel,
          el('h2', {}, 'Layers (top first)'), layers,
          el('label', { for: 'scene-duration' }, 'Duration (seconds, 1–60)'), duration))
    ];
  }

  root.addEventListener('beforeunload', function (event) {
    if (Object.keys(drafts).length) { event.preventDefault(); event.returnValue = ''; }
  });

  root.CCSceneStudio = { home: home, editor: editor, projectScenes: projectScenes, forget: function () { drafts = {}; } };
})(window);
