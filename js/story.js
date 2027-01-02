/* Rule-based story parser and planner (Bangla and English). No AI, no network, no DOM.
   An AI provider could later replace parse() as long as it returns the same shape. */
(function (root) {
  'use strict';

  function N(s) { return String(s).normalize('NFC'); }
  function words(list) { return list.split('|').map(N); }

  var PLACES = [
    ['duo', 'সখীদের ঘর|সখিদের ঘর|friends room'],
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
    ['girl', 'girl|sister|wife|মেয়ে|মেয়েটি|বোন|আপু|স্ত্রী|বউ|ভাবি|ভাবী'], ['boy', 'boy|brother|husband|ছেলে|ছেলেটি|ভাই|স্বামী|চাচা|বাবা']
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
  var TITLE_HEAD = new RegExp('^(?:title|' + N('শিরোনাম') + ')\\s*[:：]\\s*(.+)$', 'i');
  var SPEECH = /^([^:："“”।.!?]{1,30}?)\s*(?:\(([^)]{1,30})\))?\s*[:：]\s*(.+)$/;
  var SAID = new RegExp('^(.{1,30}?)\\s+(?:' + N('বলল|বললো|বলে|বলছে|জিজ্ঞেস করল|said|says|asked|asks') + ')\\s*,?\\s*["“](.+?)["”]', 'i');

  // Stage directions, looked for in narration and in the (brackets) of a spoken line. Order matters.
  var MOVES = matcher([
    ['cook', 'cook|cooks|cooking|রান্না'], ['lie', 'lies down|lying|sleeps|sleeping|শুয়ে|শোয়|শুলো|শুল|ঘুমা'],
    ['eat', 'eats|eating|eat|খায়|খাচ্ছে|খেতে|খাবার খা|ভাত খা|চা খা|নাস্তা করে'], ['read', 'reads|reading|বই পড়|পড়াশোনা|পড়তে|পড়ছে|পড়া করে|চিঠি পড়|পড়ে।'], ['sweep', 'sweep|sweeps|works|ঝাড়ু|কাজ কর|ধান ঝাড়'],
    ['front', 'turns around to face|faces|সামনে ঘোর|সামনে ফির|ফিরে তাকা'], ['turn', 'turns back|turns around|পেছন ফির|পিছন ফির|পেছন ফের|পিছন ফের|পেছনে ঘোর|পিছনে ঘোর|উল্টো ঘোর'],
    ['stand', 'stands|stand up|gets up|দাঁড়া|উঠে|উঠল|উঠলো'], ['enter', 'enters|comes|came|arrives|walks in|returns|আসে|আসল|আসলো|এলো|এল|এসে|ঢোকে|ঢুকল|ফিরল|ফিরলো|ফেরে'],
    ['leave', 'leaves|goes|went|walks away|runs away|যায়|যাচ্ছে|গেল|গেলো|চলে|বেরিয়ে'], ['sit', 'sits|sit|sat|বসে|বসল|বসলো|বসা']
  ]);
  var INDOORS = matcher([['door', 'into the house|inside|from the house|out of the house|ঘরে|ঘর থেকে|বাড়ি থেকে|বাড়ির ভেতর|বাড়ির ভিতর|ভেতরে|ভিতরে|রান্নাঘর']]);
  var FROM = new RegExp(N('থেকে') + '|\\bfrom\\b', 'i');

  function moveOf(text, who) {
    var type = text ? find(MOVES, N(text)) : null;
    if (!type || !who) return null;
    return { who: who, type: type, door: !!find(INDOORS, text), fast: /দৌড়|ছুটে|\brun/i.test(text) };
  }

  function parse(story) {
    var cast = [], scenes = [], scene = null, lastSubject = null, title = '';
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
      if ((m = line.match(TITLE_HEAD))) { title = m[1].trim(); return; }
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
        beat({ speaker: who.name, move: moveOf(mood, who.name), text: said, subjects: [who.name], action: find(actions, mood) || 'talking', expression: find(moods, mood) || find(moods, said) || 'happy', source: line });
        return;
      }
      (line.match(/[^।.!?]+[।.!?]*/g) || []).forEach(function (sentence) {
        sentence = sentence.trim();
        if (!sentence) return;
        var place = find(places, sentence), type = find(MOVES, sentence), goingTo = null;
        if (!scene) open(place);
        else if (place && place !== scene.background && !FROM.test(sentence) && type !== 'cook' && type !== 'lie' && type !== 'eat' && type !== 'read' && !(place === 'home' && (type === 'leave' || type === 'enter'))) {
          if (!scene.beats.length) scene.background = place;
          else if (type === 'leave') goingTo = place; // walk out of this scene first, then arrive at the new one
          else open(place);
        }
        // Who does it: a known name, an animal or child word, or the previous subject.
        var subjects = cast.filter(function (c) { return sentence.indexOf(c.name) >= 0; });
        if (!subjects.length) types.forEach(function (t) {
          var hit = sentence.match(t[1]);
          if (hit) subjects.push(person(hit[0].replace(/^[^A-Za-z\u0980-\u09FF]+/, ''), t[0]));
        });
        if (!subjects.length && lastSubject) subjects = [lastSubject];
        if (subjects.length) lastSubject = subjects[0];
        var action = find(actions, sentence);
        // The one named first in the sentence is the one who moves.
        var actor = subjects.slice().sort(function (a, b) { return sentence.indexOf(a.name) - sentence.indexOf(b.name); })[0];
        var move = moveOf(sentence, actor && actor.name);
        // "goes to the park" at the start of a park scene means arriving there.
        if (move && move.type === 'leave' && place && !goingTo && place === scene.background && place !== 'home') move.type = 'enter';
        beat({ speaker: null, move: move, text: sentence, subjects: subjects.map(function (c) { return c.name; }), action: action || 'idle', expression: find(moods, sentence) || 'happy', source: sentence });
        if (goingTo && move) {
          open(goingTo);
          beat({ speaker: null, move: { who: move.who, type: 'enter', door: false, fast: move.fast }, text: sentence, subjects: [move.who], action: 'walking', expression: 'happy', source: sentence });
        }
      });
    });

    var next = 0;
    cast.forEach(function (c) { if (!c.type) c.type = next++ % 2 ? 'boy' : 'girl'; });
    scenes = scenes.filter(function (s) { return s.beats.length; });
    // A story with no people still gets one character to watch.
    if (scenes.length && !cast.length) cast.push({ name: 'Mitu', type: 'girl' });
    return { cast: cast, scenes: scenes, title: title };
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
      var walks = b.move && (b.move.type === 'enter' || b.move.type === 'leave');
      var busy = b.move && /eat|read|lie/.test(b.move.type);
      b.duration = Math.max(walks ? 2.6 : busy ? 2.4 : 1.6, share, clip ? clip + 0.4 : 0);
    });
    parsed.beats = beats;
    parsed.duration = beats.reduce(function (sum, b) { return sum + b.duration; }, 0);
    return parsed;
  }

  root.CCStory = { parse: parse, plan: plan };
})(window);
