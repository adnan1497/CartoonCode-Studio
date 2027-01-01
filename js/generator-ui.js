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

  var STORIES = [
    ['park', 'পার্কে খেলা (বাংলা)', SAMPLE],
    ['school', 'স্কুলের প্রথম দিন (বাংলা)', 'চরিত্র: তানি = মেয়ে, সামি = ছেলে\nদৃশ্য: বাড়ি\nতানি (খুশি): আজ আমার স্কুলের প্রথম দিন!\nদৃশ্য: রাস্তা\nতানি হেঁটে যায়।\nদৃশ্য: স্কুল\nসামি: হ্যালো, আমার নাম সামি।\nতানি: আমি তানি। চলো বন্ধু হই!\nসামি খুশিতে লাফ দেয়।\nদৃশ্য: ক্লাসরুম\nতানি: স্কুল আমার খুব ভালো লেগেছে।'],
    ['friends', 'বিড়াল আর কুকুর (বাংলা)', 'চরিত্র: মিনি = বিড়াল, টমি = কুকুর\nদৃশ্য: বন\nমিনি (দুঃখ): আমি পথ হারিয়ে ফেলেছি।\nটমি দৌড়ে আসে।\nটমি: ভয় পেও না, আমি আছি।\nদৃশ্য: গ্রাম\nমিনি (অবাক): ওই তো আমার বাড়ি!\nমিনি খুশিতে লাফ দেয়।\nমিনি: ধন্যবাদ, বন্ধু!'],
    ['beach', 'A day at the beach (English)', 'Characters: Lily = girl, Max = boy\nScene: beach\nLily runs to the sea.\nLily (happy): Look how big the waves are!\nMax: Let us play with the ball.\nMax jumps.\nScene: restaurant\nLily eats her food.\nMax: What a wonderful day!\nScene: home\nLily: Goodbye, Max!'],
    ['share', 'Sharing is caring (English)', 'Characters: Ben = boy, Mia = girl\nScene: playground\nMia (sad): I forgot my lunch.\nBen walks to Mia.\nBen: Do not worry. We can share mine.\nMia (surprised): Really? Thank you!\nScene: park\nMia eats her food.\nMia laughs.\nMia: You are a true friend.']
  ];

  // Ready-made looks that can be given to any character in a story.
  var LOOKS = {
    boy1: ['ছেলে ১', 'boy', {}],
    boy2: ['ছেলে ২ (চশমা, হুডি)', 'boy', { hairStyle: 'spiky', clothing: { shirtStyle: 'hoodie', shirt: '#10B981', bottomStyle: 'pants' }, accessories: { glasses: 'round' } }],
    boy3: ['ছেলে ৩ (টুপি)', 'boy', { hairStyle: 'curly', skinColor: '#D99A6C', clothing: { shirtStyle: 'stripes', shirt: '#F59E0B' }, accessories: { hat: 'cap' } }],
    girl1: ['মেয়ে ১', 'girl', {}],
    girl2: ['মেয়ে ২ (লম্বা চুল)', 'girl', { hairStyle: 'long', clothing: { shirtStyle: 'collar', shirt: '#F59E0B', pants: '#1677FF' } }],
    girl3: ['মেয়ে ৩ (দুই খোঁপা)', 'girl', { hairStyle: 'buns', skinColor: '#D99A6C', clothing: { shirtStyle: 'stripes', shirt: '#8B5CF6', pants: '#EC4899' } }],
    cat: ['বিড়াল', 'cat', {}],
    dog: ['কুকুর', 'dog', {}]
  };
  var VOICES = { normal: ['আমার আসল কণ্ঠ', 1], girl: ['মেয়ের কণ্ঠ', 1.24], boy: ['ছেলের কণ্ঠ (ভারী)', 0.86], child: ['বাচ্চার কণ্ঠ', 1.42] };

  function lookCharacter(id, saved) {
    var own = saved.find(function (c) { return 'saved:' + c.id === id; });
    if (own) return own;
    var look = LOOKS[id];
    if (!look) return null;
    var c = root.CCCharacters.create(look[1]), extra = look[2];
    Object.keys(extra).forEach(function (k) {
      if (typeof extra[k] === 'object') Object.assign(c.appearance[k], extra[k]);
      else c.appearance[k] = extra[k];
    });
    return c;
  }

  /* Playing faster raises the voice, slower lowers it. */
  async function changeVoice(buffer, rate) {
    if (rate === 1) return buffer;
    var offline = new OfflineAudioContext(buffer.numberOfChannels, Math.max(1, Math.ceil(buffer.length / rate)), buffer.sampleRate);
    var source = offline.createBufferSource();
    source.buffer = buffer; source.playbackRate.value = rate; source.connect(offline.destination); source.start();
    return offline.startRendering();
  }

  /* Pictures are kept small enough for a phone: longest side 1920 pixels. */
  async function shrink(file) {
    var image = await createImageBitmap(file);
    var k = Math.min(1, 1920 / Math.max(image.width, image.height));
    var c = document.createElement('canvas');
    c.width = Math.round(image.width * k); c.height = Math.round(image.height * k);
    c.getContext('2d').drawImage(image, 0, 0, c.width, c.height);
    image.close();
    return new Promise(function (resolve, reject) { c.toBlob(function (b) { if (b) resolve(b); else reject(new Error('Picture could not be read')); }, 'image/jpeg', 0.9); });
  }

  function el() { return root.CCUI.el.apply(null, arguments); }
  function btn(l, c, f, a) { return root.CCUI.button(l, c, f, a); }
  function toast(m) { root.CCUI.toast(m); }
  function newId(p) { return p + '_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 8); }
  function url(blob) { var u = URL.createObjectURL(blob); urls.push(u); return u; }
  function fail(err) { console.error(err); toast(err && err.name === 'ValidationError' ? err.message : root.CCUI.storageMessage(err)); }

  function fresh() { return { id: null, projectId: null, text: '', cast: {}, ratio: '9:16', style: '2d', seconds: 20, format: 'webm', effects: true, music: true }; }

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

    async function pictures() {
      var all = state.id ? (await storage.getAll('animations')).filter(function (r) { return r.kind === 'picture' && r.storyId === state.id; }) : [];
      var map = {};
      all.forEach(function (p) { map[p.key] = p; });
      return map;
    }

    async function showLines() {
      try {
        await saveStory();
        var plan = story.plan(state.text, state.seconds), have = await clips(), shots = await pictures();
        var saved = await root.CCCharacters.list();
        state.cast = state.cast || {};
        lines.replaceChildren(el('p', { class: 'muted' }, plan.scenes.length + ' scene'), el('h3', {}, 'চরিত্র বদলান'));
        plan.cast.forEach(function (member, i) {
          var pick = el('select', { id: 'cast-' + i });
          pick.append(el('option', { value: '' }, 'নিজে থেকে (' + root.CCArt.OPTIONS.type[member.type] + ')'));
          Object.keys(LOOKS).forEach(function (k) { pick.append(el('option', { value: k }, LOOKS[k][0])); });
          saved.forEach(function (c) { pick.append(el('option', { value: 'saved:' + c.id }, 'আমার চরিত্র: ' + c.name)); });
          pick.value = state.cast[member.name] || '';
          pick.addEventListener('change', async function () {
            state.cast[member.name] = pick.value;
            try { await saveStory(); toast('বদলানো হলো। Generate Video চাপুন।'); } catch (err) { fail(err); }
          });
          lines.append(el('div', { class: 'cast' }, el('label', { for: 'cast-' + i }, member.name), pick));
        });
        lines.append(el('h3', {}, 'কণ্ঠ ও ছবি'), el('p', { class: 'muted' }, 'লাইনটি রেকর্ড করুন, তারপর মেয়ে বা ছেলের কণ্ঠ বেছে নিন। চাইলে 🖼️ ছবি দিন: সেই ছবি পরের ছবি না আসা পর্যন্ত থাকবে।'));
        plan.beats.forEach(function (b) {
          var row = el('div', { class: 'line card pad' }, el('p', {}, (b.speaker ? b.speaker : 'বর্ণনা / Narrator') + ': ' + b.text));
          var rec = btn('🎤 রেকর্ড', '', function () { toggleRecord(b.key, rec, showLines); }, 'Record: ' + b.text);
          var file = el('input', { type: 'file', accept: 'audio/*', hidden: '' });
          file.addEventListener('change', async function () { try { if (file.files[0] && await addClip(b.key, file.files[0])) showLines(); } catch (err) { fail(err); } });
          var tools = el('div', { class: 'actions start' }, rec, btn('ফাইল', '', function () { file.click(); }), file);
          var clip = have[b.key];
          if (clip) {
            var player = el('audio', { controls: '', src: url(clip.blob) });
            var voice = el('select', { 'aria-label': 'কণ্ঠের ধরন: ' + b.text });
            Object.keys(VOICES).forEach(function (k) { voice.append(el('option', { value: k }, VOICES[k][0])); });
            voice.value = clip.voice || 'normal';
            var tune = function () { player.preservesPitch = false; player.defaultPlaybackRate = player.playbackRate = VOICES[voice.value][1]; };
            player.addEventListener('loadedmetadata', tune); tune();
            voice.addEventListener('change', async function () {
              tune();
              try { clip.voice = voice.value; await storage.put('audio', clip); } catch (err) { fail(err); }
            });
            row.append(player, voice);
            tools.append(btn('মুছুন', 'danger-text', async function () { try { await storage.remove('audio', clip.id); showLines(); } catch (err) { fail(err); } }));
          }
          var shot = shots[b.key];
          var photo = el('input', { type: 'file', accept: 'image/*', hidden: '', class: 'photo' });
          photo.addEventListener('change', async function () {
            if (!photo.files[0]) return;
            try {
              var blob = await shrink(photo.files[0]);
              await storage.put('animations', { id: shot ? shot.id : newId('picture'), kind: 'picture', projectId: state.projectId, storyId: state.id, key: b.key, blob: blob, createdAt: Date.now() });
              showLines();
            } catch (err) { fail(err); }
          });
          tools.append(btn('🖼️ ছবি', '', function () { photo.click(); }, 'ছবি: ' + b.text), photo);
          if (shot) {
            row.append(el('img', { src: url(shot.blob), alt: 'এই লাইনের ছবি', style: 'max-width:100%;max-height:160px' }));
            tools.append(btn('ছবি মুছুন', 'danger-text', async function () { try { await storage.remove('animations', shot.id); showLines(); } catch (err) { fail(err); } }));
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
          for (var key in have) {
            var raw = await audio.decodeAudioData(await have[key].blob.arrayBuffer());
            buffers[key] = await changeVoice(raw, (VOICES[have[key].voice] || VOICES.normal)[1]);
            seconds[key] = buffers[key].duration;
          }
        } finally { audio.close(); }
        var plan = story.plan(state.text, state.seconds, seconds);
        if (!plan.beats.length) { var empty = new Error('গল্পে কোনো বাক্য পাওয়া যায়নি।'); empty.name = 'ValidationError'; throw empty; }
        if (plan.duration > 90) { var long = new Error('ভিডিও ৯০ সেকেন্ডের বেশি হচ্ছে। গল্প ছোট করুন।'); long.name = 'ValidationError'; throw long; }
        status.textContent = 'চরিত্র ও দৃশ্য তৈরি হচ্ছে…';
        var saved = await root.CCCharacters.list(), people = {};
        plan.cast.forEach(function (m) { var c = lookCharacter((state.cast || {})[m.name], saved); if (c) people[m.name] = c; });
        var kit = await video.prepare(plan, Object.assign({}, state, { people: people }));
        var shots = await pictures(), loaded = {};
        for (var at in shots) loaded[at] = await createImageBitmap(shots[at].blob);
        kit.pictures = loaded;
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

    function readyStories() {
      var pick = el('select', { id: 'ready-story' });
      pick.append(el('option', { value: '' }, 'একটি গল্প বেছে নিন…'));
      STORIES.forEach(function (s) { pick.append(el('option', { value: s[0] }, s[1])); });
      pick.addEventListener('change', function () {
        var found = STORIES.find(function (s) { return s[0] === pick.value; });
        if (!found) return;
        state = Object.assign(fresh(), { ratio: state.ratio, style: state.style, seconds: 30, format: state.format, effects: state.effects, music: state.music, text: found[2] });
        UI.render();
      });
      return el('div', {}, el('label', { for: 'ready-story' }, 'তৈরি গল্প'), pick);
    }

    var go = btn('🎬 Generate Video', 'primary big', generate);
    var node = el('section', { class: 'generator' },
      el('h1', {}, 'গল্প থেকে কার্টুন ভিডিও'),
      readyStories(),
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
      el('div', { class: 'actions start' }, btn('👥 চরিত্র ও কণ্ঠ', '', showLines), go, cancel),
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
