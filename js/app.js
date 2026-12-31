/* UI: routing, rendering and event handling. */
(function () {
  'use strict';

  var projects = window.CCProjects;
  var storage = window.CCStorage;
  var view = document.getElementById('view');
  var projectDialog = document.getElementById('project-dialog');
  var projectForm = document.getElementById('project-form');
  var deleteDialog = document.getElementById('delete-dialog');
  var renderToken = 0;
  var editingId = null; // null means "create", otherwise the project being renamed
  var deletingId = null;

  var STUDIOS = {
    characters: { title: 'Character Studio', icon: '☺', text: 'Design and save cartoon characters.' },
    scenes: { title: 'Scene Studio', icon: '▦', text: 'Build backgrounds and arrange scenes.' },
    animation: { title: 'Animation Studio', icon: '▶', text: 'Animate scenes on a timeline.' }
  };

  /* ---------- helpers ---------- */

  // Text is always set as text, so project names can never run as HTML.
  function el(tag, attrs) {
    var node = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (key) {
      if (key === 'onclick') node.addEventListener('click', attrs[key]);
      else node.setAttribute(key, attrs[key]);
    });
    Array.prototype.slice.call(arguments, 2).forEach(function (child) {
      if (child !== null && child !== undefined) node.append(child);
    });
    return node;
  }

  function button(label, cls, onClick, ariaLabel) {
    var attrs = { type: 'button', class: 'btn ' + cls, onclick: onClick };
    if (ariaLabel) attrs['aria-label'] = ariaLabel;
    return el('button', attrs, label);
  }

  function formatDate(time) {
    return new Date(time).toLocaleString(undefined, { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' });
  }

  function toast(message) {
    var box = document.getElementById('toast');
    box.textContent = message;
    box.classList.add('show');
    clearTimeout(box.timer);
    box.timer = setTimeout(function () { box.classList.remove('show'); }, 3000);
  }

  function storageMessage(err) {
    if (err && err.name === 'ValidationError') return err.message;
    console.error(err);
    if (err && err.name === 'QuotaExceededError') return 'Device storage is full. Free some space and try again.';
    return 'Could not use device storage. Check that you are not in a private window and that site data is allowed.';
  }

  async function defaultRatio() {
    try {
      var row = await storage.get('settings', 'defaultRatio');
      return row && projects.RATIOS[row.value] ? row.value : '9:16';
    } catch (err) { return '9:16'; }
  }

  /* ---------- dialogs ---------- */

  async function openProjectDialog(project) {
    var ratio = project ? project.ratio : await defaultRatio();
    if (projectDialog.open) return;
    editingId = project ? project.id : null;
    projectForm.reset();
    document.getElementById('project-dialog-title').textContent = project ? 'Rename Project' : 'New Project';
    document.getElementById('project-submit').textContent = project ? 'Save Name' : 'Create Project';
    document.getElementById('ratio-field').hidden = !!project;
    document.getElementById('project-error').textContent = '';
    projectForm.elements.ratio.value = ratio;
    projectForm.elements.name.value = project ? project.name : '';
    projectDialog.showModal();
    projectForm.elements.name.focus();
  }

  projectForm.addEventListener('submit', async function (event) {
    event.preventDefault();
    var submit = document.getElementById('project-submit');
    if (submit.disabled) return;
    submit.disabled = true;
    try {
      var name = projectForm.elements.name.value;
      if (editingId) {
        await projects.rename(editingId, name);
        projectDialog.close();
        toast('Project renamed');
        render();
      } else {
        var created = await projects.create(name, projectForm.elements.ratio.value);
        projectDialog.close();
        toast('Project created');
        location.hash = '#/project/' + created.id;
      }
    } catch (err) {
      document.getElementById('project-error').textContent = storageMessage(err);
    } finally {
      submit.disabled = false;
    }
  });

  function askDelete(project) {
    deletingId = project.id;
    document.getElementById('delete-text').textContent = '“' + project.name + '” will be permanently removed from this device.';
    document.getElementById('delete-error').textContent = '';
    deleteDialog.showModal();
  }

  document.getElementById('delete-confirm').addEventListener('click', async function () {
    var confirmButton = this;
    confirmButton.disabled = true;
    try {
      await projects.remove(deletingId);
      deleteDialog.close();
      toast('Project deleted');
      if (location.hash.indexOf('#/project/') === 0) location.hash = '#/projects';
      else render();
    } catch (err) {
      document.getElementById('delete-error').textContent = storageMessage(err);
    } finally {
      confirmButton.disabled = false;
    }
  });

  document.querySelectorAll('[data-close]').forEach(function (btn) {
    btn.addEventListener('click', function () { btn.closest('dialog').close(); });
  });

  /* ---------- view pieces ---------- */

  function emptyState() {
    return el('div', { class: 'empty' },
      el('p', {}, 'No projects yet.'),
      el('p', { class: 'muted' }, 'Create your first cartoon project. It is saved on this device.'),
      button('+ New Project', 'primary', function () { openProjectDialog(); }));
  }

  function projectCard(project, compact) {
    var link = el('a', { class: 'card-main', href: '#/project/' + project.id },
      el('i', { class: 'shape ' + (project.ratio === '9:16' ? 'tall' : 'wide') }),
      el('span', {},
        el('strong', {}, project.name),
        el('small', {}, project.ratio + ' ' + projects.RATIOS[project.ratio]),
        el('small', {}, 'Modified ' + formatDate(project.updatedAt))));
    var card = el('li', { class: 'card' }, link);
    if (!compact) {
      card.append(el('div', { class: 'card-actions' },
        el('a', { class: 'btn primary', href: '#/project/' + project.id }, 'Open'),
        button('Rename', '', function () { openProjectDialog(project); }, 'Rename ' + project.name),
        button('Delete', 'danger-text', function () { askDelete(project); }, 'Delete ' + project.name)));
    }
    return card;
  }

  function studioCards() {
    return el.apply(null, ['ul', { class: 'grid' }].concat(Object.keys(STUDIOS).map(function (key) {
      var s = STUDIOS[key];
      return el('li', {}, el('a', { class: 'card studio', href: '#/studio/' + key },
        el('span', { class: 'icon', 'aria-hidden': 'true' }, s.icon),
        el('strong', {}, s.title),
        el('small', {}, 'Coming in a later phase')));
    })));
  }

  function projectList(items, compact) {
    var list = el('ul', { class: 'grid' });
    items.forEach(function (p) { list.append(projectCard(p, compact)); });
    return list;
  }

  /* ---------- views (each returns an array of nodes) ---------- */

  async function homeView() {
    var all = await projects.list();
    var recent = all.slice().sort(function (a, b) { return b.lastOpenedAt - a.lastOpenedAt; }).slice(0, 3);
    return [
      el('section', { class: 'hero' },
        el('h1', {}, 'কার্টুন স্টুডিও'),
        el('p', { class: 'muted' }, 'Your free 2D cartoon studio, right in the browser.'),
        button('+ New Project', 'primary big', function () { openProjectDialog(); })),
      el('h2', {}, 'Recent Projects'),
      recent.length ? projectList(recent, true) : emptyState(),
      el('h2', {}, 'My Projects'),
      el('a', { class: 'card row', href: '#/projects' },
        el('strong', {}, 'View all projects'),
        el('span', { class: 'muted' }, all.length + ' saved ›')),
      el('h2', {}, 'Studios'),
      studioCards()
    ];
  }

  async function projectsView() {
    var all = await projects.list();
    return [
      el('div', { class: 'heading' }, el('h1', {}, 'My Projects'),
        button('+ New Project', 'primary', function () { openProjectDialog(); })),
      all.length ? projectList(all, false) : emptyState()
    ];
  }

  async function projectView(id) {
    var p = await projects.open(id);
    if (!p) return [el('h1', {}, 'Project not found'), el('a', { class: 'btn', href: '#/projects' }, 'Back to My Projects')];
    return [
      el('a', { class: 'back', href: '#/projects' }, '‹ My Projects'),
      el('h1', { class: 'project-title' }, p.name),
      el('p', { class: 'muted' }, p.ratio + ' ' + projects.RATIOS[p.ratio] + ' · Modified ' + formatDate(p.updatedAt)),
      el('div', { class: 'stage ' + (p.ratio === '9:16' ? 'tall' : 'wide') },
        el('span', {}, 'Empty ' + p.ratio + ' canvas')),
      el('p', { class: 'notice' }, 'Your project is saved. Editing tools arrive in later phases.'),
      el('div', { class: 'actions start' },
        button('Rename', '', function () { openProjectDialog(p); }),
        button('Delete', 'danger-text', function () { askDelete(p); }))
    ];
  }

  async function studiosView() {
    return [el('h1', {}, 'Studios'), studioCards()];
  }

  async function studioView(key) {
    var s = STUDIOS[key];
    if (!s) return studiosView();
    return [
      el('a', { class: 'back', href: '#/studios' }, '‹ Studios'),
      el('h1', {}, s.title),
      el('div', { class: 'empty' },
        el('p', {}, s.text),
        el('p', { class: 'muted' }, 'Not built yet. It is planned for a later phase.'),
        el('a', { class: 'btn primary', href: '#/' }, 'Back to Home'))
    ];
  }

  async function settingsView() {
    var current = await defaultRatio();
    var select = el('select', { id: 'default-ratio' });
    Object.keys(projects.RATIOS).forEach(function (r) {
      select.append(el('option', { value: r }, r + ' ' + projects.RATIOS[r]));
    });
    select.value = current;
    select.addEventListener('change', async function () {
      try {
        await storage.put('settings', { key: 'defaultRatio', value: select.value });
        toast('Setting saved');
      } catch (err) { toast(storageMessage(err)); }
    });

    var usage = el('p', { class: 'muted' }, 'Storage usage is not available in this browser.');
    var protect = el('div', {});
    var manager = navigator.storage;
    if (manager && manager.estimate) {
      manager.estimate().then(function (e) {
        usage.textContent = 'This site is using about ' + ((e.usage || 0) / 1048576).toFixed(2) + ' MB.';
      }).catch(function () {});
    }
    if (manager && manager.persisted && manager.persist) {
      var protectedMsg = 'Storage is protected from automatic clean-up.';
      manager.persisted().then(function (yes) {
        if (yes) { protect.append(el('p', {}, protectedMsg)); return; }
        protect.append(button('Protect my projects', '', async function () {
          var granted = await manager.persist().catch(function () { return false; });
          if (granted) protect.replaceChildren(el('p', {}, protectedMsg));
          else toast('The browser did not allow it. Installing the app may help.');
        }));
      }).catch(function () {});
    }

    return [
      el('h1', {}, 'Settings'),
      el('section', { class: 'card pad' },
        el('label', { for: 'default-ratio' }, 'Default aspect ratio for new projects'), select),
      el('section', { class: 'card pad' },
        el('h3', {}, 'Storage'),
        el('p', {}, 'Projects stay on this device, in this browser. Clearing site data deletes them.'),
        usage, protect),
      el('section', { class: 'card pad' },
        el('h3', {}, 'About'), el('p', { class: 'muted' }, 'কার্টুন স্টুডিও · Phase 1'))
    ];
  }

  /* ---------- router ---------- */

  async function render() {
    var token = ++renderToken;
    var parts = location.hash.replace(/^#\/?/, '').split('/');
    var page = parts[0] || 'home';
    var views = { home: homeView, projects: projectsView, studios: studiosView, settings: settingsView };
    var tab = { project: 'projects', studio: 'studios' }[page] || (views[page] ? page : 'home');

    document.querySelectorAll('[data-nav]').forEach(function (a) {
      if (a.dataset.nav === tab) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    });

    var nodes;
    try {
      if (page === 'project') nodes = await projectView(parts[1]);
      else if (page === 'studio') nodes = await studioView(parts[1]);
      else nodes = await (views[page] || homeView)();
    } catch (err) {
      nodes = [el('h1', {}, 'Storage problem'), el('p', { class: 'notice' }, storageMessage(err)),
        button('Try again', 'primary', render)];
    }
    if (token === renderToken) view.replaceChildren.apply(view, nodes);
  }

  window.addEventListener('hashchange', function () {
    document.querySelectorAll('dialog[open]').forEach(function (d) { d.close(); });
    window.scrollTo(0, 0);
    render();
  });

  render();

  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('service-worker.js').catch(function (err) {
      console.warn('Offline mode unavailable:', err);
    });
  }
})();
