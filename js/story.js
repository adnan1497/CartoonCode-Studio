/* Rule-based story parser and planner (Bangla and English). No AI, no network, no DOM.
   An AI provider could later replace parse() as long as it returns the same shape. */
(function (root) {
  'use strict';

  function N(s) { return String(s).normalize('NFC'); }
  function words(list) { return list.split('|').map(N); }

  var PLACES = [
    ['classroom', 'classroom|ক্লাসরুম|ক্লাস|শ্রেণিকক্ষ'], ['school', 'school|স্কুল|বিদ্যালয়'], ['bedroom', 'bedroom|শোবার ঘর|বিছানা|শয়নকক্ষ'],
    ['playground', 'playground|খেলার মাঠ|মাঠে|মাঠ'], ['park', 'park|garden|পার্ক|বাগান'], ['village', 'village|গ্রাম'], ['city', 'city|street|road|শহর|রাস্তা'],
    ['restaurant', 'restaurant|hotel|রেস্টুরেন্ট|রেস্তোরাঁ|হোটেল'], ['forest', 'forest|jungle|বন|জঙ্গল'], ['beach', 'beach|sea|সমুদ্র|সৈকত'],
    ['market', 'market|bazaar|বাজার|হাট'], ['shop', 'shop|store|দোকান'], ['home', 'home|house|বাড়ি|বাসা|ঘরে|ঘর']
  ];
  var ACTIONS = [
    ['running', 'run|runs|ran|running|দৌড়|ছুটে|ছোটে'], ['walking', 'walk|walks|walked|walking|হাঁট|হেঁটে|যায়|আসে|এলো|এল|গেল|গেলো|goes|went|comes|came'],
    ['jumping', 'jump|jumps|jumped|লাফ'], ['sitting', 'sit|sits|sat|বসে|বসল|বসলো'], ['eating', 'eat|eats|ate|eating|খায়|খাচ্ছে|খেতে'],
    ['crying', 'cry|cries|cried|crying|কাঁদ|কান্না'], ['laughing', 'laugh|laughs|laughed|হাসতে|হাসল|হাসলো|হাহা'], ['waving', 'wave|waves|waved|hello|goodbye|হাত নাড়|বিদায়|টাটা']
  ];
  var MOODS = [
    ['angry', 'angry|রাগ'], ['sad', 'sad|cry|cries|cried|দুঃখ|মন খারাপ|কাঁদ|কান্না'], ['surprised', 'surprised|wow|অবাক|আরে বাহ|বাহ'],
    ['laughing', 'laugh|laughs|haha|হাহা|হাসতে'], ['happy', 'happy|glad|smile|খুশি|আনন্দ|হাস']
  ];
  var PROPS = [
    ['schoolbag', 'bag|ব্যাগ'], ['book', 'book|বই'], ['ball', 'ball|বল খেল|বলটি|বলটা|ফুটবল|একটি বল'], ['flower', 'flower|ফুল'], ['tree', 'tree|গাছ'],
    ['car', 'car|গাড়ি'], ['table', 'table|টেবিল'], ['chair', 'chair|চেয়ার'], ['cup', 'cup|tea|কাপ|চা খ'], ['plate', 'food|rice|plate|খাবার|ভাত|প্লেট'], ['lamp', 'lamp|বাতি|ল্যাম্প']
  ];
  var TYPES = [
    ['cat', 'cat|kitten|বিড়াল|বিড়ালছানা'], ['dog', 'dog|puppy|কুকুর|কুকুরছানা'],
    ['girl', 'girl|sister|মেয়ে|মেয়েটি|বোন|আপু'], ['boy', 'boy|brother|ছেলে|ছেলেটি|ভাই']
  ];

  // English words match whole words; Bangla matches at the start of a word, so suffixes still count.
  function matcher(table) {
    return table.map(function (row) {
      var patterns = words(row[1]).map(function (w) {
        var e = w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        return /^[a-z ]+$/i.test(w) ? '\\b' + e + '\\b' : '(?:^|[^\\u0980-\\u09FF])' + e;
      });
      return [row[0], new RegExp(patterns.join('|'), 'i')];
    });
  }
  var places = matcher(PLACES), actions = matcher(ACTIONS), moods = matcher(MOODS), props = matcher(PROPS), types = matcher(TYPES);
  function find(table, text) { var hit = table.find(function (r) { return r[1].test(text); }); return hit ? hit[0] : null; }
  function typeOf(word) { return find(types, word); }

  var SCENE_HEAD = new RegExp('^(?:' + N('scene|দৃশ্য|সিন') + ')\\s*[0-9০-৯]*\\s*[:：\\-–]\\s*(.*)$', 'i');
  var CAST_HEAD = new RegExp('^(?:' + N('characters?|চরিত্র') + ')\\s*[:：]\\s*(.+)$', 'i');
  var SPEECH = /^([^:："“”।.!?]{1,30}?)\s*(?:\(([^)]{1,30})\))?\s*[:：]\s*(.+)$/;
  var SAID = new RegExp('^(.{1,30}?)\\s+(?:' + N('বলল|বললো|বলে|বলছে|জিজ্ঞেস করল|said|says|asked|asks') + ')\\s*,?\\s*["“](.+?)["”]', 'i');

  function parse(story) {
    var cast = [], scenes = [], scene = null, lastSubject = null;
    function person(name, hint) {
      name = N(name).trim();
      var found = cast.find(function (c) { return c.name.toLowerCase() === name.toLowerCase(); });
      if (!found) { found = { name: name, type: null }; cast.push(found); }
      if (hint) found.type = hint;
      else if (!found.type) found.type = typeOf(name);
      return found;
    }
    function open(place) {
      scene = { background: place || (scene ? scene.background : 'park'), props: [], beats: [] };
      scenes.push(scene);
    }
    function beat(b) {
      if (!scene) open();
      find(props, b.source) && props.forEach(function (p) { if (p[1].test(b.source) && scene.props.indexOf(p[0]) < 0 && scene.props.length < 3) scene.props.push(p[0]); });
      scene.beats.push(b);
    }

    N(story).split(/\r?\n/).forEach(function (raw) {
      var line = raw.trim(), m;
      if (!line) return;
      if ((m = line.match(CAST_HEAD))) {
        m[1].split(/[,،;]/).forEach(function (part) {
          var pair = part.split(/[=\-–]/);
          if (pair[0].trim()) person(pair[0], pair[1] ? typeOf(pair[1].trim()) : null);
        });
        return;
      }
      if ((m = line.match(SCENE_HEAD))) { open(find(places, m[1])); return; }
      if ((m = line.match(SAID)) || (m = line.match(SPEECH))) {
        var isSaid = SAID.test(line);
        var who = person(m[1]), mood = isSaid ? '' : m[2] || '', said = (isSaid ? m[2] : m[3]).replace(/^["“]|["”]$/g, '');
        lastSubject = who;
        beat({ speaker: who.name, text: said, subjects: [who.name], action: find(actions, mood) || 'talking', expression: find(moods, mood) || find(moods, said) || 'happy', source: line });
        return;
      }
      (line.match(/[^।.!?]+[।.!?]*/g) || []).forEach(function (sentence) {
        sentence = sentence.trim();
        if (!sentence) return;
        var place = find(places, sentence);
        if (!scene) open(place);
        else if (place && place !== scene.background) { if (scene.beats.length) open(place); else scene.background = place; }
        // Who does it: a known name, an animal or child word, or the previous subject.
        var subjects = cast.filter(function (c) { return sentence.indexOf(c.name) >= 0; });
        if (!subjects.length) types.forEach(function (t) {
          var hit = sentence.match(t[1]);
          if (hit) subjects.push(person(hit[0].replace(/^[^A-Za-z\u0980-\u09FF]+/, ''), t[0]));
        });
        if (!subjects.length && lastSubject) subjects = [lastSubject];
        if (subjects.length) lastSubject = subjects[0];
        var action = find(actions, sentence);
        beat({ speaker: null, text: sentence, subjects: subjects.map(function (c) { return c.name; }), action: action || 'idle', expression: find(moods, sentence) || 'happy', source: sentence });
      });
    });

    var next = 0;
    cast.forEach(function (c) { if (!c.type) c.type = next++ % 2 ? 'boy' : 'girl'; });
    scenes = scenes.filter(function (s) { return s.beats.length; });
    // A story with no people still gets one character to watch.
    if (scenes.length && !cast.length) cast.push({ name: 'Mitu', type: 'girl' });
    return { cast: cast, scenes: scenes };
  }

  /* Share the chosen length between the beats. A recorded voice makes its beat at least that long. */
  function plan(story, seconds, clipSeconds) {
    var parsed = parse(story), beats = [];
    parsed.scenes.forEach(function (s) {
      var seen = [];
      s.beats.forEach(function (b) {
        b.subjects.forEach(function (n) { if (seen.indexOf(n) < 0) seen.push(n); });
        beats.push(b);
      });
      s.cast = (seen.length ? seen : [parsed.cast[0].name]).slice(0, 3);
    });
    var total = beats.reduce(function (sum, b) { return sum + b.text.length + 14; }, 0);
    beats.forEach(function (b, i) {
      b.id = 'line' + i;
      b.key = (b.speaker || '') + '|' + b.text; // stays the same when other lines change
      var share = seconds * (b.text.length + 14) / total, clip = clipSeconds && clipSeconds[b.key];
      b.duration = Math.max(1.6, share, clip ? clip + 0.4 : 0);
    });
    parsed.beats = beats;
    parsed.duration = beats.reduce(function (sum, b) { return sum + b.duration; }, 0);
    return parsed;
  }

  root.CCStory = { parse: parse, plan: plan };
})(window);
