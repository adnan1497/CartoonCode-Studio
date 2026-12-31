/* Story to video screen: story box, own-voice recording, rendering and My Videos.
   Stories and videos live in the "animations" store and voice clips in "audio" (no database change). */
(function (root) {
  'use strict';

  var storage = root.CCStorage, projects = root.CCProjects, story = root.CCStory, video = root.CCVideo;
  var state = null;      // the story being edited, kept while the app stays open
  var job = null;        // running render
  var recording = null;  // running microphone recording
  var urls = [];

  var SAMPLE = 'চরিত্র: মিতু = মেয়ে, রনি = ছেলে\nদৃশ্য: পার্ক\nমিতু হেঁটে আসে।\nমিতু (খুশি): চলো বল খেলি!\nরনি লাফ দেয়।\nরনি: বাহ, খুব মজা হবে!\nদৃশ্য: বাড়ি\nমিতু: বিদায় রনি!';

  function el() { return root.CCUI.el.apply(null, arguments); }
  function btn(l, c, f, a) { return root.CCUI.button(l, c, f, a); }
  function toast(m) { root.CCUI.toast(m); }
  function newId(p) { return p + '_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 8); }
  function url(blob) { var u = URL.createObjectURL(blob); urls.push(u); return u; }
  function fail(err) { console.error(err); toast(err && err.name === 'ValidationError' ? err.message : root.CCUI.storageMessage(err)); }

  function fresh() { return { id: null, projectId: null, text: '', ratio: '9:16', style: '2d', seconds: 20, format: 'webm', effects: true, music: true }; }

  async function allStories() { return (await storage.getAll('animations')).filter(function (r) { return r.kind === 'story'; }).sort(function (a, b) { return b.updatedAt - a.updatedAt; }); }
  async function allVideos() { return (await storage.getAll('animations')).filter(function (r) { return r.kind === 'video'; }).sort(function (a, b) { return b.createdAt - a.createdAt; }); }

  /* Each story gets its own project, so it shows in My Projects and is deleted with it. */
  async function saveStory() {
    if (!state.text.trim()) { var e = new Error('আগে গল্প লিখুন। Write a story first.'); e.name = 'ValidationError'; throw e; }
    var project = state.projectId && await projects.get(state.projectId);
    if (!project) {
      var title = state.text.replace(/^(চরিত্র|characters?|দৃশ্য|scene)\s*:.*$/gim, '').trim().replace(/\s+/g, ' ').slice(0, 28) || 'Story';
      project = await projects.create(title + ' · ' + Date.now().toString(36).slice(-4), state.ratio);
      state.projectId = project.id;
    } else if (project.ratio !== state.ratio) {
      await storage.put('projects', Object.assign({}, project, { ratio: state.ratio, updatedAt: Date.now() }));
    }
    state.id = state.id || newId('story');
    await storage.put('animations', Object.assign({ kind: 'story', updatedAt: Date.now() }, state));
  }

  async function clips() {
    var all = state.id ? (await storage.getAll('audio')).filter(function (c) { return c.storyId === state.id; }) : [];
    var map = {};
    all.forEach(function (c) { map[c.key] = c; });
    return map;
  }

  async function addClip(key, blob) {
    var audio = new (root.AudioContext || root.webkitAudioContext)();
    var seconds;
    try { seconds = (await audio.decodeAudioData(await blob.arrayBuffer())).duration; }
    catch (e) { toast('এই অডিও পড়া গেল না। This audio could not be read.'); return false; }
    finally { audio.close(); }
    if (seconds > 30) { toast('৩০ সেকেন্ডের কম রাখুন। Keep it under 30 seconds.'); return false; }
    var old = (await clips())[key];
    await storage.put('audio', { id: old ? old.id : newId('clip'), projectId: state.projectId, storyId: state.id, key: key, blob: blob, seconds: seconds, createdAt: Date.now() });
    return true;
  }

  function stopRecording() { if (recording && recording.recorder.state !== 'inactive') recording.recorder.stop(); }

  async function toggleRecord(key, button, done) {
    if (recording) { var same = recording.key === key; stopRecording(); if (same) return; }
    if (!navigator.mediaDevices || !root.MediaRecorder) { toast('এই ব্রাউজারে রেকর্ড করা যায় না।'); return; }
    var stream;
    try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }); }
    catch (e) { toast('মাইক্রোফোনের অনুমতি দিন। Allow microphone access.'); return; }
    var recorder = new MediaRecorder(stream), chunks = [];
    var me = recording = { key: key, recorder: recorder };
    recorder.ondataavailable = function (e) { chunks.push(e.data); };
    recorder.onstop = async function () {
      stream.getTracks().forEach(function (t) { t.stop(); });
      clearTimeout(me.limit);
      if (recording === me) recording = null;
      button.textContent = '🎤 রেকর্ড';
      try { if (chunks.length && await addClip(key, new Blob(chunks, { type: recorder.mimeType }))) done(); } catch (err) { fail(err); }
    };
    me.limit = setTimeout(function () { if (recorder.state !== 'inactive') recorder.stop(); }, 30000);
    recorder.start();
    button.textContent = '■ থামান';
  }

  /* ---------- the generator card ---------- */

  async function panel() {
    var UI = root.CCUI;
    if (!state) state = (await allStories())[0] || fresh();
    var box = el('textarea', { id: 'story-text', rows: '8', maxlength: '2000', placeholder: 'গল্প লিখুন বা Write your story…' });
    box.value = state.text;
    box.addEventListener('input', function () { state.text = box.value; });

    function select(key, label, entries) {
      var s = el('select', { id: 'gen-' + key });
      entries.forEach(function (o) { s.append(el('option', { value: String(o[0]) }, o[1])); });
      s.value = String(state[key]);
      s.addEventListener('change', function () { state[key] = key === 'seconds' ? Number(s.value) : s.value; });
      return el('div', {}, el('label', { for: s.id }, label), s);
    }
    function check(key, label) {
      var c = el('input', { type: 'checkbox', id: 'gen-' + key });
      c.checked = state[key];
      c.addEventListener('change', function () { state[key] = c.checked; });
      return el('label', { class: 'check' }, c, label);
    }
    var available = video.formats();
    var formatList = Object.keys(available).map(function (f) { return [f, f.toUpperCase()]; });
    if (!available[state.format] && formatList.length) state.format = formatList[0][0];

    var lines = el('div', { class: 'lines' });
    var status = el('p', { class: 'muted', role: 'status' });
    var progress = el('progress', { max: '1', value: '0', hidden: '' });
    var canvas = el('canvas', { class: 'render-canvas', hidden: '' });
    var cancel = btn('বাতিল / Cancel', '', function () { if (job) job.abort(); });
    cancel.hidden = true;

    async function showLines() {
      try {
        await saveStory();
        var plan = story.plan(state.text, state.seconds), have = await clips();
        var cast = plan.cast.map(function (c) { return c.name + ' (' + root.CCArt.OPTIONS.type[c.type] + ')'; }).join(', ');
        lines.replaceChildren(el('p', { class: 'muted' }, plan.scenes.length + ' scene · ' + cast), el('p', {}, 'যে লাইনে চান, নিজের কণ্ঠ দিন:'));
        plan.beats.forEach(function (b) {
          var row = el('div', { class: 'line card pad' }, el('p', {}, (b.speaker ? b.speaker : 'বর্ণনা / Narrator') + ': ' + b.text));
          var rec = btn('🎤 রেকর্ড', '', function () { toggleRecord(b.key, rec, showLines); }, 'Record: ' + b.text);
          var file = el('input', { type: 'file', accept: 'audio/*', hidden: '' });
          file.addEventListener('change', async function () { try { if (file.files[0] && await addClip(b.key, file.files[0])) showLines(); } catch (err) { fail(err); } });
          var tools = el('div', { class: 'actions start' }, rec, btn('ফাইল', '', function () { file.click(); }), file);
          var clip = have[b.key];
          if (clip) {
            row.append(el('audio', { controls: '', src: url(clip.blob) }));
            tools.append(btn('মুছুন', 'danger-text', async function () { try { await storage.remove('audio', clip.id); showLines(); } catch (err) { fail(err); } }));
          }
          row.append(tools);
          lines.append(row);
        });
      } catch (err) { fail(err); }
    }

    async function generate() {
      if (job) return;
      stopRecording();
      var controller = job = new AbortController();
      go.disabled = true; cancel.hidden = false; progress.hidden = false; progress.value = 0;
      var lock = null;
      try {
        if (!video.formats()[state.format]) throw new Error('UNSUPPORTED');
        status.textContent = 'গল্প বিশ্লেষণ হচ্ছে…';
        await saveStory();
        var have = await clips(), seconds = {}, buffers = {};
        var audio = new (root.AudioContext || root.webkitAudioContext)();
        try {
          for (var key in have) { buffers[key] = await audio.decodeAudioData(await have[key].blob.arrayBuffer()); seconds[key] = have[key].seconds; }
        } finally { audio.close(); }
        var plan = story.plan(state.text, state.seconds, seconds);
        if (!plan.beats.length) { var empty = new Error('গল্পে কোনো বাক্য পাওয়া যায়নি।'); empty.name = 'ValidationError'; throw empty; }
        if (plan.duration > 90) { var long = new Error('ভিডিও ৯০ সেকেন্ডের বেশি হচ্ছে। গল্প ছোট করুন।'); long.name = 'ValidationError'; throw long; }
        status.textContent = 'চরিত্র ও দৃশ্য তৈরি হচ্ছে…';
        var kit = await video.prepare(plan, state);
        if (controller.signal.aborted) throw new Error('CANCELLED');
        canvas.width = kit.W; canvas.height = kit.H; canvas.hidden = false;
        canvas.scrollIntoView({ block: 'center' });
        status.textContent = 'ভিডিও রেকর্ড হচ্ছে (' + Math.round(plan.duration) + ' সেকেন্ড)। স্ক্রিন চালু রাখুন, অন্য অ্যাপে যাবেন না।';
        if (navigator.wakeLock) lock = await navigator.wakeLock.request('screen').catch(function () { return null; });
        var blob = await video.record(canvas, plan, kit, buffers, state, controller.signal, function (p) { progress.value = p; });
        var record = { id: newId('video'), kind: 'video', projectId: state.projectId, title: plan.beats[0].text.slice(0, 40), ratio: state.ratio, seconds: Math.round(plan.duration), blob: blob, format: state.format, createdAt: Date.now() };
        try { await storage.put('animations', record); toast('ভিডিও তৈরি হয়েছে'); }
        catch (err) { download(record); toast('জায়গা কম: ভিডিওটি সরাসরি ডাউনলোড করা হলো।'); }
        status.textContent = 'তৈরি! নিচে My Videos থেকে ডাউনলোড করুন।';
        await showVideos();
        videos.scrollIntoView({ block: 'nearest' });
      } catch (err) {
        status.textContent = err.message === 'CANCELLED' ? 'বাতিল করা হয়েছে।'
          : err.message === 'HIDDEN' ? 'অ্যাপ থেকে বের হওয়ায় থেমে গেছে। আবার চাপুন।'
          : err.message === 'UNSUPPORTED' ? 'এই ব্রাউজারে ভিডিও রেকর্ড করা যায় না। Android Chrome আপডেট করুন।'
          : err.name === 'ValidationError' ? err.message : 'ভিডিও তৈরি করা গেল না: ' + root.CCUI.storageMessage(err);
      } finally {
        if (lock) lock.release().catch(function () {});
        if (job === controller) job = null;
        go.disabled = false; cancel.hidden = true; progress.hidden = true; canvas.hidden = true;
      }
    }

    function download(v) {
      var a = el('a', { href: url(v.blob), download: 'cartoon-' + new Date(v.createdAt).toISOString().slice(0, 19).replace(/[:T]/g, '-') + '.' + v.format });
      document.body.append(a); a.click(); a.remove();
    }

    var videos = el('div', { id: 'my-videos' });
    async function showVideos() {
      var all = await allVideos();
      var list = el('ul', { class: 'grid' });
      all.forEach(function (v) {
        list.append(el('li', { class: 'card pad' },
          el('video', { controls: '', playsinline: '', preload: 'metadata', src: url(v.blob) }),
          el('strong', {}, v.title), el('small', {}, v.ratio + ' · ' + v.seconds + ' s · ' + v.format.toUpperCase() + ' · ' + (v.blob.size / 1048576).toFixed(1) + ' MB'),
          el('div', { class: 'actions start' },
            btn('ডাউনলোড', 'primary', function () { download(v); }),
            btn('মুছুন', 'danger-text', async function () {
              if (!root.confirm('ভিডিওটি মুছে ফেলবেন?')) return;
              try { await storage.remove('animations', v.id); showVideos(); } catch (err) { fail(err); }
            }))));
      });
      videos.replaceChildren(all.length ? list : el('p', { class: 'muted' }, 'এখনো কোনো ভিডিও নেই।'));
    }

    var go = btn('🎬 Generate Video', 'primary big', generate);
    var node = el('section', { class: 'generator' },
      el('h1', {}, 'গল্প থেকে কার্টুন ভিডিও'),
      el('label', { for: 'story-text' }, 'গল্প / Story'), box,
      el('div', { class: 'actions start' },
        btn('উদাহরণ', '', function () { box.value = state.text = SAMPLE; }),
        btn('নতুন গল্প', '', function () { state = fresh(); UI.render(); })),
      el('details', {}, el('summary', {}, 'কীভাবে লিখবেন?'),
        el('p', {}, 'প্রতি লাইনে একটি বাক্য। সংলাপ: “নাম: কথা” বা “নাম (খুশি): কথা”। জায়গা বদলাতে: “দৃশ্য: স্কুল” বা “Scene: beach”। চরিত্রের ধরন: “চরিত্র: মিতু = মেয়ে, টমি = কুকুর”। Character Studio-তে একই নামে সেভ করা চরিত্র থাকলে সেটাই ব্যবহার হবে।')),
      el('div', { class: 'options' },
        select('style', 'Video style', [['2d', '2D Cartoon'], ['3d', '3D-style (ছায়া ও গভীরতা)']]),
        select('ratio', 'Aspect ratio', [['9:16', '9:16 Vertical'], ['16:9', '16:9 Landscape']]),
        select('seconds', 'Duration', [[15, '15 সেকেন্ড'], [20, '20 সেকেন্ড'], [30, '30 সেকেন্ড']]),
        select('format', 'File type', formatList.length ? formatList : [['webm', 'Not supported']])),
      check('effects', 'Sound effects'), check('music', 'Background music'),
      el('div', { class: 'actions start' }, btn('🎤 কণ্ঠ দিন (ঐচ্ছিক)', '', showLines), go, cancel),
      lines, status, progress, canvas,
      el('h2', {}, 'My Videos'), videos);
    await showVideos();
    return node;
  }

  function leave() {
    if (job) job.abort();
    stopRecording();
    urls.splice(0).forEach(function (u) { URL.revokeObjectURL(u); });
  }

  function open(projectId) {
    return allStories().then(function (all) {
      var found = all.find(function (s) { return s.projectId === projectId; });
      if (found) { state = found; location.hash = '#/'; }
    });
  }

  async function hasStory(projectId) { return (await allStories()).some(function (s) { return s.projectId === projectId; }); }
  function reset() { state = null; }

  root.CCGenerator = { panel: panel, leave: leave, open: open, hasStory: hasStory, reset: reset };
})(window);
