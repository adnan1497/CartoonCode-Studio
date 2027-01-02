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
      if (!backgrounds[scene.background]) backgrounds[scene.background] = await load(assets.backgroundSvg(scene.background === 'duo' ? 'bedroom' : scene.background, W, H));
      for (var p = 0; p < scene.props.length; p++) if (!propImages[scene.props[p]]) propImages[scene.props[p]] = await load(assets.objectSvg(scene.props[p]));
      for (var b = 0; b < scene.beats.length; b++) {
        for (var n = 0; n < scene.cast.length; n++) {
          var name = scene.cast[n], beat = scene.beats[b];
          var mood = expressionFor(beat, name), key = name + '|' + mood;
          if (!sprites[key]) sprites[key] = await bake(people[name], mood, shaded);
        }
      }
    }
    var cast = options.style === 'cast' && root.CCCast ? await root.CCCast.prepare(plan, options) : null;
    return { cast: cast, W: W, H: H, village: options.style === 'village', subtitles: !!options.subtitles, animals: !!options.animals, shaded: shaded, backgrounds: backgrounds, props: propImages, sprites: sprites, people: people };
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
      if (plan.beats[i] === beat) return current ? { image: current.image, frames: current.frames, mouths: current.mouths, turn: i - since } : null;
    }
    return first ? { image: first.image, frames: first.frames, mouths: first.mouths, turn: 0 } : null;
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
    var frames = picture.frames || [], posing = frames.length > 1;
    if (posing && beat.speaker) {
      // Two pictures: closed and open mouth, following the voice. More: the poses take turns while talking.
      var open = openness(kit, beat, inBeat);
      if (frames.length === 2) image = frames[open > 0.28 ? 1 : 0];
      else if (open > 0 || inBeat < beat.duration - 0.5) image = frames[Math.floor(inBeat / 0.55) % frames.length];
      else image = frames[0];
    }
    var pair = posing || Object.keys(picture.mouths || {}).length > 1;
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
  /* Where an arm lay against the body, cutting it off leaves a hole. Paint the hole with the colour of
     the clothes right beside it. Where there is a clear gap between arm and body, nothing is painted. */
  function heal(original, base, bone, from) {
    var W = original.width, H = original.height;
    var src = original.getContext('2d').getImageData(0, 0, W, H).data;
    var bctx = base.getContext('2d'), out = bctx.getImageData(0, 0, W, H), d = out.data;
    var len = Math.hypot(bone.dx, bone.dy) || 1, ux = bone.dx / len, uy = bone.dy / len;
    var nx = -uy, ny = ux;
    if (nx * (W / 2 - (bone.ax + bone.dx / 2)) < 0) { nx = -nx; ny = -ny; } // point towards the middle of the body
    var wide = bone.radius * 1.22;
    function solid(x, y) { x = Math.round(x); y = Math.round(y); return x >= 0 && y >= 0 && x < W && y < H && src[(y * W + x) * 4 + 3] > 200; }
    // The first pixel past the cut strip on one side, if the picture is unbroken all the way there.
    function beside(cx, cy, side, reach) {
      for (var t = 0; t <= reach; t += 2) if (!solid(cx + nx * side * t, cy + ny * side * t)) return null;
      var x = Math.round(cx + nx * side * reach), y = Math.round(cy + ny * side * reach);
      return solid(x, y) ? (y * W + x) * 4 : null;
    }
    var x0 = Math.max(0, Math.floor(Math.min(bone.ax, bone.ax + bone.dx * 1.2) - wide)), x1 = Math.min(W - 1, Math.ceil(Math.max(bone.ax, bone.ax + bone.dx * 1.2) + wide));
    var y0 = Math.max(0, Math.floor(Math.min(bone.ay, bone.ay + bone.dy * 1.2) - wide)), y1 = Math.min(H - 1, Math.ceil(Math.max(bone.ay, bone.ay + bone.dy * 1.2) + wide));
    for (var y = y0; y <= y1; y++) for (var x = x0; x <= x1; x++) {
      var i = (y * W + x) * 4;
      if (d[i + 3] > 250 || !src[i + 3]) continue;
      var u = ((x - bone.ax) * ux + (y - bone.ay) * uy) / len;
      if (u < from * 0.4 || u > 1.35) continue;
      var across = (x - bone.ax) * nx + (y - bone.ay) * ny, strip = u > 0.98 ? wide : bone.radius;
      if (Math.abs(across) > strip + 2) continue;
      var cx = bone.ax + bone.dx * u, cy = bone.ay + bone.dy * u, reach = strip + 4;
      var inner = beside(cx, cy, 1, reach);
      if (inner === null) continue; // open space between arm and body: leave it open
      if (across < -bone.radius * 0.6 && beside(cx, cy, -1, reach) === null) continue; // this part is outside the body
      d[i] = src[inner]; d[i + 1] = src[inner + 1]; d[i + 2] = src[inner + 2]; d[i + 3] = src[i + 3];
    }
    bctx.putImageData(out, 0, 0);
  }

  /* Legs inside one lungi or saree cannot be pulled apart without tearing the cloth. */
  function joined(image, a, b) {
    var W = image.width, H = image.height, data = image.getContext('2d').getImageData(0, 0, W, H).data, hit = 0;
    [0.25, 0.4, 0.55].forEach(function (t) {
      var y = Math.round(a.ay + a.dy * t), left = a.ax + a.dx * t, right = b.ax + b.dx * t, full = true;
      for (var k = 0; k <= 8; k++) { var x = Math.round(left + (right - left) * k / 8); if (!(data[(y * W + x) * 4 + 3] > 200)) full = false; }
      if (full) hit++;
    });
    return hit >= 2;
  }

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
      ctx.beginPath(); ctx.arc(bone.ax + bone.dx * 1.12, bone.ay + bone.dy * 1.12, bone.radius * 1.22, 0, 7); ctx.fill();
    }
    var original = sheet(); original.getContext('2d').drawImage(image, 0, 0);
    var legs = names.filter(function (n) { return bones[n].leg; });
    if (legs.length === 2 && joined(original, bones[legs[0]], bones[legs[1]])) names = names.filter(function (n) { return !bones[n].leg; });
    var base = sheet(), bctx = base.getContext('2d');
    bctx.drawImage(image, 0, 0);
    var parts = names.map(function (n) {
      var bone = bones[n], mask = sheet(), part = sheet(), p = part.getContext('2d');
      shape(mask.getContext('2d'), bone, 0.02);
      p.drawImage(image, 0, 0); p.globalCompositeOperation = 'destination-in'; p.drawImage(mask, 0, 0);
      var from = bone.radius * 1.8 / Math.hypot(bone.dx, bone.dy);
      bctx.globalCompositeOperation = 'destination-out'; shape(bctx, bone, from); // the joint stays on the body
      bctx.globalCompositeOperation = 'source-over';
      if (!bone.leg) heal(original, base, bone, from);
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

  /* ---------- village cartoon: grown-up people who walk, sit, turn, cook and go to market ---------- */

  var INK = '#2b1d1a';
  function oval(ctx, x, y, rx, ry, fill, turn) { ctx.beginPath(); ctx.ellipse(x, y, rx, ry, turn || 0, 0, 7); ctx.fillStyle = fill; ctx.fill(); ctx.stroke(); }
  function poly(ctx, pts, fill) { ctx.beginPath(); pts.forEach(function (p) { ctx.lineTo(p[0], p[1]); }); ctx.closePath(); ctx.fillStyle = fill; ctx.fill(); ctx.stroke(); }
  function tube(ctx, pts, width, color) { // a rounded limb with an outline
    ctx.save(); ctx.lineCap = ctx.lineJoin = 'round';
    ctx.beginPath(); pts.forEach(function (p) { ctx.lineTo(p[0], p[1]); });
    ctx.strokeStyle = INK; ctx.lineWidth = width + 14; ctx.stroke();
    ctx.strokeStyle = color; ctx.lineWidth = width; ctx.stroke();
    ctx.restore();
  }
  function end(from, angle, length) { return [from[0] + Math.sin(angle) * length, from[1] + Math.cos(angle) * length]; } // angle 0 points down

  var CLOTHES = [
    { man: { skin: '#d99a6c', shirt: '#3d8bd4', lungi: '#8c2f45', check: '#d9a441' }, woman: { skin: '#eab48a', saree: '#d8323c', border: '#1f1a24', blouse: '#2a2230' } },
    { man: { skin: '#c98a5e', shirt: '#e8a32c', lungi: '#2f6b52', check: '#cfe3c0' }, woman: { skin: '#d99a6c', saree: '#0f8a8a', border: '#f2c14e', blouse: '#7a2150' } }
  ];

  /* One person, 1000 units tall, feet at (0, 0).
     p = {woman, colors, view: front|back|left|right, sit, walk: phase or null, armL, armR, talk, mood, blink, stir} */
  function person(ctx, p) {
    var c = p.colors, dir = p.view === 'left' ? -1 : p.view === 'right' ? 1 : 0, back = p.view === 'back';
    var walking = p.walk != null, s = walking ? Math.sin(p.walk) : 0;
    var hip = p.sit ? -215 : -440 - (walking ? Math.abs(Math.cos(p.walk)) * 14 : 0), shoulder = hip - 250, neck = shoulder - 40, headY = neck - 105;
    var narrow = dir ? 0.86 : 1;
    ctx.lineWidth = 7; ctx.strokeStyle = INK; ctx.lineJoin = ctx.lineCap = 'round';
    ctx.save(); ctx.fillStyle = 'rgba(0,0,0,0.22)'; ctx.beginPath(); ctx.ellipse(0, 4, p.sit ? 190 : 140, 22, 0, 0, 7); ctx.fill(); ctx.restore();
    if (p.sit) { oval(ctx, 0, -95, 130, 38, '#a8713f'); poly(ctx, [[-110, -95], [-95, -5], [-55, -5], [-60, -90]], '#7c5130'); poly(ctx, [[110, -95], [95, -5], [55, -5], [60, -90]], '#7c5130'); }

    function foot(side) {
      var swing = walking ? s * side : 0;
      var x = side * 55 + swing * (dir ? 85 * dir : 30), lift = walking ? Math.max(0, Math.cos(p.walk) * side) * 45 : 0;
      if (p.sit) x = side * 95 + dir * 150;
      tube(ctx, [[side * 42, p.sit ? -120 : hip + 200], [x, -30 - lift]], 44, c.skin);
      oval(ctx, x + dir * 22, -18 - lift, dir ? 48 : 36, 20, p.woman ? '#8a2b3c' : '#4a342a');
    }
    function arm(side) {
      var a = side < 0 ? p.armL : p.armR;
      var from = [side * (p.woman ? 78 : 92) * narrow, shoulder + 22];
      var elbow = end(from, side * a.upper, 145), hand = end(elbow, side * a.fore, 135);
      tube(ctx, [from, elbow, hand], 40, c.skin);
      tube(ctx, [from, [from[0] + (elbow[0] - from[0]) * 0.75, from[1] + (elbow[1] - from[1]) * 0.75]], 54, p.woman ? c.blouse : c.shirt);
      oval(ctx, hand[0], hand[1], 25, 27, c.skin);
      if (p.woman) tube(ctx, [end(elbow, side * a.fore, 100), end(elbow, side * a.fore, 112)], 42, '#c81e3a');
      return hand;
    }

    // The arm on the far side is behind the body.
    var farSide = dir ? dir : 0, hand = null;
    if (farSide) arm(farSide);
    if (p.woman && back) oval(ctx, 0, headY + 10, 128, 122, '#1c1418');
    foot(-1); foot(1);

    if (p.woman) { // saree from the waist to the feet
      if (p.sit) poly(ctx, [[-90, hip - 10], [90, hip - 10], [150 + dir * 110, -120], [120 + dir * 130, -50], [-120 + dir * 130, -50], [-150 + dir * 110, -120]], c.saree);
      else poly(ctx, [[-78 * narrow, hip - 20], [78 * narrow, hip - 20], [120 + s * 22, -55], [40, -40], [-40, -50], [-120 + s * 22, -55]], c.saree);
      ctx.save(); ctx.strokeStyle = c.border; ctx.lineWidth = 22; ctx.beginPath();
      if (p.sit) { ctx.moveTo(-120 + dir * 130, -62); ctx.lineTo(120 + dir * 130, -62); } else { ctx.moveTo(-110 + s * 22, -66); ctx.quadraticCurveTo(0, -38, 110 + s * 22, -66); }
      ctx.stroke();
      ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(0,0,0,0.25)';
      if (!p.sit) [-30, 0, 30].forEach(function (x) { ctx.beginPath(); ctx.moveTo(x * 0.6, hip + 10); ctx.lineTo(x * 1.6 + s * 14, -75); ctx.stroke(); });
      ctx.restore();
      poly(ctx, [[-72 * narrow, hip], [-84 * narrow, shoulder + 20], [-40, shoulder - 12], [40, shoulder - 12], [84 * narrow, shoulder + 20], [72 * narrow, hip]], c.blouse);
      var over = back ? -1 : 1; // the loose end of the saree over one shoulder
      poly(ctx, [[-76 * narrow * over, hip - 4], [30 * over, shoulder - 12], [82 * narrow * over, shoulder + 12], [10 * over, hip + 4]], c.saree);
      ctx.save(); ctx.strokeStyle = c.border; ctx.lineWidth = 14; ctx.beginPath(); ctx.moveTo(-70 * narrow * over, hip - 6); ctx.lineTo(34 * over, shoulder - 8); ctx.stroke(); ctx.restore();
    } else {
      var hem = p.sit ? null : [[-105 + s * 30, -75], [0, -90 + Math.abs(s) * 14], [105 + s * 30, -75]];
      if (p.sit) poly(ctx, [[-85, hip - 10], [85, hip - 10], [140 + dir * 120, -140], [110 + dir * 140, -70], [-110 + dir * 140, -70], [-140 + dir * 120, -140]], c.lungi);
      else poly(ctx, [[-80 * narrow, hip - 12], [80 * narrow, hip - 12], hem[2], hem[1], hem[0]], c.lungi);
      ctx.save(); ctx.strokeStyle = c.check; ctx.lineWidth = 5; ctx.globalAlpha = 0.7;
      if (!p.sit) {
        [hip + 70, hip + 180, hip + 290].forEach(function (y) { var w = 78 + (y - hip) * 0.075; ctx.beginPath(); ctx.moveTo(-w, y); ctx.lineTo(w, y); ctx.stroke(); });
        [-45, 0, 45].forEach(function (x) { ctx.beginPath(); ctx.moveTo(x, hip); ctx.lineTo(x * 1.35 + s * 24, -92); ctx.stroke(); });
      }
      ctx.restore();
      poly(ctx, [[-78 * narrow, hip + 8], [-100 * narrow, shoulder + 28], [-52, shoulder - 14], [52, shoulder - 14], [100 * narrow, shoulder + 28], [78 * narrow, hip + 8]], c.shirt);
      poly(ctx, [[-82 * narrow, hip - 10], [82 * narrow, hip - 10], [80 * narrow, hip + 26], [-80 * narrow, hip + 26]], '#6d2b22'); // tied cloth at the waist
      if (!back) { ctx.beginPath(); ctx.moveTo(dir * 20, shoulder + 6); ctx.lineTo(dir * 20, hip - 20); ctx.lineWidth = 4; ctx.stroke(); ctx.lineWidth = 7; }
    }
    tube(ctx, [[0, shoulder], [dir * 6, neck - 20]], 50, c.skin);

    // Head
    ctx.save(); ctx.translate(dir * 10, headY); ctx.rotate(p.tilt || 0);
    var f = dir * 34; // face parts move to the side the person looks at
    if (p.woman && !back) oval(ctx, -dir * 74, 34, 60, 66, '#1c1418');
    if (!dir || dir > 0) oval(ctx, -102, 8, 20, 28, c.skin);
    if (!dir || dir < 0) oval(ctx, 102, 8, 20, 28, c.skin);
    oval(ctx, 0, 0, 104, 112, back ? '#1c1418' : c.skin);
    if (back) {
      if (p.woman) { oval(ctx, 0, 62, 66, 52, '#241a1e'); oval(ctx, 34, 44, 20, 20, '#ec4899'); }
      else tube(ctx, [[-50, 96], [0, 110], [50, 96]], 16, c.skin);
      ctx.restore();
    } else {
      // hair
      ctx.fillStyle = '#1c1418'; ctx.beginPath();
      if (p.woman) { ctx.moveTo(-106, 20); ctx.quadraticCurveTo(-118, -128, 0, -122); ctx.quadraticCurveTo(118, -128, 106, 20); ctx.quadraticCurveTo(94, -66, f * 0.4, -74); ctx.quadraticCurveTo(-94, -66, -106, 20); }
      else { ctx.moveTo(-108, -6); ctx.quadraticCurveTo(-128, -104, -58, -112); ctx.quadraticCurveTo(-36, -150, 8, -128); ctx.quadraticCurveTo(52, -152, 78, -112); ctx.quadraticCurveTo(122, -96, 108, -6); ctx.quadraticCurveTo(90, -64, 40, -70); ctx.quadraticCurveTo(-20, -52, -60, -72); ctx.quadraticCurveTo(-96, -58, -108, -6); }
      ctx.closePath(); ctx.fill(); ctx.stroke();
      var sad = p.mood === 'sad', angry = p.mood === 'angry', wide = p.mood === 'surprised', glad = p.mood === 'laughing';
      [-1, 1].forEach(function (side) {
        var x = side * 40 * (dir && side !== dir ? 0.85 : 1) + f, y = -10;
        if (p.blink || glad) { ctx.beginPath(); ctx.moveTo(x - 20, y + (glad ? 6 : 0)); ctx.quadraticCurveTo(x, y + (glad ? -14 : 12), x + 20, y + (glad ? 6 : 0)); ctx.stroke(); }
        else {
          oval(ctx, x, y, 22, wide ? 27 : 21, '#fff');
          ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(x + dir * 7, y + 2, 10, 0, 7); ctx.fill();
          ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x + dir * 7 + 4, y - 2, 3.5, 0, 7); ctx.fill();
          if (p.woman) { ctx.beginPath(); ctx.moveTo(x - 23, y - 8); ctx.quadraticCurveTo(x, y - 30, x + 23, y - 8); ctx.lineTo(x + side * 32, y - 18); ctx.stroke(); }
        }
        var inner = sad ? -14 : angry ? 16 : 0;
        ctx.save(); ctx.lineWidth = p.woman ? 7 : 12; ctx.beginPath(); ctx.moveTo(x - side * 20, y - 40 + inner - (wide ? 12 : 0)); ctx.lineTo(x + side * 22, y - 42 - (wide ? 12 : 0)); ctx.stroke(); ctx.restore();
      });
      ctx.beginPath(); ctx.moveTo(f * 1.15 - 2, 4); ctx.quadraticCurveTo(f * 1.15 + dir * 26 + 10, 36, f * 1.15 - 4, 38); ctx.stroke(); // nose
      if (!p.woman) { // beard and moustache
        ctx.fillStyle = '#1c1418'; ctx.beginPath(); ctx.moveTo(-98, 20); ctx.quadraticCurveTo(-92, 122, f * 0.5, 134); ctx.quadraticCurveTo(92, 122, 98, 20); ctx.quadraticCurveTo(70, 74, f + 40, 60); ctx.quadraticCurveTo(f, 48, f - 40, 60); ctx.quadraticCurveTo(-70, 74, -98, 20); ctx.closePath(); ctx.fill();
        tube(ctx, [[f - 42, 60], [f - 16, 48], [f, 52], [f + 16, 48], [f + 42, 60]], 8, '#1c1418');
        oval(ctx, f, 74, 30, 17, c.skin);
      }
      var my = p.woman ? 64 : 73;
      if (p.talk > 0.05) { oval(ctx, f, my + p.talk * 6, 19 + p.talk * 5, 6 + p.talk * 18, '#4a1018'); ctx.fillStyle = '#fff'; ctx.fillRect(f - 11, my - 1, 22, 5); }
      else if (wide) oval(ctx, f, my + 4, 12, 15, '#4a1018');
      else { ctx.save(); ctx.strokeStyle = p.woman ? '#b4233f' : '#7a2a24'; ctx.lineWidth = p.woman ? 11 : 8; ctx.beginPath(); ctx.moveTo(f - 22, my + (sad || angry ? 9 : 0)); ctx.quadraticCurveTo(f, my + (sad || angry ? -8 : 15), f + 22, my + (sad || angry ? 9 : 0)); ctx.stroke(); ctx.restore(); }
      if (p.woman) {
        ctx.save(); ctx.globalAlpha = 0.35; ctx.fillStyle = '#e11d48'; [-62, 62].forEach(function (x) { ctx.beginPath(); ctx.ellipse(x + f * 0.6, 34, 19, 12, 0, 0, 7); ctx.fill(); }); ctx.restore();
        [-1, 1].forEach(function (side) { if (!dir || side === -dir) oval(ctx, side * 104, 46, 11, 15, '#f2c14e'); });
        ctx.fillStyle = '#c81e3a'; ctx.beginPath(); ctx.arc(f, -42, 7, 0, 7); ctx.fill();
      }
      if (p.mood === 'sad') { ctx.fillStyle = '#7dd3fc'; ctx.beginPath(); ctx.ellipse(f - 46, 26, 7, 13, 0, 0, 7); ctx.fill(); }
      ctx.restore();
    }
    if (farSide) hand = arm(-farSide); else { arm(-1); hand = arm(1); }
    return hand;
  }

  /* ---------- places ---------- */
  function courtyard(ctx, W, H) {
    var u = Math.min(W, H) / 720, horizon = H * 0.56;
    var sky = ctx.createLinearGradient(0, 0, 0, horizon); sky.addColorStop(0, '#9fd3f5'); sky.addColorStop(1, '#eaf7ea');
    ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
    ctx.lineWidth = 4 * u; ctx.strokeStyle = INK;
    ctx.fillStyle = '#fde68a'; ctx.beginPath(); ctx.arc(W * 0.14, H * 0.09, 44 * u, 0, 7); ctx.fill();
    for (var i = 0; i < 14; i++) { ctx.fillStyle = i % 2 ? '#5f9e5b' : '#74b06a'; ctx.beginPath(); ctx.ellipse(W * i / 13, horizon - H * 0.085 - (i % 3) * 18 * u, 80 * u, 92 * u, 0, 0, 7); ctx.fill(); }
    ctx.fillStyle = '#b9d65c'; ctx.fillRect(0, horizon - H * 0.075, W, H * 0.075); // paddy field
    var ground = ctx.createLinearGradient(0, horizon, 0, H); ground.addColorStop(0, '#d9ad6e'); ground.addColorStop(1, '#c08c50');
    ctx.fillStyle = ground; ctx.fillRect(0, horizon - 4 * u, W, H);
    for (var k = 0; k < 130; k++) { ctx.fillStyle = 'rgba(120,80,40,0.22)'; ctx.beginPath(); ctx.ellipse((k * 137.5) % W, horizon + 20 * u + ((k * 71) % (H - horizon - 20 * u)), 5 * u, 2.5 * u, 0, 0, 7); ctx.fill(); }
    function banana(x, y, size) {
      tube(ctx, [[x, y], [x + 8 * size, y - 190 * size]], 20 * size, '#86a84f');
      [[-1.25, 1], [-0.55, 1.1], [0.2, 1.15], [0.85, 1], [1.5, 0.9]].forEach(function (l) {
        ctx.save(); ctx.translate(x + 8 * size, y - 190 * size); ctx.rotate(l[0]);
        oval(ctx, 0, -95 * size * l[1], 34 * size, 105 * size * l[1], '#3f8f45'); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -185 * size * l[1]); ctx.stroke(); ctx.restore();
      });
    }
    banana(W * 0.06, horizon + 10 * u, u * 1.15); banana(W * 0.5, horizon - 26 * u, u * 0.8);
    for (var x = 0; x < W * 0.55; x += 34 * u) tube(ctx, [[x, horizon + 6 * u], [x, horizon - 70 * u]], 9 * u, '#b58a4c');
    [horizon - 24 * u, horizon - 56 * u].forEach(function (y) { tube(ctx, [[0, y], [W * 0.55, y]], 8 * u, '#a67a3f'); });
    // the mud house with a thatched roof; its door is where people come out
    var hx = W * 0.76, base = H * 0.64, w = W * 0.46, h = H * 0.17;
    poly(ctx, [[hx - w / 2, base], [hx - w / 2, base - h], [hx + w / 2, base - h], [hx + w / 2, base]], '#dcb07a');
    poly(ctx, [[hx - w / 2 - 12 * u, base], [hx + w / 2 + 12 * u, base], [hx + w / 2 + 12 * u, base + 20 * u], [hx - w / 2 - 12 * u, base + 20 * u]], '#b98a55');
    poly(ctx, [[hx - w * 0.14, base], [hx - w * 0.14, base - h * 0.78], [hx + w * 0.1, base - h * 0.78], [hx + w * 0.1, base]], '#3b2416');
    poly(ctx, [[hx + w * 0.19, base - h * 0.66], [hx + w * 0.39, base - h * 0.66], [hx + w * 0.39, base - h * 0.28], [hx + w * 0.19, base - h * 0.28]], '#5c3a22');
    [0.24, 0.29, 0.34].forEach(function (p) { ctx.beginPath(); ctx.moveTo(hx + w * p, base - h * 0.66); ctx.lineTo(hx + w * p, base - h * 0.28); ctx.stroke(); });
    poly(ctx, [[hx - w * 0.62, base - h + 6 * u], [hx - w * 0.22, base - h - H * 0.09], [hx + w * 0.22, base - h - H * 0.09], [hx + w * 0.62, base - h + 6 * u]], '#d8a83f');
    ctx.save(); ctx.strokeStyle = '#a97a24'; ctx.lineWidth = 3 * u;
    for (var t = -0.52; t <= 0.52; t += 0.04) { ctx.beginPath(); ctx.moveTo(hx + w * t * 0.45, base - h - H * 0.086); ctx.lineTo(hx + w * t * 1.16, base - h + 2 * u); ctx.stroke(); }
    ctx.restore();
    [[0.04, 0.7, 1], [0.1, 0.715, 0.7]].forEach(function (p) { oval(ctx, W * p[0], H * p[1], 34 * u * p[2], 36 * u * p[2], '#b4532a'); oval(ctx, W * p[0], H * p[1] - 36 * u * p[2], 20 * u * p[2], 7 * u * p[2], '#8f3f1f'); });
  }

  function counter(ctx, W, H, n) {
    var u = Math.min(W, H) / 720, horizon = H * 0.56, x = W * (n ? 0.76 : 0.24), w = W * 0.44;
    ctx.lineWidth = 4 * u; ctx.strokeStyle = INK;
    poly(ctx, [[x - w / 2, horizon - 20 * u], [x + w / 2, horizon - 20 * u], [x + w / 2, horizon + 60 * u], [x - w / 2, horizon + 60 * u]], '#9a6a3c');
    var goods = n ? ['#f97316', '#84cc16', '#dc2626'] : ['#a855f7', '#facc15', '#22c55e'];
    for (var k = 0; k < 15; k++) oval(ctx, x - w * 0.4 + (k % 5) * w * 0.2, horizon - 34 * u - Math.floor(k / 5) * 20 * u, 22 * u, 18 * u, goods[k % 5 % 3]);
  }

  function bazaar(ctx, W, H) {
    var u = Math.min(W, H) / 720, horizon = H * 0.56;
    var sky = ctx.createLinearGradient(0, 0, 0, horizon); sky.addColorStop(0, '#ffd9a0'); sky.addColorStop(1, '#fff3dc');
    ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
    var ground = ctx.createLinearGradient(0, horizon, 0, H); ground.addColorStop(0, '#c9a070'); ground.addColorStop(1, '#a67c4e');
    ctx.fillStyle = ground; ctx.fillRect(0, horizon, W, H);
    ctx.lineWidth = 4 * u; ctx.strokeStyle = INK;
    [[0.24, '#dc2626'], [0.76, '#15803d']].forEach(function (stall, n) {
      var x = W * stall[0], w = W * 0.44, top = H * 0.36;
      [-1, 1].forEach(function (s) { tube(ctx, [[x + s * w * 0.46, horizon + 40 * u], [x + s * w * 0.46, top]], 12 * u, '#7c5130'); });
      for (var i = 0; i < 6; i++) poly(ctx, [[x - w / 2 + i * w / 6, top - 60 * u], [x - w / 2 + (i + 1) * w / 6, top - 60 * u], [x - w / 2 + (i + 1) * w / 6, top], [x - w / 2 + (i + 0.5) * w / 6, top + 22 * u], [x - w / 2 + i * w / 6, top]], i % 2 ? '#fff7ed' : stall[1]);
      counter(ctx, W, H, n);
    });
    [[0.08, 0.72], [0.9, 0.74]].forEach(function (p) { oval(ctx, W * p[0], H * p[1], 52 * u, 66 * u, '#d6bd8a'); oval(ctx, W * p[0], H * p[1] - 62 * u, 30 * u, 12 * u, '#fef3c7'); });
  }

  function stove(ctx, x, y, u, t) { // clay stove with a pot, flames and steam
    ctx.lineWidth = 4 * u; ctx.strokeStyle = INK;
    poly(ctx, [[x - 62 * u, y], [x - 50 * u, y - 52 * u], [x + 50 * u, y - 52 * u], [x + 62 * u, y]], '#b4633a');
    oval(ctx, x, y - 12 * u, 24 * u, 20 * u, '#2b1206');
    [-12, 0, 12].forEach(function (dx, i) { var h = (20 + Math.sin(t * 11 + i * 2) * 8) * u; ctx.fillStyle = i === 1 ? '#fde047' : '#f97316'; ctx.beginPath(); ctx.ellipse(x + dx * u, y - h / 2 - 2 * u, 7 * u, h / 2, 0, 0, 7); ctx.fill(); });
    oval(ctx, x, y - 76 * u, 54 * u, 32 * u, '#3f3f46'); oval(ctx, x, y - 102 * u, 38 * u, 9 * u, '#71717a');
    ctx.save(); ctx.strokeStyle = 'rgba(255,255,255,0.65)'; ctx.lineWidth = 7 * u; ctx.lineCap = 'round';
    [-18, 16].forEach(function (dx, i) { var rise = (t * 34 + i * 30) % 90; ctx.globalAlpha = 1 - rise / 90; ctx.beginPath(); ctx.moveTo(x + dx * u, y - (112 + rise) * u); ctx.quadraticCurveTo(x + (dx + 16) * u, y - (130 + rise) * u, x + dx * u, y - (148 + rise) * u); ctx.stroke(); });
    ctx.restore();
  }

  /* Where everybody is and what they are doing at one line of a scene. */
  function staging(scene, index) {
    var people = {};
    scene.cast.forEach(function (name) {
      var first = scene.beats.find(function (b) { return b.move && b.move.who === name && (b.move.type === 'enter' || b.move.type === 'leave'); });
      var state = { here: !(first && first.move.type === 'enter'), sit: false, task: null, back: false };
      for (var i = 0; i <= index; i++) {
        var beat = scene.beats[i], move = beat.move && beat.move.who === name ? beat.move : null;
        if (beat.speaker === name) { state.here = true; state.back = false; }
        if (!move) { if (i > 0 && scene.beats[i - 1].move && scene.beats[i - 1].move.who === name && scene.beats[i - 1].move.type === 'leave' && beat.speaker !== name) state.here = false; continue; }
        var now = i === index;
        if (move.type === 'enter') { state.here = true; state.lie = false; state.sit = false; state.task = null; state.back = false; if (now) state.moving = move; }
        if (move.type === 'leave') { state.lie = false; state.sit = false; state.task = null; if (now) { state.here = true; state.moving = move; } else state.here = false; }
        if (move.type === 'sit') { state.sit = true; state.lie = false; }
        if (move.type === 'stand') { state.sit = false; state.task = null; state.lie = false; }
        if (move.type === 'eat' || move.type === 'read') { state.task = move.type; state.sit = true; state.lie = false; state.back = false; }
        if (move.type === 'lie') { state.lie = true; state.sit = false; state.task = null; state.back = false; }
        if (move.type === 'turn') state.back = true;
        if (move.type === 'front') state.back = false;
        if (move.type === 'cook') { state.task = 'cook'; state.sit = true; state.back = false; }
        if (move.type === 'sweep') { state.task = 'sweep'; state.sit = false; state.back = false; }
      }
      // Someone who has left stays away until they come back or speak.
      for (var j = index - 1; j >= 0; j--) {
        var m = scene.beats[j].move;
        if (scene.beats.slice(j + 1, index + 1).some(function (b) { return b.speaker === name || (b.move && b.move.who === name && b.move.type === 'enter'); })) break;
        if (m && m.who === name && m.type === 'leave') { state.here = false; break; }
      }
      people[name] = state;
    });
    return people;
  }

  function villageFrame(ctx, plan, kit, t, now) {
    var W = kit.W, H = kit.H, scene = now.scene, beat = now.beat, clock = kit.live ? kit.live.clock : t;
    var tall = H > W, size = H * (tall ? 0.43 : 0.66), floor = H * 0.86, u = Math.min(W, H) / 720;
    var index = scene.beats.indexOf(beat), stage = staging(scene, index);
    var place = /market|shop/.test(scene.background) ? 'market' : /village|home|park|playground/.test(scene.background) ? 'yard' : scene.background;
    var zoom = 1 + 0.09 * Math.min(1, now.inScene / now.sceneLength) + (beat.speaker ? 0.04 : 0);
    // A strong feeling brings the camera closer, leaning towards the speaker, with the other still in view.
    var focus = W / 2;
    if (beat.speaker && /angry|surprised|sad/.test(beat.expression) && scene.cast.length < 3) {
      var ease = Math.min(1, now.inBeat / 0.35), who = plan.cast.findIndex(function (m) { return m.name === beat.speaker; });
      zoom += 0.09 * ease;
      if (scene.cast.length > 1) focus += W * [0.025, -0.025, 0][Math.max(0, who) % 3] * ease;
    }
    ctx.save();
    ctx.translate(W / 2, H * 0.7); ctx.scale(zoom, zoom); ctx.translate(-focus, -H * 0.7);
    if (place === 'yard' || place === 'market') {
      kit.places = kit.places || {};
      if (!kit.places[place]) { var sheet = document.createElement('canvas'); sheet.width = W; sheet.height = H; (place === 'market' ? bazaar : courtyard)(sheet.getContext('2d'), W, H); kit.places[place] = sheet; }
      ctx.drawImage(kit.places[place], 0, 0);
    } else ctx.drawImage(kit.backgrounds[scene.background], 0, 0, W, H);

    var number = function (name) { return Math.max(0, plan.cast.findIndex(function (m) { return m.name === name; })); };
    var spots = scene.cast.map(function (n) { return W * (plan.cast.length === 1 ? 0.42 : [0.68, 0.32, 0.5][number(n) % 3]); });
    var door = { x: W * 0.74, y: H * 0.645, scale: 0.5 };
    var list = scene.cast.map(function (name, i) {
      var st = stage[name], type = kit.people[name].type, x = spots[i], y = floor, scale = 1, walk = null, view = null;
      if (!st.here) return null;
      if (st.moving) {
        var speed = st.moving.fast ? 0.6 : 1, go = Math.min(1, now.inBeat / (Math.min(beat.duration - 0.1, 2.6) * speed));
        var leaving = st.moving.type === 'leave', away = leaving ? go : 1 - go; // 0 = at own spot, 1 = gone
        var side = x < W / 2 ? -1 : 1, viaDoor = st.moving.door && place === 'yard';
        var tx = viaDoor ? door.x : W / 2 + side * W * 0.75;
        if (viaDoor) { y = floor + (door.y - floor) * away; scale = 1 + (door.scale - 1) * away; }
        var nx = x + (tx - x) * away;
        if (go < 1) { walk = clock * (st.moving.fast ? 14 : 8.5); view = viaDoor && leaving ? 'back' : (tx - x) * (leaving ? 1 : -1) < 0 ? 'left' : 'right'; }
        if (leaving && go >= 1) return null;
        x = nx;
      }
      return { name: name, type: type, i: number(name), st: st, x: x, y: y, scale: scale, walk: walk, view: view };
    }).filter(Boolean);

    if (place === 'market') { // the shopkeeper behind the left stall
      ctx.save(); ctx.translate(W * 0.16, H * 0.64); ctx.scale(size * 0.66 / 1000, size * 0.66 / 1000);
      person(ctx, { woman: false, colors: { skin: '#b9794f', shirt: '#f1f5f9', lungi: '#475569', check: '#cbd5e1' }, view: 'right', armL: { upper: 0.2, fore: 0.6 }, armR: { upper: 0.2, fore: 0.9 }, talk: 0, mood: 'happy', blink: (clock + 1) % 3.1 < 0.13 });
      ctx.restore();
      counter(ctx, W, H, 0);
    }

    list.sort(function (a, b) { return a.y - b.y; }).forEach(function (who) {
      var others = list.filter(function (o) { return o !== who; });
      var toward = others.length ? (others[0].x > who.x ? 1 : -1) : who.x < W / 2 ? 1 : -1;
      var st = who.st, talking = beat.speaker === who.name, cooking = st.task === 'cook' && !who.walk;
      var outer = who.x < W / 2 ? -1 : 1;
      if (cooking) stove(ctx, who.x + outer * size * 0.2, who.y + 6 * u, u * (tall ? 1 : 0.9), clock);
      if (who.type === 'cat' || who.type === 'dog') {
        var pet = kit.sprites[who.name + '|' + expressionFor(beat, who.name)];
        drawCharacter(ctx, pet, art.WIDTH[kit.people[who.name].appearance.bodyShape], art.pose(who.walk != null ? 'walking' : talking ? 'talking' : 'idle', clock), who.x, who.y, size * 0.75);
        return;
      }
      var view = who.view || (st.back ? 'back' : cooking && !talking ? (outer > 0 ? 'right' : 'left') : others.length ? (toward > 0 ? 'right' : 'left') : 'front');
      var idle = 0.12 + Math.sin(clock * 1.5 + who.i) * 0.03;
      var armL = { upper: idle, fore: idle * 0.6 }, armR = { upper: idle, fore: idle * 0.6 };
      if (who.walk != null) { armL = { upper: -Math.sin(who.walk) * 0.5, fore: -Math.sin(who.walk) * 0.7 }; armR = { upper: -Math.sin(who.walk) * 0.5, fore: -Math.sin(who.walk) * 0.7 }; }
      else if (cooking && !talking) { // stirring the pot
        var stir = { upper: 0.75 + Math.sin(clock * 5) * 0.14, fore: 1.45 + Math.cos(clock * 5) * 0.22 };
        if (outer > 0) armR = stir; else armL = stir;
      } else if (st.task === 'sweep' && !talking) {
        var brush = { upper: 0.45 + Math.sin(clock * 4) * 0.22, fore: 0.75 + Math.sin(clock * 4) * 0.3 };
        if (toward > 0) armR = brush; else armL = brush;
      } else if (talking) { // the hand nearer to the other person speaks too
        var wave = Math.sin(clock * 3.2);
        var gesture = { upper: 0.55 + wave * 0.2, fore: 1.55 + Math.sin(clock * 4.7) * 0.4 };
        if (toward > 0) armR = gesture; else armL = gesture;
        if (beat.expression === 'angry' || beat.expression === 'surprised') { armL = { upper: 0.9 + wave * 0.2, fore: 2 }; armR = { upper: 0.9 - wave * 0.2, fore: 2 }; }
      }
      if (beat.action === 'waving' && beat.subjects[0] === who.name) armR = { upper: 2.3, fore: 2.8 + Math.sin(clock * 9) * 0.5 };
      var mood = beat.subjects.indexOf(who.name) >= 0 ? beat.expression : 'happy';
      // Body language while people talk: chosen from the feeling, no work for the user.
      if (beat.speaker && who.walk == null && !st.sit && !st.task) {
        var pose = null, beatNo = index % 3, move = Math.sin(clock * 4.2) * 0.12;
        var near = function (a, b) { pose = toward > 0 ? { l: b, r: a } : { l: a, r: b }; }; // a: the arm nearer the other person
        var hip = { upper: 0.8, fore: -0.85 }, rest = { upper: idle, fore: idle * 0.6 };
        if (talking) {
          if (beat.expression === 'angry') near({ upper: 1.15 + move, fore: 1.5 + move }, hip);                 // pointing, hand on hip
          else if (beat.expression === 'surprised') pose = { l: { upper: 0.75 + move, fore: 3.6 }, r: { upper: 0.75 - move, fore: 3.6 } }; // hands by the face
          else if (beat.expression === 'sad') pose = { l: { upper: 0.45, fore: -1.8 + move }, r: { upper: 0.45, fore: -1.8 - move } };    // hands to the chest
          else if (beatNo === 0) near({ upper: 0.6 + move, fore: 1.6 + move * 2 }, rest);                        // explaining
          else if (beatNo === 1) pose = { l: { upper: 0.45 + move, fore: 1.5 }, r: { upper: 0.45 - move, fore: 1.5 } }; // open palms
          else near({ upper: 0.45, fore: -1.9 + move }, hip);                                                    // hand on chest
        } else {
          var speakerStrong = /angry/.test(beat.expression);
          if (speakerStrong) { pose = { l: { upper: 0.85, fore: 2.5 }, r: { upper: 0.85, fore: 2.5 } }; mood = 'surprised'; } // holding both hands up
          else if (beat.expression === 'surprised') { near(rest, { upper: 0.5, fore: -2.6 }); mood = 'surprised'; }           // hand near the chin
        }
        if (pose) {
          var ease = Math.min(1, now.inBeat / 0.3), mix = function (from, to) { return { upper: from.upper + (to.upper - from.upper) * ease, fore: from.fore + (to.fore - from.fore) * ease }; };
          armL = mix(rest, pose.l); armR = mix(rest, pose.r);
        }
      }
      ctx.save(); ctx.translate(who.x, who.y); ctx.scale(size * who.scale / 1000, size * who.scale / 1000);
      var hand = person(ctx, {
        woman: who.type === 'girl', colors: CLOTHES[who.i % 2][who.type === 'girl' ? 'woman' : 'man'], view: view, sit: st.sit && who.walk == null, walk: who.walk,
        armL: armL, armR: armR, talk: talking ? openness(kit, beat, now.inBeat) : 0, mood: mood, blink: (clock + who.i * 1.4) % 3.4 < 0.14,
        tilt: talking ? Math.sin(clock * 2.6) * 0.05 : 0
      });
      if (st.task === 'sweep' && hand) { var tip = [hand[0] + toward * 150, -10]; tube(ctx, [[hand[0], hand[1]], tip], 14, '#a67a3f'); poly(ctx, [[tip[0] - 8, tip[1] - 30], [tip[0] + toward * 110, tip[1] - 6], [tip[0] + toward * 90, tip[1] + 12]], '#d6b25e'); }
      ctx.restore();
    });
    if (kit.animals && place === 'yard') flock(ctx, kit, clock);
    ctx.restore();
  }

  function titleCard(ctx, kit, title, t) {
    var W = kit.W, H = kit.H, u = Math.min(W, H) / 720;
    var show = Math.min(1, t / 0.3, (2.4 - t) / 0.4);
    if (!title || show <= 0) return;
    ctx.save();
    ctx.globalAlpha = show;
    ctx.font = '700 ' + Math.round(52 * u) + 'px "Noto Sans Bengali", system-ui, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    var width = Math.min(W * 0.92, ctx.measureText(title).width + 70 * u), y = H * 0.16;
    ctx.fillStyle = '#b91c1c'; ctx.beginPath(); ctx.roundRect((W - width) / 2, y - 50 * u, width, 100 * u, 24 * u); ctx.fill();
    ctx.lineWidth = 6 * u; ctx.strokeStyle = '#fde68a'; ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.fillText(title, W / 2, y, width - 40 * u);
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

    // The user's own pictures come first, then the chosen style.
    var own = kit.puppet ? null : pictureFor(plan, kit, beat);
    var picture = kit.puppet || own || kit.cast || kit.village;
    if (kit.puppet) puppet(ctx, plan, kit, t, now);
    else if (own) still(ctx, kit, own, Math.min(1, now.inBeat / beat.duration), beat, now.inBeat);
    else if (kit.cast) root.CCCast.frame(ctx, plan, kit, t, now);
    else if (kit.village) villageFrame(ctx, plan, kit, t, now);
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
    titleCard(ctx, kit, plan.title, kit.live ? kit.live.clock : t);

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

  root.CCVideo = { prepare: prepare, frame: frame, record: record, formats: formats, mouth: mouth, levels: levels, blink: blink, bend: bend,
    openness: openness, staging: staging, courtyard: courtyard, bazaar: bazaar, stove: stove, flock: flock, drawCharacter: drawCharacter, expressionFor: expressionFor };
})(window);
