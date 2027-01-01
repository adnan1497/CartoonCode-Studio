/* Animation and video: bakes character parts once, draws any moment of a plan on a canvas,
   and records it with its audio. */
(function (root) {
  'use strict';

  var art = root.CCArt, assets = root.CCSceneAssets, renderer = root.CCRenderer;
  var FONT = 'system-ui, "Noto Sans Bengali", sans-serif';
  var SHIRTS = ['#1677FF', '#EC4899', '#10B981', '#F59E0B', '#8B5CF6', '#EF4444'];

  function load(svg) {
    var img = new Image();
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
    return img.decode().then(function () { return img; });
  }

  function toCanvas(img, w, h, shaded) {
    var c = document.createElement('canvas'); c.width = w; c.height = h;
    var x = c.getContext('2d');
    x.drawImage(img, 0, 0, w, h);
    if (shaded) { // 3D style: light from the upper left, shade on the right
      var g = x.createLinearGradient(w * 0.2, 0, w * 0.85, h);
      g.addColorStop(0, 'rgba(255,255,255,0.28)'); g.addColorStop(0.5, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(10,10,50,0.38)');
      x.globalCompositeOperation = 'source-atop'; x.fillStyle = g; x.fillRect(0, 0, w, h);
    }
    return c;
  }

  /* Each body part becomes its own picture, so moving it costs one drawImage per frame. */
  async function bake(character, expression, shaded) {
    var full = art.svg(Object.assign({}, character, { expression: expression }));
    var doc = new DOMParser().parseFromString(full, 'image/svg+xml');
    var parts = Array.from(doc.querySelector('[data-part="root"]').children);
    var head = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 -24 400 624" width="600" height="936">';
    var out = [];
    async function sprite(node, mouthOpen) {
      var n = node.cloneNode(true);
      var closed = n.querySelector('[data-part="mouth"]'), open = n.querySelector('[data-part="mouth-open"]');
      if (mouthOpen && open) { open.removeAttribute('display'); closed.setAttribute('display', 'none'); }
      return toCanvas(await load(head + new XMLSerializer().serializeToString(n) + '</svg>'), 600, 936, shaded);
    }
    for (var i = 0; i < parts.length; i++) {
      var name = parts[i].getAttribute('data-part');
      out.push({ name: name, img: await sprite(parts[i]), open: name === 'head' ? await sprite(parts[i], true) : null });
    }
    return out;
  }

  /* Draw a baked character with its feet at (x, y). height is its full height in pixels. */
  function drawCharacter(ctx, parts, halfWidth, pose, x, y, height) {
    var k = height / 624;
    function rot(deg, cx, cy) { ctx.translate(cx, cy); ctx.rotate(deg * Math.PI / 180); ctx.translate(-cx, -cy); }
    ctx.save();
    ctx.translate(x, y); ctx.scale(k, k); ctx.translate(-200, -558);
    ctx.fillStyle = 'rgba(0,0,0,0.22)'; ctx.beginPath(); ctx.ellipse(200, 564, 105, 13, 0, 0, 7); ctx.fill();
    ctx.translate(0, pose.y); rot(pose.lean, 200, 430);
    parts.forEach(function (part) {
      ctx.save();
      var n = part.name;
      if (n === 'head') rot(pose.head, 200, 290);
      if (n === 'arm-left') rot(pose.armL, 200 - halfWidth + 6, 318);
      if (n === 'arm-right') rot(pose.armR, 200 + halfWidth - 6, 318);
      if (n === 'leg-left' || n === 'leg-right') {
        var left = n === 'leg-left';
        ctx.translate(0, -(left ? pose.liftL : pose.liftR));
        if (pose.sit) { ctx.translate(0, -pose.y + 558); ctx.scale(1, 1 - pose.sit); ctx.translate(0, -558); }
        rot(left ? pose.legL : pose.legR, left ? 173 : 227, 425);
      }
      ctx.drawImage(part.name === 'head' && pose.mouthOpen ? part.open : part.img, 0, -24, 400, 624);
      ctx.restore();
    });
    if (pose.tears) { ctx.fillStyle = '#38BDF8'; [156, 244].forEach(function (tx) { ctx.beginPath(); ctx.ellipse(tx, 225 + pose.tears * 55, 6, 11, 0, 0, 7); ctx.fill(); }); }
    ctx.restore();
  }

  function castCharacter(member, index, library) {
    var saved = library.find(function (c) { return c.name.toLowerCase() === member.name.toLowerCase(); });
    if (saved) return saved;
    var c = root.CCCharacters.create(member.type);
    c.appearance.clothing.shirt = SHIRTS[index % SHIRTS.length];
    return c;
  }

  /* Load every picture a plan needs. */
  async function prepare(plan, options) {
    var size = renderer.size(options.ratio), shaded = options.style === '3d';
    var W = size.w, H = size.h, library = await root.CCCharacters.list();
    var backgrounds = {}, propImages = {}, sprites = {}, people = {};
    for (var i = 0; i < plan.cast.length; i++) {
      var member = plan.cast[i];
      people[member.name] = (options.people && options.people[member.name]) || castCharacter(member, i, library);
    }
    for (var s = 0; s < plan.scenes.length; s++) {
      var scene = plan.scenes[s];
      if (!backgrounds[scene.background]) backgrounds[scene.background] = await load(assets.backgroundSvg(scene.background, W, H));
      for (var p = 0; p < scene.props.length; p++) if (!propImages[scene.props[p]]) propImages[scene.props[p]] = await load(assets.objectSvg(scene.props[p]));
      for (var b = 0; b < scene.beats.length; b++) {
        for (var n = 0; n < scene.cast.length; n++) {
          var name = scene.cast[n], beat = scene.beats[b];
          var mood = expressionFor(beat, name), key = name + '|' + mood;
          if (!sprites[key]) sprites[key] = await bake(people[name], mood, shaded);
        }
      }
    }
    return { W: W, H: H, shaded: shaded, backgrounds: backgrounds, props: propImages, sprites: sprites, people: people };
  }

  function expressionFor(beat, name) {
    if (beat.subjects.indexOf(name) < 0) return 'happy';
    if (beat.action === 'crying') return 'sad';
    if (beat.action === 'laughing') return 'laughing';
    return beat.expression;
  }

  function wrap(ctx, text, max) {
    var lines = [], line = '';
    text.split(/\s+/).forEach(function (w) {
      var next = line ? line + ' ' + w : w;
      if (line && ctx.measureText(next).width > max) { lines.push(line); line = w; } else line = next;
    });
    lines.push(line);
    return lines;
  }

  function locate(plan, t) {
    var at = 0;
    for (var s = 0; s < plan.scenes.length; s++) {
      var scene = plan.scenes[s], start = at;
      for (var b = 0; b < scene.beats.length; b++) {
        var beat = scene.beats[b];
        if (t < at + beat.duration || (s === plan.scenes.length - 1 && b === scene.beats.length - 1)) {
          var len = scene.beats.reduce(function (sum, x) { return sum + x.duration; }, 0);
          return { scene: scene, index: s, beat: beat, inBeat: t - at, inScene: t - start, sceneLength: len };
        }
        at += beat.duration;
      }
    }
    return null;
  }

  var NO_MIRROR = ['school', 'shop', 'restaurant', 'classroom']; // these have writing on them
  var OUTDOOR = ['park', 'playground', 'village', 'city', 'school', 'forest', 'beach', 'market'];

  /* Which camera shot a line gets, like a film editor: start wide, then move closer to whoever speaks. */
  function shot(scene, beat, tall) {
    var i = scene.beats.indexOf(beat);
    if (beat.action === 'jumping' || beat.action === 'running' || beat.action === 'walking') return { zoom: 1, who: null };
    if (i === 0 && !beat.speaker) return { zoom: 1, who: null };
    var who = beat.subjects[0];
    // With two people on a tall screen, go close enough that the other one is not cut in half.
    if (beat.speaker) return { zoom: i % 3 === 2 ? 1.25 : tall && scene.cast.length === 2 ? 1.85 : 1.6, who: who };
    return { zoom: i % 2 ? 1.3 : 1, who: who };
  }

  /* Small moving things that make outdoor places feel alive. */
  function life(ctx, kit, t, place) {
    if (OUTDOOR.indexOf(place) < 0) return;
    var W = kit.W, H = kit.H, u = Math.min(W, H) / 720;
    ctx.strokeStyle = '#3b3550'; ctx.lineWidth = 4 * u; ctx.lineCap = 'round';
    [0, 1, 2].forEach(function (i) { // birds
      var x = ((t * 60 * u + i * 90 * u) % (W * 1.3)) - W * 0.15, y = H * 0.2 + i * 28 * u + Math.sin(t * 2 + i) * 8 * u;
      var flap = Math.sin(t * 9 + i * 2) * 9 * u;
      ctx.beginPath(); ctx.moveTo(x - 16 * u, y - flap); ctx.quadraticCurveTo(x - 6 * u, y - 4 * u, x, y); ctx.quadraticCurveTo(x + 6 * u, y - 4 * u, x + 16 * u, y - flap); ctx.stroke();
    });
    ['#F472B6', '#FACC15'].forEach(function (color, i) { // butterflies
      var x = W * (0.2 + i * 0.6) + Math.sin(t * 0.9 + i * 3) * W * 0.12, y = H * (0.6 + i * 0.05) + Math.sin(t * 2.3 + i) * 30 * u;
      var w = (4 + Math.abs(Math.sin(t * 14 + i)) * 9) * u;
      ctx.fillStyle = color;
      [-1, 1].forEach(function (s) { ctx.beginPath(); ctx.ellipse(x + s * w * 0.8, y, w, 10 * u, s * 0.4, 0, 7); ctx.fill(); });
    });
  }

  /* The user's own picture for this line: the latest one given at or before it. */
  function pictureFor(plan, kit, beat) {
    var keys = plan.beats.map(function (b) { return b.key; });
    var first = null, current = null, since = 0;
    for (var i = 0; i < plan.beats.length; i++) {
      var own = (kit.pictures || {})[keys[i]];
      first = first || own;
      if (own && own !== current) { current = own; since = i; }
      if (plan.beats[i] === beat) return current ? { image: current, turn: i - since } : null;
    }
    return first ? { image: first, turn: 0 } : null;
  }

  /* Film a still picture like a scene: wide, close-up, then a slow sideways move. */
  function still(ctx, kit, picture, progress) {
    var W = kit.W, H = kit.H, image = picture.image, turn = picture.turn % 3;
    var zoom = [1, 1.4, 1.18][turn] + 0.08 * progress;
    var scale = Math.max(W / image.width, H / image.height) * zoom;
    var w = image.width * scale, h = image.height * scale;
    var across = turn === 2 ? 0.2 + 0.6 * progress : 0.5, down = turn === 1 ? 0.25 : 0.5; // close-ups look higher, where faces are
    ctx.drawImage(image, (W - w) * across, (H - h) * down, w, h);
  }

  /* Draw the moment t (seconds). Pure drawing: the same t always gives the same picture. */
  function frame(ctx, plan, kit, t) {
    var now = locate(plan, t), W = kit.W, H = kit.H, scene = now.scene, beat = now.beat;
    var progress = Math.min(1, now.inScene / now.sceneLength);
    var unit = Math.min(W, H);
    var count = scene.cast.length, height = H > W ? H * (count > 2 ? 0.34 : 0.42) : H * 0.62;
    // In every second scene people swap sides, and a place seen before is mirrored.
    var order = now.index % 2 ? scene.cast.slice().reverse() : scene.cast;
    var seenBefore = plan.scenes.slice(0, now.index).some(function (s) { return s.background === scene.background; });
    var mirrored = seenBefore && NO_MIRROR.indexOf(scene.background) < 0;
    function placeX(i) { return W * (count === 1 ? 0.5 : count === 2 ? [0.29, 0.71][i] : [0.19, 0.5, 0.81][i]); }

    // Camera: pick a shot for this line and move in gently while it plays.
    var view = shot(scene, beat, H > W), zoom = view.zoom * (1 + (kit.shaded ? 0.07 : 0.04) * Math.min(1, now.inBeat / beat.duration));
    var at = view.who ? order.indexOf(view.who) : -1;
    var tx = at >= 0 ? placeX(at) : W / 2, ty = at >= 0 ? H * 0.86 - height * 0.62 : H * 0.6;
    // Never show anything outside the picture.
    tx = Math.min(W - W / 2 / zoom, Math.max(W / 2 / zoom, tx));
    ty = Math.min(H - H * 0.45 / zoom, Math.max(H * 0.55 / zoom, ty));

    var picture = pictureFor(plan, kit, beat);
    if (picture) still(ctx, kit, picture, Math.min(1, now.inBeat / beat.duration));
    else {
    ctx.save();
    ctx.translate(W / 2, H * 0.55); ctx.scale(zoom, zoom); ctx.translate(-tx, -ty);
    ctx.save();
    if (mirrored) { ctx.translate(W, 0); ctx.scale(-1, 1); }
    ctx.drawImage(kit.backgrounds[scene.background], 0, 0, W, H);
    ctx.restore();
    life(ctx, kit, t, scene.background);

    scene.props.forEach(function (id, i) {
      var img = kit.props[id], w = unit * (id === 'tree' || id === 'car' ? 0.34 : 0.2), h = w * img.height / img.width;
      ctx.drawImage(img, W * [0.04, 0.96, 0.7][i] - (i === 1 ? w : 0), H * 0.9 - h, w, h);
    });

    order.forEach(function (name, i) {
      var acting = beat.subjects.indexOf(name) >= 0, action = acting ? beat.action : 'idle';
      var talking = acting && beat.speaker === name;
      var x = placeX(i), y = H * 0.86;
      var clock = now.inScene + i * 0.7;
      var pose = art.pose(action, clock);
      if (talking) {
        var mouth = art.pose('talking', clock);
        pose.mouthOpen = mouth.mouthOpen;
        if (action === 'talking') { pose.armR = -20 - Math.abs(Math.sin(clock * 2.6)) * 45; pose.head = mouth.head; } // hand gesture
      }
      if (action === 'walking' || action === 'running') { // come in from the side
        var arrive = Math.min(1, now.inBeat / Math.min(beat.duration, action === 'running' ? 1.2 : 2.2));
        var from = x < W / 2 ? -height * 0.3 : W + height * 0.3;
        x = from + (x - from) * arrive;
        if (arrive >= 1) pose = art.pose(talking ? 'talking' : 'idle', clock);
      }
      var sprite = kit.sprites[name + '|' + expressionFor(beat, name)];
      drawCharacter(ctx, sprite, art.WIDTH[kit.people[name].appearance.bodyShape], pose, x, y, height);
    });
    ctx.restore();
    }

    if (kit.shaded && !picture) {
      var v = ctx.createRadialGradient(W / 2, H * 0.55, unit * 0.35, W / 2, H * 0.55, Math.max(W, H) * 0.75);
      v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(8,8,40,0.45)');
      ctx.fillStyle = v; ctx.fillRect(0, 0, W, H);
    }

    // Subtitle: only words that are said (dialogue, or a narration with a recorded voice), without names.
    if (beat.speaker || beat.voiced) {
      var size = Math.round(unit * 0.05);
      ctx.font = 'bold ' + size + 'px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      var lines = wrap(ctx, beat.text, W * 0.86).slice(0, 6);
      var lh = size * 1.45, box = lines.length * lh + size * 0.5, top = H * 0.97 - box;
      var width = Math.max.apply(null, lines.map(function (l) { return ctx.measureText(l).width; })) + size;
      ctx.fillStyle = 'rgba(8,12,28,0.72)'; ctx.beginPath(); ctx.roundRect((W - width) / 2, top, width, box, size * 0.4); ctx.fill();
      ctx.fillStyle = '#fff';
      lines.forEach(function (l, i) { ctx.fillText(l, W / 2, top + size * 0.25 + lh * (i + 0.5)); });
    }

    // Fade between scenes
    var fade = Math.max(now.index > 0 ? 1 - now.inScene / 0.35 : 0, now.index < plan.scenes.length - 1 ? 1 - (now.sceneLength - now.inScene) / 0.35 : 0);
    if (fade > 0) { ctx.fillStyle = 'rgba(0,0,0,' + Math.min(1, fade) + ')'; ctx.fillRect(0, 0, W, H); }
  }

  /* ---------- sound ---------- */

  function tone(audio, out, when, from, to, length, volume, type) {
    var o = audio.createOscillator(), g = audio.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(from, when); o.frequency.exponentialRampToValueAtTime(to, when + length);
    g.gain.setValueAtTime(volume, when); g.gain.exponentialRampToValueAtTime(0.001, when + length);
    o.connect(g); g.connect(out); o.start(when); o.stop(when + length);
  }

  // All sounds are generated here, so there are no audio files or licences to worry about.
  function schedule(audio, out, plan, buffers, options, start) {
    var at = start, sources = [];
    plan.scenes.forEach(function (scene) {
      scene.beats.forEach(function (b) {
        if (buffers[b.key]) { var src = audio.createBufferSource(); src.buffer = buffers[b.key]; src.connect(out); src.start(at + 0.15); sources.push(src); }
        if (options.effects) {
          if (b.action === 'jumping') for (var j = 0; j < 2; j++) tone(audio, out, at + 0.1 + j * 0.62, 180, 620, 0.25, 0.12, 'triangle');
          else if (b.action === 'walking' || b.action === 'running') for (var s = 0; s < 4; s++) tone(audio, out, at + s * (b.action === 'running' ? 0.24 : 0.42), 140, 60, 0.09, 0.14);
          else tone(audio, out, at + 0.02, 520, 880, 0.12, 0.06);
        }
        at += b.duration;
      });
    });
    if (options.music) {
      var notes = [262, 330, 392, 330, 294, 349, 440, 349];
      for (var t = 0, i = 0; t < plan.duration - 0.4; t += 0.45, i++) tone(audio, out, start + t, notes[i % 8], notes[i % 8], 0.42, 0.035, 'triangle');
    }
    return sources;
  }

  function formats() {
    var all = [['webm', 'video/webm;codecs=vp9,opus'], ['webm', 'video/webm;codecs=vp8,opus'], ['webm', 'video/webm'],
      ['mp4', 'video/mp4;codecs=avc1.42E01E,mp4a.40.2'], ['mp4', 'video/mp4']];
    var found = {};
    if (root.MediaRecorder) all.forEach(function (f) { if (!found[f[0]] && MediaRecorder.isTypeSupported(f[1])) found[f[0]] = f[1]; });
    return found;
  }

  /* Record the plan in real time. Resolves with a video Blob. signal cancels. */
  async function record(canvas, plan, kit, buffers, options, signal, onProgress) {
    var mime = formats()[options.format];
    if (!mime || !canvas.captureStream) throw new Error('UNSUPPORTED');
    var audio = new (root.AudioContext || root.webkitAudioContext)();
    var stream, recorder, stopped, sources = [];
    var ctx = canvas.getContext('2d');
    try {
      await audio.resume();
      var out = audio.createMediaStreamDestination();
      // A silent source keeps the audio track running for the whole video.
      var silent = audio.createOscillator(), mute = audio.createGain(); mute.gain.value = 0; silent.connect(mute); mute.connect(out); silent.start();
      plan.beats.forEach(function (b) { b.voiced = !!buffers[b.key]; });
      frame(ctx, plan, kit, 0);
      stream = canvas.captureStream(30);
      out.stream.getAudioTracks().forEach(function (t) { stream.addTrack(t); });
      recorder = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 4000000 });
      var chunks = [];
      recorder.ondataavailable = function (e) { if (e.data.size) chunks.push(e.data); };
      stopped = new Promise(function (resolve, reject) { recorder.onstop = resolve; recorder.onerror = function (e) { reject(e.error || new Error('Recording failed')); }; });
      recorder.start(500);
      var start = audio.currentTime + 0.1;
      sources = schedule(audio, out, plan, buffers, options, start);
      await new Promise(function (resolve, reject) {
        var timer = setInterval(function () {
          var t = audio.currentTime - start;
          if (signal.aborted) { clearInterval(timer); reject(new Error('CANCELLED')); return; }
          if (document.hidden) { clearInterval(timer); reject(new Error('HIDDEN')); return; }
          frame(ctx, plan, kit, Math.max(0, Math.min(t, plan.duration - 0.001)));
          onProgress(Math.min(1, Math.max(0, t / plan.duration)));
          if (t >= plan.duration) { clearInterval(timer); resolve(); }
        }, 1000 / 30);
      });
      recorder.stop();
      await stopped;
      return new Blob(chunks, { type: mime.split(';')[0] });
    } finally {
      if (recorder && recorder.state !== 'inactive') recorder.stop();
      sources.forEach(function (s) { try { s.stop(); } catch (e) { /* already finished */ } });
      if (stream) stream.getTracks().forEach(function (t) { t.stop(); });
      audio.close();
    }
  }

  root.CCVideo = { prepare: prepare, frame: frame, record: record, formats: formats };
})(window);
