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

  var VILLAGE = 'শিরোনাম: গ্রামের সংসার\nচরিত্র: রহিম = স্বামী, ময়না = স্ত্রী\nদৃশ্য: গ্রাম\nময়না রান্না করে।\nরহিম ঘর থেকে হেঁটে আসে।\nরহিম: ময়না, রান্না কি হলো?\nময়না (রাগ): ঘরে চাল নেই, রান্না হবে কী দিয়ে?\nরহিম (অবাক): বলো কী! আমি এখনই বাজারে যাই।\nময়না উঠে দাঁড়ায়।\nময়না: মাছও আনবে কিন্তু!\nরহিম বাজারে যায়।\nরহিম: ভাই, চাল আর একটা মাছ দেন।\nদৃশ্য: গ্রাম\nরহিম বাজার থেকে ফিরে আসে।\nময়না (খুশি): এই তো, এবার রান্না বসাই।\nময়না রান্না করতে বসে।\nরহিম ঘরে যায়।';

  var STORIES = [
    ['art-home', '🚶 ঘরে ফেরা (হাঁটা, বসা, পেছন ফেরা)', 'শিরোনাম: ঘরে ফেরা\nচরিত্র: আরিফ = স্বামী, প্রিয়া = স্ত্রী\nদৃশ্য: গ্রাম\nপ্রিয়া হেঁটে আসে।\nআরিফ হেঁটে আসে।\nআরিফ: প্রিয়া, একটু পানি দাও তো।\nপ্রিয়া (হাসতে হাসতে): আগে বসো, জিরিয়ে নাও।\nআরিফ বসে।\nআরিফ (খুশি): আহ, কী শান্তি!\nআরিফ উঠে দাঁড়ায়।\nআরিফ (অবাক): এই যা, দোকানে ব্যাগ ফেলে এসেছি!\nপ্রিয়া (রাগ): তোমার যত ভুল!\nআরিফ ঘরে যায়।'],
    ['art-village', '🏡 গ্রামের সংসার (রান্না, বাজার, খাওয়া)', 'শিরোনাম: গ্রামের সংসার\nচরিত্র: আরিফ = স্বামী, প্রিয়া = স্ত্রী\nদৃশ্য: গ্রাম\nপ্রিয়া রান্না করে।\nআরিফ ঘর থেকে হেঁটে আসে।\nআরিফ: প্রিয়া, রান্না কি হলো?\nপ্রিয়া (রাগ): ঘরে চাল নেই, রান্না হবে কী দিয়ে?\nআরিফ (অবাক): বলো কী! আমি বাজারে যাচ্ছি।\nআরিফ বাজারে যায়।\nআরিফ: ভাই, ভালো চাল দেন।\nদৃশ্য: বাড়ি\nআরিফ বাজার থেকে ফিরে আসে।\nআরিফ খেতে বসে।\nআরিফ (খুশি): আহা, তোমার রান্নার তুলনা নেই!\nপ্রিয়া (হাসতে হাসতে): আর বলতে হবে না!'],
    ['art-nonod', '👭 ভাবি ও ননদ (ঝগড়া)', 'শিরোনাম: ভাঙা কলস\nচরিত্র: রুমকি ভাবি = স্ত্রী, অনন্যা = মেয়ে\nদৃশ্য: গ্রাম\nরুমকি ভাবি (রাগ): আমার নতুন কলসটা কে ভাঙল?\nঅনন্যা (অবাক): আমি তো কিছুই জানি না ভাবি!\nরুমকি ভাবি (রাগ): ঘরে তুমি ছাড়া আর কে ছিল?\nঅনন্যা (দুঃখ): আমি তো পুকুরে গিয়েছিলাম।\nরুমকি ভাবি: তাহলে ভাঙল কে?\nঅনন্যা: ওই দেখো, বিড়ালটা পালাচ্ছে!\nরুমকি ভাবি (অবাক): হায় হায়, আমি তোমাকেই বকলাম!\nঅনন্যা (হাসতে হাসতে): এবার তাহলে পিঠা খাওয়াও।'],
    ['study', '📖 পড়া আর খাওয়া', 'শিরোনাম: পরীক্ষার আগের রাত\nচরিত্র: আরিফ = ছেলে, অনন্যা = মেয়ে\nদৃশ্য: বাড়ি\nআরিফ বই পড়ে।\nঅনন্যা ঘরে আসে।\nঅনন্যা: ভাইয়া, ভাত খাবে না?\nআরিফ: কাল আমার পরীক্ষা, পরে খাবো।\nঅনন্যা (রাগ): না, এখনই খেতে হবে!\nআরিফ খেতে বসে।\nআরিফ (খুশি): বাহ, ইলিশ মাছ! আগে বলবে না?\nঅনন্যা (হাসতে হাসতে): খাবারের নাম শুনেই পড়া শেষ!'],
    ['night', '🛏️ শুয়ে শুয়ে গল্প', 'শিরোনাম: রাতের গল্প\nচরিত্র: আরিফ = স্বামী, প্রিয়া = স্ত্রী\nদৃশ্য: শোবার ঘর\nআরিফ শুয়ে পড়ে।\nপ্রিয়া শুয়ে পড়ে।\nপ্রিয়া: শুনছো, কাল বাবার বাড়ি যাবো।\nআরিফ (অবাক): আবার? গত সপ্তাহেই না গেলে!\nপ্রিয়া (দুঃখ): মায়ের কথা খুব মনে পড়ছে গো।\nআরিফ: আচ্ছা, আমিও সাথে যাবো।\nপ্রিয়া (খুশি): সত্যি? তুমি কত ভালো!'],
    ['duo', '😂 দুই সখীর আড্ডা (বিছানায়)', 'শিরোনাম: দুই সখী\nচরিত্র: শিউলি = মেয়ে, মালা = মেয়ে\nদৃশ্য: সখীদের ঘর\nশিউলি: জানিস, কাল কী হয়েছে?\nমালা (অবাক): কী হয়েছে রে?\nশিউলি (হাসতে হাসতে): দুলাভাই চিনি ভেবে চায়ে লবণ দিয়েছে!\nমালা (হাসতে হাসতে): তারপর?\nশিউলি: তারপর নিজেই খেয়ে বলে, দারুণ হয়েছে!\nমালা (হাসতে হাসতে): আর পারি না, পেট ব্যথা হয়ে গেল!'],
    ['meet', '👋 নতুন বন্ধু (হেঁটে আসা, যাওয়া)', 'শিরোনাম: প্রথম দেখা\nচরিত্র: তানভীর = ছেলে, অনন্যা = মেয়ে\nদৃশ্য: পার্ক\nঅনন্যা হেঁটে আসে।\nতানভীর হেঁটে আসে।\nতানভীর (খুশি): হ্যালো, আমি তানভীর।\nঅনন্যা: আমি অনন্যা। আপনি কি এখানে নতুন?\nতানভীর: হ্যাঁ, গতকালই এসেছি।\nঅনন্যা (হাসতে হাসতে): তাহলে চলুন, আপনাকে গ্রামটা দেখাই।\nতানভীর (খুশি): চলুন!\nঅনন্যা চলে যায়।\nতানভীর চলে যায়।'],
    ['market', '🐟 বাজারে দরদাম', 'শিরোনাম: মাছের দাম\nচরিত্র: আরিফ = স্বামী, তানভীর = ছেলে\nদৃশ্য: বাজার\nআরিফ হেঁটে আসে।\nআরিফ: ভাই, ইলিশ কত করে?\nতানভীর: মাত্র দুই হাজার টাকা কেজি!\nআরিফ (অবাক): দুই হাজার! মাছ না সোনা?\nতানভীর (হাসতে হাসতে): আজকাল দুটোই এক দাম ভাই।\nআরিফ (দুঃখ): তাহলে আধা কেজি শুঁটকিই দাও।'],
    ['english', 'A surprise gift (English)', 'Characters: Ananya = girl, Tanvir = boy\nScene: home\nAnanya reads a book.\nTanvir enters the house.\nTanvir (happy): Guess what I brought for you!\nAnanya (surprised): For me? What is it?\nTanvir: Your favourite sweets.\nAnanya (happy): You are the best brother ever!'],
    ['village', '🏡 গ্রামের সংসার (হাঁটা, রান্না, বাজার) · পুরোনো', VILLAGE],
    ['nonod', '👭 ভাবি ও ননদ (ঝগড়া) · পুরোনো', 'শিরোনাম: ভাঙা কলস\nচরিত্র: ভাবি = স্ত্রী, ননদ = মেয়ে\nদৃশ্য: গ্রাম\nভাবি (রাগ): আমার নতুন কলসটা কে ভাঙল?\nননদ (অবাক): আমি তো কিছুই জানি না ভাবি!\nভাবি (রাগ): ঘরে তুমি ছাড়া আর কে ছিল?\nননদ (দুঃখ): আমি তো পুকুরে গিয়েছিলাম।\nভাবি: তাহলে ভাঙল কে?\nননদ: ওই দেখো, বিড়ালটা পালাচ্ছে!\nভাবি (অবাক): হায় হায়, আমি তোমাকেই বকলাম!\nননদ (খুশি): এবার তাহলে পিঠা খাওয়াও।'],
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

  /* Cut a character out of a plain one-colour background, and trim the empty space around it. */
  async function cutOut(file) {
    var image = await createImageBitmap(file);
    var k = Math.min(1, 1400 / Math.max(image.width, image.height));
    var c = document.createElement('canvas');
    c.width = Math.round(image.width * k); c.height = Math.round(image.height * k);
    var ctx = c.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(image, 0, 0, c.width, c.height);
    image.close();
    var W = c.width, H = c.height, pixels = ctx.getImageData(0, 0, W, H), d = pixels.data;
    if (d[3] > 10) { // not already transparent: remove everything like the corner colour that touches an edge
      var base = [d[0], d[1], d[2]], stack = [], seen = new Uint8Array(W * H);
      var push = function (p) { if (!seen[p]) { seen[p] = 1; stack.push(p); } };
      for (var x = 0; x < W; x++) { push(x); push((H - 1) * W + x); }
      for (var y = 0; y < H; y++) { push(y * W); push(y * W + W - 1); }
      if (base[1] > base[0] + 60 && base[1] > base[2] + 60) { // green screen: also clear the gaps between arms and legs
        for (var g = 0; g < W * H; g++) if (d[g * 4 + 1] > d[g * 4] + 60 && d[g * 4 + 1] > d[g * 4 + 2] + 60) d[g * 4 + 3] = 0;
        stack.length = 0;
      }
      while (stack.length) {
        var p = stack.pop(), o = p * 4;
        if (Math.abs(d[o] - base[0]) + Math.abs(d[o + 1] - base[1]) + Math.abs(d[o + 2] - base[2]) > 70) continue;
        d[o + 3] = 0;
        if (p % W) push(p - 1);
        if (p % W < W - 1) push(p + 1);
        if (p >= W) push(p - W);
        if (p < W * (H - 1)) push(p + W);
      }
      ctx.putImageData(pixels, 0, 0);
    }
    var left = W, top = H, right = -1, bottom = -1;
    for (var i = 0; i < W * H; i++) {
      if (d[i * 4 + 3] < 20) continue;
      var px = i % W, py = (i - px) / W;
      left = Math.min(left, px); right = Math.max(right, px); top = Math.min(top, py); bottom = Math.max(bottom, py);
    }
    if (right < 0) { var e = new Error('ছবিতে চরিত্র পাওয়া গেল না।'); e.name = 'ValidationError'; throw e; }
    var out = document.createElement('canvas');
    out.width = right - left + 1; out.height = bottom - top + 1;
    out.getContext('2d').drawImage(c, left, top, out.width, out.height, 0, 0, out.width, out.height);
    return new Promise(function (resolve, reject) { out.toBlob(function (b) { if (b) resolve(b); else reject(new Error('Picture could not be read')); }, 'image/png'); });
  }

  function el() { return root.CCUI.el.apply(null, arguments); }
  function btn(l, c, f, a) { return root.CCUI.button(l, c, f, a); }
  function toast(m) { root.CCUI.toast(m); }
  function newId(p) { return p + '_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 8); }
  function url(blob) { var u = URL.createObjectURL(blob); urls.push(u); return u; }
  function fail(err) { console.error(err); toast(err && err.name === 'ValidationError' ? err.message : root.CCUI.storageMessage(err)); }

  function fresh() { return { artDefault: true, id: null, projectId: null, text: '', cast: {}, ratio: '9:16', style: 'cast', seconds: 20, format: 'webm', effects: true, music: true, subtitles: false, animals: false }; }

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
    if (!state.artDefault) { state.style = 'cast'; state.artDefault = true; } // the built-in pictures are the normal look now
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

    /* Three taps: the face (to enlarge it), then the two corners of the lips. A moving preview shows the result. */
    async function mouthPicker(holder, record, speaker) {
      try {
        var image = await createImageBitmap(record.blob);
        var view = el('canvas', { class: 'mouth-pick', style: 'width:100%;height:auto;touch-action:manipulation' });
        var zoomed = el('canvas', { class: 'mouth-preview', width: '320', height: '240', style: 'width:100%;max-width:320px;height:auto' });
        var hint = el('p', { class: 'mouth-hint' });
        var k = Math.min(1, 900 / image.width);
        view.width = Math.round(image.width * k); view.height = Math.round(image.height * k);
        var spot = (record.mouths || {})[speaker] || null, near = null, first = null, Z = 4;
        function draw() {
          var c = view.getContext('2d');
          c.setTransform(1, 0, 0, 1, 0, 0);
          if (near) { var s = view.width / image.width * Z; c.setTransform(s, 0, 0, s, -near.x * image.width * s, -near.y * image.height * s); }
          else c.scale(view.width / image.width, view.height / image.height);
          c.drawImage(image, 0, 0);
          if (first) { c.fillStyle = '#22d3ee'; c.beginPath(); c.arc(first.x * image.width, first.y * image.height, image.width * 0.004, 0, 7); c.fill(); }
          hint.textContent = !near ? '১) ' + speaker + '-এর মুখের ওপর ছুঁয়ে দিন (ছবি বড় হবে)।'
            : !first ? '২) ঠোঁটের বাম কোণে ছুঁয়ে দিন।' : '৩) এবার ঠোঁটের ডান কোণে ছুঁয়ে দিন।';
        }
        view.addEventListener('click', async function (e) {
          var box = view.getBoundingClientRect();
          var u = (e.clientX - box.left) / box.width, v = (e.clientY - box.top) / box.height;
          if (!near) {
            near = { x: Math.min(1 - 1 / Z, Math.max(0, u - 0.5 / Z)), y: Math.min(1 - 1 / Z, Math.max(0, v - 0.5 / Z)) };
          } else {
            var at = { x: near.x + u / Z, y: near.y + v / Z };
            if (!first) first = at;
            else {
              var l = first.x < at.x ? first : at, r = l === first ? at : first;
              var dx = (r.x - l.x) * image.width, dy = (r.y - l.y) * image.height;
              if (Math.hypot(dx, dy) >= 4) {
                spot = { x: (l.x + r.x) / 2, y: (l.y + r.y) / 2, w: Math.hypot(dx, dy) / image.width, a: Math.atan2(dy, dx) };
                record.mouths = record.mouths || {};
                record.mouths[speaker] = spot;
                try { await storage.put('animations', record); toast('মুখ ঠিক হলো।'); } catch (err) { fail(err); }
              }
              near = first = null;
            }
          }
          draw();
        });
        holder.replaceChildren(hint, view, zoomed, el('div', { class: 'actions start' },
          btn('আবার করুন', '', function () { near = first = null; draw(); }),
          btn('হয়ে গেছে', 'primary', function () { showLines(); })));
        draw();
        var z = zoomed.getContext('2d'), began = performance.now();
        (function move(now) {
          if (!zoomed.isConnected) { image.close(); return; }
          z.setTransform(1, 0, 0, 1, 0, 0); z.clearRect(0, 0, zoomed.width, zoomed.height);
          if (spot) {
            var scale = zoomed.width / (spot.w * image.width * 3.5);
            z.setTransform(scale, 0, 0, scale, zoomed.width / 2 - spot.x * image.width * scale, zoomed.height / 2 - spot.y * image.height * scale);
            z.drawImage(image, 0, 0);
            video.mouth(z, image, spot, Math.abs(Math.sin((now - began) / 140)));
          }
          root.requestAnimationFrame(move);
        })(began);
      } catch (err) { fail(err); }
    }

    async function puppets() {
      var all = state.id ? (await storage.getAll('animations')).filter(function (r) { return r.kind === 'puppet' && r.storyId === state.id; }) : [];
      return { background: all.find(function (r) { return r.role === 'background'; }), chars: all.filter(function (r) { return r.role === 'char'; }) };
    }

    /* Tap the face (to enlarge it), then the middle of each eye. */
    async function eyePicker(holder, record) {
      try {
        var image = await createImageBitmap(record.blob);
        var view = el('canvas', { class: 'eye-pick', style: 'width:100%;height:auto;touch-action:manipulation;background:#334155' });
        var hint = el('p', {});
        var k = Math.min(1, 900 / image.width);
        view.width = Math.round(image.width * k); view.height = Math.round(image.height * k);
        var near = null, points = [], Z = 3;
        function draw() {
          var c = view.getContext('2d');
          c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, view.width, view.height);
          var s = view.width / image.width * (near ? Z : 1);
          c.setTransform(s, 0, 0, s, near ? -near.x * image.width * s : 0, near ? -near.y * image.height * s : 0);
          c.drawImage(image, 0, 0);
          hint.textContent = !near ? '১) মুখের ওপর ছুঁয়ে দিন (ছবি বড় হবে)।' : points.length ? '৩) অন্য চোখের মাঝখানে ছুঁয়ে দিন।' : '২) এক চোখের মাঝখানে ছুঁয়ে দিন।';
        }
        view.addEventListener('click', async function (e) {
          var box = view.getBoundingClientRect();
          var u = (e.clientX - box.left) / box.width, v = (e.clientY - box.top) / box.height;
          if (!near) near = { x: Math.min(1 - 1 / Z, Math.max(0, u - 0.5 / Z)), y: Math.min(1 - 1 / Z, Math.max(0, v - 0.5 / Z)) };
          else {
            points.push({ x: near.x + u / Z, y: near.y + v / Z });
            if (points.length === 2) {
              var r = Math.hypot((points[1].x - points[0].x) * image.width, (points[1].y - points[0].y) * image.height) * 0.28 / image.width;
              var probe = document.createElement('canvas'); probe.width = probe.height = 1;
              var p = probe.getContext('2d', { willReadFrequently: true });
              var colors = points.map(function (pt) { // skin colour just below the eye
                p.drawImage(image, pt.x * image.width, pt.y * image.height + r * image.width * 1.7, 1, 1, 0, 0, 1, 1);
                var d = p.getImageData(0, 0, 1, 1).data;
                return 'rgb(' + d[0] + ',' + d[1] + ',' + d[2] + ')';
              });
              record.eyes = { points: points, r: r, colors: colors };
              try { await storage.put('animations', record); toast('চোখ ঠিক হলো।'); } catch (err) { fail(err); }
              image.close(); showLines(); return;
            }
          }
          draw();
        });
        holder.replaceChildren(hint, view);
        draw();
      } catch (err) { fail(err); }
    }

    /* Tap the two ends of each arm and leg: first the joint, then the hand or foot. */
    var LIMBS = [['armL', 'বাম পাশের হাতের কাঁধ', 'বাম পাশের হাতের কব্জি'], ['armR', 'ডান পাশের হাতের কাঁধ', 'ডান পাশের হাতের কব্জি'],
      ['legL', 'বাম পাশের পায়ের কোমর', 'বাম পাশের পায়ের পাতা'], ['legR', 'ডান পাশের পায়ের কোমর', 'ডান পাশের পায়ের পাতা']];
    async function limbPicker(holder, record) {
      try {
        var image = await createImageBitmap(record.blob);
        var view = el('canvas', { class: 'limb-pick', style: 'width:100%;height:auto;touch-action:manipulation;background:#334155' });
        var hint = el('p', {});
        var k = Math.min(1, 900 / image.width);
        view.width = Math.round(image.width * k); view.height = Math.round(image.height * k);
        var points = [];
        function draw() {
          var c = view.getContext('2d');
          c.clearRect(0, 0, view.width, view.height); c.drawImage(image, 0, 0, view.width, view.height);
          c.strokeStyle = c.fillStyle = '#22d3ee'; c.lineWidth = 4;
          points.forEach(function (p, i) {
            c.beginPath(); c.arc(p.x * view.width, p.y * view.height, 6, 0, 7); c.fill();
            if (i % 2) { c.beginPath(); c.moveTo(points[i - 1].x * view.width, points[i - 1].y * view.height); c.lineTo(p.x * view.width, p.y * view.height); c.stroke(); }
          });
          var limb = LIMBS[Math.floor(points.length / 2)];
          if (limb) hint.textContent = (points.length + 1) + '/৮: ' + limb[1 + points.length % 2] + 'য় ছুঁয়ে দিন।';
        }
        async function keep() {
          var limbs = {};
          for (var i = 0; i + 1 < points.length; i += 2) limbs[LIMBS[i / 2][0]] = { a: points[i], b: points[i + 1] };
          if (!Object.keys(limbs).length) return;
          record.limbs = limbs;
          try { await storage.put('animations', record); toast('হাত-পা ঠিক হলো।'); } catch (err) { fail(err); }
          image.close(); showLines();
        }
        view.addEventListener('click', function (e) {
          if (points.length >= 8) return;
          var box = view.getBoundingClientRect();
          points.push({ x: (e.clientX - box.left) / box.width, y: (e.clientY - box.top) / box.height });
          draw();
          if (points.length === 8) keep();
        });
        holder.replaceChildren(hint, view, el('div', { class: 'actions start' },
          btn('আবার করুন', '', function () { points = []; draw(); }),
          btn('শুধু হাত হলেই চলবে, রাখুন', '', keep)));
        draw();
      } catch (err) { fail(err); }
    }

    /* The puppet section: one background and one cut-out picture for each character. */
    function puppetSection(plan, set) {
      var box = el('div', { class: 'card pad', id: 'puppet' }, el('h3', {}, '🎭 পুতুল অ্যানিমেশন (সবচেয়ে ভালো)'),
        el('p', { class: 'muted' }, 'একটা ব্যাকগ্রাউন্ড ছবি, আর প্রতিটা চরিত্রের আলাদা পূর্ণ শরীরের ছবি (পেছনে গাঢ় সবুজ রং হলে সবচেয়ে ভালো) দিন। হাত শরীর থেকে ফাঁক করে রাখা ছবি হলে হাত সুন্দর নড়ে। দুজন এক ফ্রেমে কথা বলবে।'));
      function choose(label, id, done) {
        var input = el('input', { type: 'file', accept: 'image/*', hidden: '', id: id });
        input.addEventListener('change', async function () {
          if (!input.files[0]) return;
          try { await done(input.files[0]); showLines(); } catch (err) { fail(err); }
        });
        return [btn(label, '', function () { input.click(); }), input];
      }
      function put(role, name, blob, old) {
        return storage.put('animations', { id: old ? old.id : newId('puppet'), kind: 'puppet', role: role, name: name, projectId: state.projectId, storyId: state.id, blob: blob, createdAt: Date.now() });
      }
      var back = el('div', { class: 'actions start' });
      back.append.apply(back, choose('🏡 ব্যাকগ্রাউন্ড দিন', 'puppet-bg', async function (f) { await put('background', '', await shrink(f), set.background); }));
      if (set.background) box.append(el('img', { src: url(set.background.blob), alt: 'ব্যাকগ্রাউন্ড', style: 'max-width:100%;max-height:140px' }));
      box.append(back);
      plan.cast.forEach(function (member, i) {
        var old = set.chars.find(function (r) { return r.name === member.name; });
        var tools = el('div', { class: 'actions start' });
        tools.append.apply(tools, choose('🧍 ' + member.name + '-এর ছবি', 'puppet-char-' + i, async function (f) { await put('char', member.name, await cutOut(f), old); }));
        var holder = el('div', {});
        if (old) {
          box.append(el('img', { src: url(old.blob), alt: member.name, class: 'puppet-img', style: 'max-height:140px;background:#334155' + (old.flip ? ';transform:scaleX(-1)' : '') }));
          tools.append(
            btn((old.mouths || {})[member.name] ? '👄 মুখ ✓' : '👄 মুখ দেখান', '', function () { mouthPicker(holder, old, member.name); }, 'পুতুলের মুখ: ' + member.name),
            btn(old.eyes ? '👁 চোখ ✓' : '👁 চোখ দেখান', '', function () { eyePicker(holder, old); }, 'পুতুলের চোখ: ' + member.name),
            btn(old.limbs ? '💪 হাত-পা ✓' : '💪 হাত-পা দেখান', '', function () { limbPicker(holder, old); }, 'পুতুলের হাত-পা: ' + member.name),
            old.limbs ? btn('হাত-পা স্থির রাখুন', '', async function () { try { delete old.limbs; await storage.put('animations', old); showLines(); } catch (err) { fail(err); } }) : '',
            btn('⇋ উল্টান', '', async function () { try { old.flip = !old.flip; await storage.put('animations', old); showLines(); } catch (err) { fail(err); } }),
            btn('সরান', 'danger-text', async function () { try { await storage.remove('animations', old.id); showLines(); } catch (err) { fail(err); } }));
        }
        box.append(tools, holder);
      });
      return box;
    }

    /* Cut one long recording into lines wherever there is a pause. */
    function pieces(buffer) {
      var data = buffer.getChannelData(0), size = Math.round(buffer.sampleRate * 0.02), loud = [], peak = 0;
      for (var at = 0; at < data.length; at += size) {
        var sum = 0, end = Math.min(data.length, at + size);
        for (var i = at; i < end; i++) sum += data[i] * data[i];
        var v = Math.sqrt(sum / (end - at)); loud.push(v); peak = Math.max(peak, v);
      }
      var limit = Math.max(0.01, peak * 0.08), found = [], start = -1, quiet = 0;
      for (var n = 0; n <= loud.length; n++) {
        if (n < loud.length && loud[n] > limit) { if (start < 0) start = n; quiet = 0; }
        else if (start >= 0 && (++quiet >= 35 || n >= loud.length)) { // 0.7 seconds of quiet ends a line
          var last = n - quiet + 1;
          if (last - start >= 12) found.push([Math.max(0, start - 5) * size, Math.min(data.length, (last + 8) * size)]);
          start = -1; quiet = 0;
        }
      }
      return found.map(function (p) { return { samples: data.slice(p[0], p[1]), rate: buffer.sampleRate }; });
    }

    function wav(piece) {
      var n = piece.samples.length, view = new DataView(new ArrayBuffer(44 + n * 2));
      var text = function (at, s) { for (var i = 0; i < s.length; i++) view.setUint8(at + i, s.charCodeAt(i)); };
      text(0, 'RIFF'); view.setUint32(4, 36 + n * 2, true); text(8, 'WAVEfmt '); view.setUint32(16, 16, true); view.setUint16(20, 1, true); view.setUint16(22, 1, true);
      view.setUint32(24, piece.rate, true); view.setUint32(28, piece.rate * 2, true); view.setUint16(32, 2, true); view.setUint16(34, 16, true); text(36, 'data'); view.setUint32(40, n * 2, true);
      for (var i = 0; i < n; i++) view.setInt16(44 + i * 2, Math.max(-1, Math.min(1, piece.samples[i])) * 32767, true);
      return new Blob([view.buffer], { type: 'audio/wav' });
    }

    /* Share one recording between the speaking lines, and give each the right kind of voice. */
    async function shareVoice(blob, plan, have, mine) {
      var audio = new (root.AudioContext || root.webkitAudioContext)(), found;
      try { found = pieces(await audio.decodeAudioData(await blob.arrayBuffer())); } finally { audio.close(); }
      var talking = plan.beats.filter(function (b) { return b.speaker; });
      if (found.length !== talking.length) {
        toast('রেকর্ডে ' + found.length + 'টা লাইন পেলাম, দরকার ' + talking.length + 'টা। প্রতি লাইনের পরে ১ সেকেন্ড থেমে আবার দিন।');
        return;
      }
      for (var i = 0; i < talking.length; i++) {
        var b = talking[i], member = plan.cast.find(function (m) { return m.name === b.speaker; });
        var kind = member && member.type, voice = kind === 'girl' && mine === 'man' ? 'girl' : kind === 'boy' && mine === 'woman' ? 'boy' : kind === 'cat' || kind === 'dog' ? 'child' : 'normal';
        var piece = wav(found[i]), rate = VOICES[voice][1];
        await storage.put('audio', { id: have[b.key] ? have[b.key].id : newId('audio'), kind: 'voice', projectId: state.projectId, storyId: state.id, key: b.key, blob: piece, seconds: found[i].samples.length / found[i].rate / rate, voice: voice, createdAt: Date.now() });
      }
      toast(talking.length + 'টা লাইনে কণ্ঠ বসে গেছে।');
      showLines();
    }

    function allVoices(plan, have) {
      var count = plan.beats.filter(function (b) { return b.speaker; }).length;
      var mine = el('select', { id: 'my-voice' }, el('option', { value: 'man' }, 'আমি পুরুষ'), el('option', { value: 'woman' }, 'আমি মহিলা'));
      var recording = null;
      var start = btn('🎙️ সব লাইন একবারে রেকর্ড', 'primary', async function () {
        if (recording) { recording.stop(); return; }
        try {
          stopRecording();
          var stream = await navigator.mediaDevices.getUserMedia({ audio: true }), chunks = [];
          recording = new MediaRecorder(stream);
          recording.ondataavailable = function (e) { chunks.push(e.data); };
          recording.onstop = async function () {
            stream.getTracks().forEach(function (t) { t.stop(); });
            var type = recording.mimeType; recording = null; start.textContent = '🎙️ সব লাইন একবারে রেকর্ড';
            try { await shareVoice(new Blob(chunks, { type: type }), plan, have, mine.value); } catch (err) { fail(err); }
          };
          recording.start(); start.textContent = '■ শেষ, ভাগ করুন';
        } catch (err) { toast('মাইক্রোফোন চালু করা গেল না।'); }
      });
      var input = el('input', { type: 'file', accept: 'audio/*', hidden: '', id: 'all-voice-file' });
      input.addEventListener('change', async function () { if (input.files[0]) try { await shareVoice(input.files[0], plan, have, mine.value); } catch (err) { fail(err); } });
      return el('div', { class: 'card pad' }, el('h3', {}, '🎙️ সব কণ্ঠ একবারে'),
        el('p', { class: 'muted' }, count + 'টা কথা আছে। রেকর্ড চেপে পরপর পড়ুন, প্রতিটার পরে ১ সেকেন্ড থামুন। ছেলে বা মেয়ের কণ্ঠ অ্যাপ নিজেই বানাবে।'),
        el('ol', {}, ...plan.beats.filter(function (b) { return b.speaker; }).map(function (b) { return el('li', {}, b.speaker + ': ' + b.text); })),
        el('label', { for: 'my-voice' }, 'রেকর্ড করছেন কে'), mine,
        el('div', { class: 'actions start' }, start, btn('অডিও ফাইল দিন', '', function () { input.click(); }), input));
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
          Object.keys(root.CCCast.PEOPLE).forEach(function (k) {
            var art = root.CCCast.PEOPLE[k];
            if (art.type === member.type && !art.hidden) pick.append(el('option', { value: 'art:' + k }, 'আমার ছবি: ' + art.label));
          });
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
        lines.append(allVoices(plan, have));
        lines.append(puppetSection(plan, await puppets()));
        var shown = plan.beats.map(function (b) { return shots[b.key]; }).find(Boolean);
        plan.beats.forEach(function (b) {
          shown = shots[b.key] || shown;
          var used = shown;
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
          var photo = el('input', { type: 'file', accept: 'image/*', multiple: '', hidden: '', class: 'photo' });
          photo.addEventListener('change', async function () {
            if (!photo.files[0]) return;
            try {
              var blobs = [];
              for (var f = 0; f < Math.min(8, photo.files.length); f++) blobs.push(await shrink(photo.files[f]));
              await storage.put('animations', { id: shot ? shot.id : newId('picture'), kind: 'picture', projectId: state.projectId, storyId: state.id, key: b.key, blob: blobs[0], more: blobs.slice(1), createdAt: Date.now() });
              showLines();
            } catch (err) { fail(err); }
          });
          tools.append(btn('🖼️ ছবি', '', function () { photo.click(); }, 'ছবি: ' + b.text), photo);
          if (shot) {
            row.append(el('img', { src: url(shot.blob), alt: 'এই লাইনের ছবি', style: 'max-width:100%;max-height:160px' }));
            if ((shot.more || []).length) row.append(el('p', { class: 'muted' }, (shot.more.length + 1) + 'টা ভঙ্গি-ছবি: কথা বলার সময় পালা করে আসবে।'));
            tools.append(btn('ছবি মুছুন', 'danger-text', async function () { try { await storage.remove('animations', shot.id); showLines(); } catch (err) { fail(err); } }));
          }
          if (used && b.speaker) {
            var set = (used.mouths || {})[b.speaker];
            var holder = el('div', {});
            tools.append(btn(set ? '👄 মুখ ঠিক আছে ✓ (বদলান)' : '👄 মুখ দেখান', set ? '' : 'primary', function () { mouthPicker(holder, used, b.speaker); }, 'মুখ: ' + b.text));
            row.append(holder);
          }
          row.append(tools);
          lines.append(row);
        });
      } catch (err) { fail(err); }
    }

    /* Everything needed to draw and voice the story. */
    async function build() {
      var have = await clips(), seconds = {}, buffers = {};
      var loudness = {};
      var audio = new (root.AudioContext || root.webkitAudioContext)();
      try {
        for (var key in have) {
          var raw = await audio.decodeAudioData(await have[key].blob.arrayBuffer());
          buffers[key] = await changeVoice(raw, (VOICES[have[key].voice] || VOICES.normal)[1]);
          seconds[key] = buffers[key].duration;
          loudness[key] = video.levels(buffers[key]);
        }
      } finally { audio.close(); }
      var plan = story.plan(state.text, state.seconds, seconds);
      if (!plan.beats.length) { var empty = new Error('গল্পে কোনো বাক্য পাওয়া যায়নি।'); empty.name = 'ValidationError'; throw empty; }
      if (plan.duration > 90) { var long = new Error('ভিডিও ৯০ সেকেন্ডের বেশি হচ্ছে। গল্প ছোট করুন।'); long.name = 'ValidationError'; throw long; }
      var saved = await root.CCCharacters.list(), people = {};
      plan.cast.forEach(function (m) { var c = lookCharacter((state.cast || {})[m.name], saved); if (c) people[m.name] = c; });
      var kit = await video.prepare(plan, Object.assign({}, state, { people: people, choices: state.cast }));
      var shots = await pictures(), loaded = {};
      for (var at in shots) {
          var frames = [], list = [shots[at].blob].concat(shots[at].more || []);
          for (var q = 0; q < list.length; q++) frames.push(await createImageBitmap(list[q]));
          loaded[at] = { image: frames[0], frames: frames, mouths: shots[at].mouths };
        }
      kit.pictures = loaded;
      kit.levels = loudness;
      var set = await puppets(), chars = [];
      for (var n = 0; n < plan.cast.length; n++) {
        var made = set.chars.find(function (r) { return r.name === plan.cast[n].name; });
        if (made) chars.push({ name: made.name, image: await createImageBitmap(made.blob), mouths: made.mouths, eyes: made.eyes, flip: made.flip, limbs: made.limbs });
      }
      if (set.background && chars.length) kit.puppet = { background: await createImageBitmap(set.background.blob), chars: chars };
      return { plan: plan, kit: kit, buffers: buffers, clips: have };
    }

    /* Play the film full screen with the phone's own voices, for the phone's screen recorder.
       A line that has a recording uses the recording instead. */
    var VOICE_PITCH = { boy: 0.75, girl: 1.35, cat: 1.7, dog: 0.6 };
    async function playLive() {
      if (job) return;
      stopRecording();
      try {
        var synth = root.speechSynthesis;
        if (!synth) { toast('এই ব্রাউজারে ফোনের কণ্ঠ পাওয়া যায় না। Chrome ব্যবহার করুন।'); return; }
        status.textContent = 'তৈরি হচ্ছে…';
        await saveStory();
        var film = await build(), plan = film.plan, kit = film.kit;
        status.textContent = '';
        var screen = el('canvas', { width: String(kit.W), height: String(kit.H), style: 'max-width:100%;max-height:100%' });
        var overlay = el('div', { id: 'live', style: 'position:fixed;inset:0;z-index:1000;background:#000;display:flex;align-items:center;justify-content:center;flex-direction:column' });
        var stopped = false, timer = null, player = null;
        function close() { stopped = true; clearInterval(timer); synth.cancel(); if (player) player.pause(); overlay.remove(); }
        var start = btn('▶ শুরু', 'primary big', run);
        var help = el('p', { style: 'color:#fff;padding:0 16px;text-align:center' }, 'আগে ফোনের স্ক্রিন রেকর্ডার চালু করুন (সাউন্ড: মিডিয়া/ডিভাইস), তারপর ▶ শুরু চাপুন।');
        var shut = btn('বন্ধ', '', close);
        var bar = el('div', { style: 'position:absolute;bottom:12px;left:0;right:0;text-align:center' }, help, start, shut);
        overlay.append(screen, bar);
        document.body.append(overlay);
        var ctx = screen.getContext('2d');
        kit.live = { clock: 0, speaking: false };
        video.frame(ctx, plan, kit, 0);
        function say(beat) { // resolves when the line has been said
          var clip = film.clips[beat.key];
          return new Promise(function (resolve) {
            var done = false, guard = null;
            function end() { if (done) return; done = true; clearTimeout(guard); kit.live.speaking = false; resolve(); }
            guard = setTimeout(end, 15000);
            if (clip) {
              player = new Audio(url(clip.blob)); player.preservesPitch = false; player.playbackRate = (VOICES[clip.voice] || VOICES.normal)[1];
              player.onplaying = function () { kit.live.speaking = !!beat.speaker; };
              player.onended = player.onerror = end;
              player.play().catch(end);
              return;
            }
            if (!beat.speaker) { setTimeout(end, 300); return; }
            var line = new SpeechSynthesisUtterance(beat.text), lang = /[\u0980-\u09FF]/.test(beat.text) ? 'bn' : 'en';
            var voice = synth.getVoices().find(function (v) { return v.lang.toLowerCase().indexOf(lang) === 0; });
            if (voice) line.voice = voice;
            line.lang = voice ? voice.lang : lang === 'bn' ? 'bn-BD' : 'en-US';
            var member = plan.cast.find(function (m) { return m.name === beat.speaker; });
            line.pitch = VOICE_PITCH[member && member.type] || 1;
            line.onstart = function () { kit.live.speaking = true; };
            line.onend = line.onerror = end;
            synth.speak(line);
          });
        }
        async function run() {
          bar.hidden = true;
          setTimeout(function () { overlay.addEventListener('click', close); }, 0); // tap anywhere to leave
          synth.cancel();
          var at = 0, beatStart = 0, began = performance.now(), entered = performance.now(), current = 0;
          timer = setInterval(function () {
            kit.live.clock = (performance.now() - began) / 1000;
            var inBeat = Math.min((performance.now() - entered) / 1000, plan.beats[current].duration - 0.02);
            video.frame(ctx, plan, kit, beatStart + inBeat);
          }, 1000 / 30);
          for (var i = 0; i < plan.beats.length && !stopped; i++) {
            current = i; beatStart = at; entered = performance.now();
            await say(plan.beats[i]);
            var rest = plan.beats[i].speaker ? 350 : plan.beats[i].duration * 1000;
            await new Promise(function (resolve) { setTimeout(resolve, rest); });
            at += plan.beats[i].duration;
          }
          if (!stopped) setTimeout(function () { clearInterval(timer); bar.hidden = false; help.textContent = 'শেষ। স্ক্রিন রেকর্ডার বন্ধ করুন।'; start.hidden = true; }, 800);
        }
      } catch (err) { status.textContent = err.name === 'ValidationError' ? err.message : 'চালানো গেল না: ' + root.CCUI.storageMessage(err); }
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
        var film = await build(), plan = film.plan, kit = film.kit, buffers = film.buffers;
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
        state = Object.assign(fresh(), { ratio: state.ratio, style: pick.value === 'village' || pick.value === 'nonod' ? 'village' : 'cast', seconds: 30, format: state.format, effects: state.effects, music: state.music, subtitles: state.subtitles, animals: state.animals, text: found[2] });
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
        select('style', 'Video style', [['cast', 'আমার কার্টুন চরিত্র'], ['2d', '2D Cartoon'], ['3d', '3D-style (ছায়া ও গভীরতা)'], ['village', 'গ্রামের কার্টুন (হাঁটা-বসা-রান্না)']]),
        select('ratio', 'Aspect ratio', [['9:16', '9:16 Vertical'], ['16:9', '16:9 Landscape']]),
        select('seconds', 'Duration', [[15, '15 সেকেন্ড'], [20, '20 সেকেন্ড'], [25, '25 সেকেন্ড'], [30, '30 সেকেন্ড']]),
        select('format', 'File type', formatList.length ? formatList : [['webm', 'Not supported']])),
      check('effects', 'Sound effects'), check('music', 'Background music'), check('subtitles', 'ভিডিওতে লেখা দেখাও'), check('animals', '🐔 হাঁস-মুরগি (পুতুল অ্যানিমেশনে)'),
      el('div', { class: 'actions start' }, btn('👥 চরিত্র ও কণ্ঠ', '', showLines), go, cancel, btn('🔊 ফোনের কণ্ঠে চালান', '', playLive)),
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
