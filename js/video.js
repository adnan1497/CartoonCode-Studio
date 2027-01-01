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
    return { W: W, H: H, subtitles: !!options.subtitles, animals: !!options.animals, shaded: shaded, backgrounds: backgrounds, props: propImages, sprites: sprites, people: people };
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
  function shot(scene, beat) {
    var i = scene.beats.indexOf(beat);
    if (beat.action === 'jumping' || beat.action === 'running' || beat.action === 'walking') return { zoom: 1, who: null };
    // Two or more people always stay in the frame together.
    if (scene.cast.length > 1) return { zoom: sitTogether(scene) ? 1.22 : 1.08, who: null };
    if (i === 0 && !beat.speaker) return { zoom: 1, who: null };
    var who = beat.subjects[0];
    if (beat.speaker) return { zoom: i % 3 === 2 ? 1.25 : 1.6, who: who };
    return { zoom: i % 2 ? 1.3 : 1, who: who };
  }

  /* People talking in a scene sit side by side, unless somebody has to walk, run or jump there. */
  function sitTogether(scene) {
    return scene.cast.length > 1 && !scene.beats.some(function (b) { return b.action === 'jumping' || b.action === 'running' || b.action === 'walking'; });
  }

  function bench(ctx, W, seat, floor, height) {
    var left = W * 0.08, width = W * 0.84, thick = height * 0.045;
    ctx.fillStyle = '#6b4123';
    [0.04, 0.48, 0.92].forEach(function (p) { ctx.fillRect(left + width * p, seat, width * 0.04, floor - seat); });
    ctx.fillStyle = '#8a5a33';
    [seat - height * 0.2, seat - height * 0.11].forEach(function (y) { ctx.beginPath(); ctx.roundRect(left, y, width, thick, thick / 2); ctx.fill(); });
    ctx.fillStyle = '#a8713f'; ctx.strokeStyle = '#3f2614'; ctx.lineWidth = Math.max(2, height * 0.006);
    ctx.beginPath(); ctx.roundRect(left, seat - thick * 0.4, width, thick * 1.5, thick / 2); ctx.fill(); ctx.stroke();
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
      if (plan.beats[i] === beat) return current ? { image: current.image, mouths: current.mouths, turn: i - since } : null;
    }
    return first ? { image: first.image, mouths: first.mouths, turn: 0 } : null;
  }

  /* Move the mouth of a character in a still picture. spot = {x, y, w, a}: lip line centre and width as
     fractions of the picture, and the tilt of the mouth. The chin is pushed down and the gap is painted as an
     open mouth. Drawn in the picture's own pixels, so call it with the same transform as the picture. */
  function mouth(ctx, image, spot, open) {
    var iw = image.width, ih = image.height;
    var mw = spot.w * iw, mx = spot.x * iw, my = spot.y * ih, tilt = spot.a || 0;
    var drop = open * mw * 0.34, tall = mw * 0.9, half = mw * 0.5, strips = 32, step = half * 2 / strips;
    if (drop < 0.6) return;
    function gap(u) { return drop * Math.pow(Math.max(0, 1 - u * u), 0.8); } // u runs from -1 to 1 across the mouth
    var bx = Math.max(0, mx - mw * 1.2), by = Math.max(0, my - mw * 1.2);
    var bw = Math.min(iw - bx, mw * 2.4), bh = Math.min(ih - by, mw * 2.4);
    ctx.save();
    ctx.translate(mx, my); ctx.rotate(tilt);
    for (var i = 0; i < strips; i++) {
      var left = -half + i * step, d = gap((i + 0.5) / strips * 2 - 1);
      ctx.save();
      ctx.beginPath(); ctx.rect(left, d, step + 0.7, tall - d); ctx.clip();
      ctx.translate(0, d); ctx.scale(1, (tall - d) / tall);
      ctx.rotate(-tilt); ctx.translate(-mx, -my);
      ctx.drawImage(image, bx, by, bw, bh, bx, by, bw, bh);
      ctx.restore();
    }
    ctx.beginPath();
    for (var k = 0; k <= strips; k++) ctx.lineTo(-half + k * step, 0);
    for (var j = strips; j >= 0; j--) ctx.lineTo(-half + j * step, gap(j / strips * 2 - 1) + 0.5);
    ctx.closePath();
    ctx.fillStyle = '#3d1016'; ctx.fill();
    ctx.lineWidth = Math.max(1, mw * 0.03); ctx.lineJoin = 'round'; ctx.strokeStyle = 'rgba(90,30,30,0.55)'; ctx.stroke();
    ctx.clip();
    ctx.fillStyle = 'rgba(244,236,228,0.9)'; ctx.fillRect(-half, 0, mw, drop * 0.22); // teeth
    ctx.fillStyle = '#b04a54'; ctx.beginPath(); ctx.ellipse(0, drop * 1.05, half * 0.55, drop * 0.35, 0, 0, 7); ctx.fill(); // tongue
    ctx.restore();
  }

  /* How far the mouth is open now: follows the loudness of the recorded voice, or flaps if there is none. */
  function openness(kit, beat, inBeat) {
    if (!beat.speaker) return 0;
    if (kit.live) return kit.live.speaking ? Math.abs(Math.sin(kit.live.clock * 13)) * (0.65 + 0.35 * Math.sin(kit.live.clock * 3.7)) : 0;
    var levels = (kit.levels || {})[beat.key];
    if (levels) {
      var v = levels[Math.floor((inBeat - 0.15) * 30)] || 0;
      return v < 0.1 ? 0 : Math.min(1, v);
    }
    var talk = Math.min(beat.duration - 0.3, 0.5 + beat.text.split(/\s+/).length * 0.4);
    if (inBeat < 0.15 || inBeat > talk) return 0;
    return Math.abs(Math.sin(inBeat * 13)) * (0.65 + 0.35 * Math.sin(inBeat * 3.7));
  }

  /* Loudness of a voice clip, 30 values per second, scaled to 0..1. */
  function levels(buffer) {
    var data = buffer.getChannelData(0), size = Math.round(buffer.sampleRate / 30), out = [], peak = 0.001;
    for (var at = 0; at < data.length; at += size) {
      var sum = 0, end = Math.min(data.length, at + size);
      for (var i = at; i < end; i++) sum += data[i] * data[i];
      var v = Math.sqrt(sum / (end - at)); out.push(v); peak = Math.max(peak, v);
    }
    return out.map(function (v) { return Math.min(1, v / (peak * 0.7)); });
  }

  /* Film a still picture like a scene: wide, close-up, then a slow sideways move. */
  function still(ctx, kit, picture, progress, beat, inBeat) {
    var W = kit.W, H = kit.H, image = picture.image, turn = picture.turn % 3;
    var spot = beat.speaker && (picture.mouths || {})[beat.speaker];
    // A picture with two talking people stays wide, so that both are seen together.
    var pair = Object.keys(picture.mouths || {}).length > 1;
    if (pair) turn = 0;
    var zoom = (spot ? [1, 1.7, 1.3] : [1, 1.4, 1.18])[turn] + (pair ? 0.04 : 0.08) * progress;
    var scale = Math.max(W / image.width, H / image.height) * zoom;
    var w = image.width * scale, h = image.height * scale;
    var across = turn === 2 ? 0.2 + 0.6 * progress : 0.5, down = turn === 1 ? 0.25 : 0.5; // close-ups look higher, where faces are
    var x = (W - w) * across, y = (H - h) * down;
    if (spot && turn) { // move the camera to whoever is speaking, without leaving the picture
      x = Math.min(0, Math.max(W - w, W * 0.5 - spot.x * w));
      y = Math.min(0, Math.max(H - h, H * 0.45 - spot.y * h));
    }
    ctx.save();
    ctx.translate(x, y); ctx.scale(scale, scale);
    ctx.drawImage(image, 0, 0);
    if (spot) mouth(ctx, image, spot, openness(kit, beat, inBeat));
    ctx.restore();
  }

  /* Close the eyes for a moment every few seconds. eyes = {points: [{x, y}], r, colors} in fractions of the picture. */
  function blink(ctx, image, eyes, t, offset) {
    var phase = (t + offset) % 3.4;
    if (!eyes || phase > 0.16) return;
    var r = eyes.r * image.width;
    eyes.points.forEach(function (p, i) {
      var x = p.x * image.width, y = p.y * image.height;
      ctx.fillStyle = eyes.colors[i];
      ctx.beginPath(); ctx.ellipse(x, y, r * 1.15, r * 0.9, 0, 0, 7); ctx.fill();
      ctx.strokeStyle = '#2a1a14'; ctx.lineWidth = Math.max(1, r * 0.22); ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(x - r, y); ctx.quadraticCurveTo(x, y + r * 0.55, x + r, y); ctx.stroke();
    });
  }

  /* ---------- moving arms and legs of a cut-out picture ----------
     limbs = {armL: {a, b}, ...}: a is the shoulder or hip, b the hand or foot, as fractions of the picture.
     Each limb is lifted off into its own layer, which then turns around its joint like a paper puppet. */
  function layers(image, limbs) {
    var W = image.width, H = image.height;
    function sheet() { var c = document.createElement('canvas'); c.width = W; c.height = H; return c; }
    var names = Object.keys(limbs), bones = {};
    names.forEach(function (n) {
      var l = limbs[n];
      bones[n] = { ax: l.a.x * W, ay: l.a.y * H, dx: (l.b.x - l.a.x) * W, dy: (l.b.y - l.a.y) * H, leg: n.indexOf('leg') === 0 };
    });
    names.forEach(function (n) {
      var bone = bones[n];
      bone.radius = Math.hypot(bone.dx, bone.dy) * (bone.leg ? 0.17 : 0.13);
      if (bone.leg) names.forEach(function (m) { // do not take the other leg with it
        var o = bones[m];
        if (m !== n && o.leg) bone.radius = Math.min(bone.radius, Math.hypot(o.ax + o.dx - bone.ax - bone.dx, o.ay + o.dy - bone.ay - bone.dy) * 0.5);
      });
    });
    function shape(ctx, bone, from) { // a rounded strip along the limb, wider around the hand or foot
      ctx.strokeStyle = ctx.fillStyle = '#000'; ctx.lineCap = 'round'; ctx.lineWidth = bone.radius * 2;
      ctx.beginPath(); ctx.moveTo(bone.ax + bone.dx * from, bone.ay + bone.dy * from); ctx.lineTo(bone.ax + bone.dx * 1.08, bone.ay + bone.dy * 1.08); ctx.stroke();
      ctx.beginPath(); ctx.arc(bone.ax + bone.dx * 1.12, bone.ay + bone.dy * 1.12, bone.radius * 1.35, 0, 7); ctx.fill();
    }
    var base = sheet(), bctx = base.getContext('2d');
    bctx.drawImage(image, 0, 0);
    var parts = names.map(function (n) {
      var bone = bones[n], mask = sheet(), part = sheet(), p = part.getContext('2d');
      shape(mask.getContext('2d'), bone, 0.02);
      p.drawImage(image, 0, 0); p.globalCompositeOperation = 'destination-in'; p.drawImage(mask, 0, 0);
      bctx.globalCompositeOperation = 'destination-out'; shape(bctx, bone, bone.radius * 1.8 / Math.hypot(bone.dx, bone.dy)); // the joint stays on the body
      // Keep only the box around the limb: much less to draw on every frame.
      var tx = bone.ax + bone.dx * 1.12, ty = bone.ay + bone.dy * 1.12, m = bone.radius * 1.4;
      var ox = Math.max(0, Math.floor(Math.min(bone.ax, tx) - m)), oy = Math.max(0, Math.floor(Math.min(bone.ay, ty) - m));
      var small = document.createElement('canvas');
      small.width = Math.max(1, Math.min(W - ox, Math.ceil(Math.abs(tx - bone.ax) + m * 2))); small.height = Math.max(1, Math.min(H - oy, Math.ceil(Math.abs(ty - bone.ay) + m * 2)));
      small.getContext('2d').drawImage(part, -ox, -oy);
      return { name: n, leg: bone.leg, x: bone.ax, y: bone.ay, ox: ox, oy: oy, canvas: small };
    });
    var pad = Math.round(W * 0.35), out = document.createElement('canvas'); out.width = W + pad * 2; out.height = H;
    return { base: base, parts: parts, pad: pad, out: out };
  }

  function bend(c, angles) {
    var set = c.layers || (c.layers = layers(c.image, c.limbs)), ctx = set.out.getContext('2d');
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, set.out.width, set.out.height);
    function limb(part) {
      ctx.save();
      ctx.translate(set.pad + part.x, part.y); ctx.rotate(angles[part.name] || 0); ctx.translate(-part.x, -part.y);
      ctx.drawImage(part.canvas, part.ox, part.oy);
      ctx.restore();
    }
    set.parts.filter(function (p) { return p.leg; }).forEach(limb); // legs go behind the body, arms in front
    ctx.drawImage(set.base, set.pad, 0);
    set.parts.filter(function (p) { return !p.leg; }).forEach(limb);
    return { canvas: set.out, pad: set.pad };
  }

  /* ---------- hens, ducks and chicks ---------- */
  function bird(ctx, kind, x, y, size, t, facing) {
    var chick = kind === 'chick', duck = kind === 'duck';
    var body = chick ? '#FACC15' : duck ? '#F8FAFC' : '#B45309', dark = chick ? '#EAB308' : duck ? '#CBD5E1' : '#7C2D12';
    var peck = Math.max(0, Math.sin(t * 4.5)) * (Math.sin(t * 0.9) > -0.2 ? 1 : 0); // head goes down to eat
    ctx.save(); ctx.translate(x, y); ctx.scale(facing * size / 100, size / 100);
    ctx.fillStyle = 'rgba(0,0,0,0.2)'; ctx.beginPath(); ctx.ellipse(0, 0, 40, 6, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = '#F59E0B'; ctx.lineWidth = 4; ctx.lineCap = 'round';
    [-10, 10].forEach(function (lx, i) { var step = Math.sin(t * 5 + i * 3) * 3; ctx.beginPath(); ctx.moveTo(lx, -20); ctx.lineTo(lx + step, -1); ctx.lineTo(lx + step + 8, -1); ctx.stroke(); });
    ctx.lineWidth = 2.5; ctx.strokeStyle = '#3f2614';
    function blob(color, cx, cy, rx, ry, turn) { ctx.fillStyle = color; ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, turn || 0, 0, 7); ctx.fill(); ctx.stroke(); }
    if (!chick) { ctx.fillStyle = dark; ctx.beginPath(); ctx.moveTo(-28, -38); ctx.quadraticCurveTo(-56, -70, -46, -30); ctx.closePath(); ctx.fill(); ctx.stroke(); }
    blob(body, 0, -36, 36, 22, -0.1);
    blob(dark, -6, -36, 20, 12, 0.15);
    ctx.translate(20, -44); ctx.rotate(peck * 1.25);
    blob(body, 8, -14, 9, 20, 0.45);
    blob(body, 17, -30, 13, 12);
    if (!chick && !duck) blob('#DC2626', 16, -43, 8, 5);
    ctx.fillStyle = '#F59E0B'; ctx.beginPath();
    if (duck) ctx.ellipse(33, -27, 10, 4.5, 0.1, 0, 7); else { ctx.moveTo(28, -34); ctx.lineTo(42, -29); ctx.lineTo(28, -25); ctx.closePath(); }
    ctx.fill();
    ctx.fillStyle = '#111'; ctx.beginPath(); ctx.arc(20, -33, 2.5, 0, 7); ctx.fill();
    ctx.restore();
  }

  function flock(ctx, kit, t) {
    var W = kit.W, H = kit.H, size = Math.min(W, H) * 0.17;
    [['duck', 0.12, 0.965, 1], ['hen', 0.34, 0.985, 1], ['chick', 0.47, 0.955, -1], ['hen', 0.66, 0.975, -1], ['chick', 0.78, 0.99, 1], ['duck', 0.9, 0.96, -1]].forEach(function (b, i) {
      var wander = Math.sin(t * 0.55 + i * 1.7) * W * 0.03;
      bird(ctx, b[0], W * b[1] + wander, H * b[2], size * (b[0] === 'chick' ? 0.55 : 1), t + i * 0.83, b[3]);
    });
  }

  /* Puppet film: your background, your cut-out characters, all in one frame, talking to each other. */
  function puppet(ctx, plan, kit, t, now) {
    var W = kit.W, H = kit.H, set = kit.puppet, beat = now.beat, count = set.chars.length;
    var zoom = 1 + 0.07 * Math.min(1, t / plan.duration);
    var clock = kit.live ? kit.live.clock : t; // in live play the story clock can wait for a voice; movement must not
    ctx.save();
    ctx.translate(W / 2, H * 0.65); ctx.scale(zoom, zoom); ctx.translate(-W / 2, -H * 0.65);
    var cover = Math.max(W / set.background.width, H / set.background.height);
    var bw = set.background.width * cover, bh = set.background.height * cover;
    ctx.drawImage(set.background, (W - bw) / 2, (H - bh) / 2, bw, bh);
    // One height for everyone, small enough that the widest picture still fits its place.
    var tallness = Math.min.apply(null, set.chars.map(function (c) { return W * (count > 2 ? 0.34 : 0.48) * c.image.height / c.image.width; }).concat(H * (H > W ? 0.58 : 0.8)));
    set.chars.forEach(function (c, i) {
      var x = W * (count === 1 ? 0.5 : count === 2 ? [0.28, 0.72][i] : [0.19, 0.5, 0.81][i]), y = H * 0.93;
      var k = tallness / c.image.height;
      var w = c.image.width * k, h = c.image.height * k;
      var talking = beat.speaker === c.name, open = talking ? openness(kit, beat, now.inBeat) : 0;
      // Walking or running into the picture
      var walking = (beat.action === 'walking' || beat.action === 'running') && beat.subjects.indexOf(c.name) >= 0;
      var arrive = walking ? Math.min(1, now.inBeat / Math.min(beat.duration, beat.action === 'running' ? 1.2 : 2.2)) : 1;
      var home = x;
      if (arrive < 1) { var from = home < W / 2 ? -W * 0.25 : W * 1.25; x = from + (home - from) * arrive; }
      var step = arrive < 1 ? Math.sin(clock * (beat.action === 'running' ? 13 : 8)) : 0;
      var side = home < W / 2 ? 1 : home > W / 2 ? -1 : 0;
      var breathe = 1 + 0.006 * Math.sin(clock * 2.2 + i * 2);
      var sway = talking ? Math.sin(clock * 3.1) * 0.016 + side * 0.012 : Math.sin(clock * 1.1 + i * 2) * 0.004;
      ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.beginPath(); ctx.ellipse(x, y, w * 0.38, h * 0.018, 0, 0, 7); ctx.fill();
      ctx.save();
      ctx.translate(x, y); ctx.rotate(sway); ctx.translate(0, -open * h * 0.006 - Math.abs(step) * h * 0.012);
      ctx.scale((c.flip ? -1 : 1) * k, k * breathe); ctx.translate(-c.image.width / 2, -c.image.height);
      if (c.limbs) {
        var angles = {}, toward = (side || 1) * (c.flip ? -1 : 1); // which side of the picture faces the other person
        Object.keys(c.limbs).forEach(function (n) {
          var l = c.limbs[n], out = l.a.x > 0.5 ? -1 : 1; // turning this way lifts the limb away from the body
          if (n.indexOf('leg') === 0) angles[n] = step * 0.28 * (l.a.x > 0.5 ? 1 : -1);
          else if (arrive < 1) angles[n] = step * 0.25;
          else if (talking && (l.a.x - 0.5) * toward > 0) angles[n] = out * (0.35 + 0.4 * Math.abs(Math.sin(clock * 2.4)));
          else angles[n] = out * 0.04 * (1 + Math.sin(clock * 1.6 + i));
        });
        var pose = bend(c, angles);
        ctx.drawImage(pose.canvas, -pose.pad, 0);
      } else ctx.drawImage(c.image, 0, 0);
      var spot = (c.mouths || {})[c.name];
      if (spot && open) mouth(ctx, c.image, spot, open);
      blink(ctx, c.image, c.eyes, clock, i * 1.3);
      ctx.restore();
    });
    if (kit.animals) flock(ctx, kit, clock);
    ctx.restore();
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
    var seated = sitTogether(scene);
    function placeX(i) { return W * (count === 1 ? 0.5 : count === 2 ? (seated ? [0.32, 0.68] : [0.29, 0.71])[i] : [0.19, 0.5, 0.81][i]); }

    // Camera: pick a shot for this line and move in gently while it plays.
    var view = shot(scene, beat), zoom = view.zoom * (1 + (kit.shaded ? 0.07 : 0.04) * Math.min(1, now.inBeat / beat.duration));
    var at = view.who ? order.indexOf(view.who) : -1;
    var tx = at >= 0 ? placeX(at) : W / 2, ty = at >= 0 ? H * 0.86 - height * 0.62 : seated ? H * 0.86 - height * 0.48 : H * 0.6;
    // Never show anything outside the picture.
    tx = Math.min(W - W / 2 / zoom, Math.max(W / 2 / zoom, tx));
    ty = Math.min(H - H * 0.45 / zoom, Math.max(H * 0.55 / zoom, ty));

    var picture = kit.puppet ? true : pictureFor(plan, kit, beat);
    if (kit.puppet) puppet(ctx, plan, kit, t, now);
    else if (picture) still(ctx, kit, picture, Math.min(1, now.inBeat / beat.duration), beat, now.inBeat);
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

    if (seated) bench(ctx, W, H * 0.86 - 133 * (1 - art.pose('sitting', 0).sit) * height / 624, H * 0.86, height);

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
      if (seated) { // sit, and turn a little towards each other
        var sitting = art.pose('sitting', clock), side = i === 0 ? 1 : i === count - 1 ? -1 : 0;
        pose.sit = sitting.sit; pose.y += sitting.y; pose.legL = sitting.legL; pose.legR = sitting.legR;
        pose.head += side * 8; pose.lean += side * 3;
        if (talking && action === 'talking' && side < 0) { pose.armL = -pose.armR; pose.armR = 0; } // gesture towards the other person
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
    if (kit.subtitles && (beat.speaker || beat.voiced)) {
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

  root.CCVideo = { prepare: prepare, frame: frame, record: record, formats: formats, mouth: mouth, levels: levels, blink: blink, bend: bend };
})(window);
