/* Character Studio screens: library and editor. Uses the helpers app.js exposes as CCUI. */
(function (root) {
  'use strict';

  var art = root.CCArt, characters = root.CCCharacters;
  var drafts = {}; // unsaved edits, kept while the app stays open

  var COLORS = {
    skin: ['#FCE0C4', '#F2C49B', '#D99A6C', '#A86B45', '#6E4230', '#F5A64A', '#C98F5A', '#B8BCC8', '#FFFFFF', '#4B4453'],
    hair: ['#1B1B1F', '#35251D', '#7A4A2A', '#D9A441', '#C2410C', '#9CA3AF', '#EC4899', '#3B82F6'],
    eye: ['#252525', '#3B2A20', '#2563EB', '#2F855A', '#92400E', '#7C3AED'],
    cloth: ['#1677FF', '#EF4444', '#10B981', '#F59E0B', '#EC4899', '#6D28D9', '#26364A', '#FFFFFF']
  };

  // Each panel lists its controls: [kind, label, path inside the character, option list or palette]
  var PANELS = {
    Type: [['choice', 'Character type', 'type', 'type']],
    Face: [
      ['choice', 'Face shape', 'appearance.faceShape', 'faceShape'],
      ['color', 'Skin / fur color', 'appearance.skinColor', 'skin'],
      ['choice', 'Eye style', 'appearance.eyeStyle', 'eyeStyle'],
      ['color', 'Eye color', 'appearance.eyeColor', 'eye'],
      ['choice', 'Eyebrows', 'appearance.eyebrows', 'eyebrows'],
      ['choice', 'Nose', 'appearance.nose', 'nose'],
      ['choice', 'Mouth', 'appearance.mouth', 'mouth']
    ],
    Hair: [['choice', 'Hair style', 'appearance.hairStyle', 'hairStyle'], ['color', 'Hair color', 'appearance.hairColor', 'hair']],
    Body: [
      ['choice', 'Body shape', 'appearance.bodyShape', 'bodyShape'],
      ['choice', 'Shirt', 'appearance.clothing.shirtStyle', 'shirtStyle'],
      ['color', 'Shirt color', 'appearance.clothing.shirt', 'cloth'],
      ['choice', 'Pants or skirt', 'appearance.clothing.bottomStyle', 'bottomStyle'],
      ['color', 'Pants / skirt color', 'appearance.clothing.pants', 'cloth'],
      ['choice', 'Shoes', 'appearance.clothing.shoeStyle', 'shoeStyle'],
      ['color', 'Shoe color', 'appearance.clothing.shoes', 'cloth']
    ],
    Extras: [
      ['choice', 'Glasses', 'appearance.accessories.glasses', 'glasses'],
      ['choice', 'Hat', 'appearance.accessories.hat', 'hat'],
      ['color', 'Hat color', 'appearance.accessories.hatColor', 'cloth'],
      ['choice', 'Backpack', 'appearance.accessories.backpack', 'backpack'],
      ['color', 'Backpack color', 'appearance.accessories.backpackColor', 'cloth'],
      ['choice', 'Other accessory', 'appearance.accessories.extra', 'extra'],
      ['color', 'Accessory color', 'appearance.accessories.extraColor', 'cloth']
    ],
    Actions: [['choice', 'Expression', 'expression', 'expression'], ['choice', 'Action preview', 'defaultAction', 'action']]
  };

  function read(obj, path) { return path.split('.').reduce(function (o, k) { return o[k]; }, obj); }
  function write(obj, path, value) {
    var keys = path.split('.'), last = keys.pop();
    keys.reduce(function (o, k) { return o[k]; }, obj)[last] = value;
  }
  function copy(o) { return JSON.parse(JSON.stringify(o)); }
  function same(a, b) {
    var x = characters.normalize(a), y = characters.normalize(b);
    x.createdAt = y.createdAt = x.updatedAt = y.updatedAt = 0;
    return JSON.stringify(x) === JSON.stringify(y);
  }

  function drawing(character, label) {
    var box = document.createElement('div');
    box.className = 'art';
    box.innerHTML = art.svg(character); // safe: every value is validated by normalize()
    var svgEl = box.firstChild;
    svgEl.dataset.halfWidth = art.WIDTH[character.appearance.bodyShape];
    svgEl.setAttribute('role', 'img');
    svgEl.setAttribute('aria-label', label);
    return box;
  }

  function download(character) {
    var ui = root.CCUI;
    var url = URL.createObjectURL(new Blob([characters.toJSON(character)], { type: 'application/json' }));
    var safe = character.name.replace(/[^\p{L}\p{M}\p{N} _-]/gu, '').trim() || 'character';
    var link = ui.el('a', { href: url, download: safe + '.json' });
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 2000);
    ui.toast('Saved ' + safe + '.json to your downloads');
  }

  function confirmDelete(character) {
    var ui = root.CCUI, el = ui.el;
    var error = el('p', { class: 'error', role: 'alert' });
    var dialog = el('dialog', { class: 'temp-dialog' },
      el('h2', {}, 'Delete character?'),
      el('p', {}, '“' + character.name + '” will be permanently removed from this device.'),
      error);
    var remove = ui.button('Delete', 'danger', async function () {
      remove.disabled = true;
      try {
        await characters.remove(character.id);
        delete drafts[character.id];
        dialog.close();
        ui.toast('Character deleted');
        ui.render();
      } catch (err) { error.textContent = ui.storageMessage(err); remove.disabled = false; }
    });
    dialog.append(el('div', { class: 'actions' }, ui.button('Cancel', '', function () { dialog.close(); }), remove));
    dialog.addEventListener('close', function () { dialog.remove(); });
    document.body.append(dialog);
    dialog.showModal();
  }

  /* ---------- library ---------- */

  async function library() {
    var ui = root.CCUI, el = ui.el, button = ui.button;
    var all = await characters.list();

    var file = el('input', { type: 'file', accept: '.json,application/json', hidden: '', id: 'import-file' });
    file.addEventListener('change', async function () {
      var chosen = file.files[0];
      if (!chosen) return;
      try {
        if (chosen.size > characters.MAX_FILE) throw Object.assign(new Error('This file is too large to be a character.'), { name: 'ValidationError' });
        var added = await characters.importJSON(await chosen.text());
        ui.toast('Imported ' + added.name);
        ui.render();
      } catch (err) { ui.toast(ui.storageMessage(err)); }
      file.value = '';
    });

    var list = el('ul', { class: 'grid characters' });
    all.forEach(function (c) {
      var run = function (work, message) {
        return async function () {
          try { await work(); ui.toast(message); ui.render(); } catch (err) { ui.toast(ui.storageMessage(err)); }
        };
      };
      list.append(el('li', { class: 'card' },
        el('a', { class: 'card-main', href: '#/character/' + c.id },
          drawing(c, c.name),
          el('span', {}, el('strong', {}, c.name), el('small', {}, art.OPTIONS.type[c.type]))),
        el('div', { class: 'card-actions four' },
          el('a', { class: 'btn primary', href: '#/character/' + c.id }, 'Edit'),
          button('Copy', '', run(function () { return characters.duplicate(c.id); }, 'Character duplicated'), 'Duplicate ' + c.name),
          button('Export', '', function () { download(c); }, 'Export ' + c.name),
          button('Delete', 'danger-text', function () { confirmDelete(c); }, 'Delete ' + c.name))));
    });

    return [
      el('a', { class: 'back', href: '#/' }, '‹ Back to Dashboard'),
      el('div', { class: 'heading' }, el('h1', {}, 'Character Studio'),
        el('div', { class: 'actions' },
          button('Import JSON', '', function () { file.click(); }),
          el('a', { class: 'btn primary', href: '#/character/new' }, '+ New Character'))),
      file,
      all.length ? list : el('div', { class: 'empty' },
        el('p', {}, 'No characters yet.'),
        el('a', { class: 'btn primary', href: '#/character/new' }, 'Create your first character'))
    ];
  }

  /* ---------- editor ---------- */

  async function editor(id) {
    var ui = root.CCUI, el = ui.el, button = ui.button;
    var isNew = id === 'new';
    var saved = isNew ? characters.create('boy') : await characters.get(id);
    if (!saved) return [el('h1', {}, 'Character not found'), el('a', { class: 'btn', href: '#/studio/characters' }, 'Back to Character Library')];
    var key = isNew ? 'new' : id;
    var model = drafts[key] ? copy(drafts[key]) : copy(saved);
    var activeTab = 'Type';

    var stage = el('div', { class: 'preview' });
    var panel = el('div', { class: 'panel', role: 'tabpanel' });
    var tabs = el('div', { class: 'tabs', role: 'tablist' });
    var error = el('p', { class: 'error', role: 'alert' });
    var status = el('span', { class: 'muted status' });
    var name = el('input', { type: 'text', id: 'character-name', maxlength: '40', autocomplete: 'off', placeholder: 'My Cartoon Boy' });
    name.value = model.name;

    function touched() {
      if (same(model, saved)) delete drafts[key]; else drafts[key] = copy(model);
      status.textContent = drafts[key] ? 'Unsaved changes' : (model.id ? 'Saved' : 'Not saved yet');
    }

    function preview() {
      var box = drawing(model, 'Character preview');
      stage.replaceChildren(box);
      art.applyPose(box.firstChild, art.pose(model.defaultAction, performance.now() / 1000));
    }

    function change(path, value) {
      var note = '';
      if (path === 'type') {
        // Swap the looks that belong to a type; keep the clothes and accessories.
        model.type = value;
        Object.assign(model.appearance, art.typeLook[value]);
      } else {
        write(model, path, value);
        // Some expressions cover eyes or mouth, so show the neutral face to make the change visible.
        var e = model.expression;
        var hidden = (/eyeStyle|eyeColor/.test(path) && e === 'laughing') || (/\.mouth$/.test(path) && e !== 'neutral' && e !== 'happy');
        if (hidden) { model.expression = 'neutral'; note = 'Switched to Neutral so you can see the change'; }
      }
      touched(); preview(); refreshPanel();
      if (note) ui.toast(note);
    }

    function refreshPanel() {
      panel.querySelectorAll('[data-path]').forEach(function (node) {
        var current = read(model, node.dataset.path);
        if (node.type === 'color') node.value = current.toLowerCase();
        else node.setAttribute('aria-pressed', String(node.dataset.value.toLowerCase() === current.toLowerCase()));
      });
    }

    function control(kind, label, path, source) {
      var row = el('div', { class: kind === 'color' ? 'swatches' : 'chips' });
      if (kind === 'choice') {
        Object.keys(art.OPTIONS[source]).forEach(function (value) {
          row.append(el('button', { type: 'button', class: 'chip', 'data-path': path, 'data-value': value, onclick: function () { change(path, value); } }, art.OPTIONS[source][value]));
        });
      } else {
        COLORS[source].forEach(function (value) {
          var swatch = el('button', { type: 'button', class: 'swatch', 'data-path': path, 'data-value': value, 'aria-label': label + ' ' + value, onclick: function () { change(path, value); } });
          swatch.style.background = value;
          row.append(swatch);
        });
        var custom = el('input', { type: 'color', 'data-path': path, 'aria-label': 'Custom ' + label });
        custom.addEventListener('input', function () { change(path, custom.value); });
        row.append(custom);
      }
      return el('div', { class: 'control' }, el('h3', {}, label), row);
    }

    function showTab(tab) {
      activeTab = tab;
      tabs.querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-selected', String(b.textContent === tab)); });
      panel.replaceChildren.apply(panel, PANELS[tab].map(function (c) { return control.apply(null, c); }));
      refreshPanel();
    }

    Object.keys(PANELS).forEach(function (tab) {
      tabs.append(el('button', { type: 'button', role: 'tab', onclick: function () { showTab(tab); } }, tab));
    });

    name.addEventListener('input', function () { model.name = name.value; error.textContent = ''; touched(); });

    var save = button('Save Character', 'primary', async function () {
      save.disabled = true;
      error.textContent = '';
      try {
        var record = await characters.save(model);
        delete drafts[key];
        model = record; saved = copy(record); key = record.id; name.value = record.name;
        touched();
        // Update the address without redrawing, so the open tab stays where it is.
        history.replaceState(null, '', '#/character/' + record.id);
        ui.toast('Character saved');
      } catch (err) {
        error.textContent = ui.storageMessage(err);
        ui.toast(error.textContent);
      } finally { save.disabled = false; }
    });

    var reset = button('Reset', '', function () {
      model = copy(saved); name.value = model.name; error.textContent = '';
      delete drafts[key];
      touched(); preview(); refreshPanel();
      ui.toast(model.id ? 'Restored the saved version' : 'Restored the starting character');
    });

    touched(); preview(); showTab(activeTab);

    // Drive the preview. The loop ends by itself once this screen is replaced.
    var shown = false;
    requestAnimationFrame(function frame(now) {
      if (stage.isConnected) {
        shown = true;
        var svgEl = stage.querySelector('svg');
        if (svgEl) art.applyPose(svgEl, art.pose(model.defaultAction, now / 1000));
      } else if (shown) return;
      requestAnimationFrame(frame);
    });

    return [
      el('div', { class: 'editor-bar' },
        el('a', { class: 'back', href: '#/' }, '‹ Dashboard'),
        el('a', { class: 'back', href: '#/studio/characters' }, 'Library ›')),
      el('div', { class: 'editor' },
        el('div', { class: 'preview-column' }, stage),
        el('div', { class: 'edit-column' },
          el('label', { for: 'character-name' }, 'Character name'), name, error,
          el('div', { class: 'save-row' }, save, reset, status),
          tabs, panel))
    ];
  }

  root.addEventListener('beforeunload', function (event) {
    if (Object.keys(drafts).length) { event.preventDefault(); event.returnValue = ''; }
  });

  root.CCStudio = { library: library, editor: editor };
})(window);
