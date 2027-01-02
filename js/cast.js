/* The built-in picture characters: they walk in and out, stand, sit, lie down, eat, read, cook and talk.
   Pictures live in cast-data.js. All positions below are in the pictures' own pixels (896 x 1200). */
(function (root) {
  'use strict';

  var W0 = 896, H0 = 1200, INK = '#2b1d1a';

  /* mouth: lip centre, width, tilt. eyes: two centres + radius. hand: the part that can move, and its joint.
     top / feet: head top and soles. face: 1 looks to the right of the picture, -1 to the left.
     legs: what is drawn below the picture, because some pictures stop above the feet. */
  var PEOPLE = {
    ananya: { label: 'অনন্যা', type: 'girl', face: -1, top: 67, feet: 1565, size: 0.93, mouth: [423, 278, 62, -0.105], neck: [425, 335], head: [[290, 40], [600, 40], [600, 345], [470, 347], [380, 347], [290, 345]], brows: [[350, 183, 397, 203], [421, 174, 475, 196]], eyes: [[380, 225], [460, 218], 19], skin: '#f2b58e', sleeve: '#ecc77c', legs: 'saree' },
    rumki: { label: 'রুমকি ভাবি', type: 'girl', face: -1, top: 78, feet: 1165, size: 0.93, mouth: [417, 233, 48, -0.17], neck: [428, 280], head: [[330, 60], [545, 60], [545, 272], [455, 286], [400, 288], [330, 272]], brows: [[363, 167, 397, 184], [409, 158, 457, 179]], eyes: [[384, 199], [441, 190], 15], skin: '#f2b08c', sleeve: '#a81d24', legs: null, sway: 10,
      hands: [{ pivot: [258, 615], shape: [[236, 612], [284, 628], [268, 684], [250, 744], [204, 744], [204, 680], [222, 636]], swing: 0.22 }] },
    priya: { label: 'প্রিয়া', type: 'girl', face: 1, top: 75, feet: 1160, size: 0.93, mouth: [468, 233, 46, 0], neck: [455, 255], head: [[290, 65], [565, 65], [565, 262], [470, 270], [400, 262], [290, 262]], tiltScale: 0.4, brows: [[428, 155, 468, 171], [471, 157, 516, 172]], eyes: [[439, 187], [497, 187], 14], skin: '#f2b08c', sleeve: '#f08a72', legs: null, sway: 13,
      hands: [{ pivot: [267, 612], shape: [[238, 610], [294, 628], [284, 672], [266, 716], [214, 716], [214, 650]], swing: 0.24 },
        { pivot: [624, 558], shape: [[628, 542], [710, 574], [710, 646], [664, 648], [616, 576]], swing: -0.2 }] },
    arif: { label: 'আরিফ', type: 'boy', face: -1, top: 105, feet: 1172, size: 1, mouth: [402, 256, 28, -0.2], neck: [455, 292], head: [[325, 90], [552, 90], [552, 262], [505, 288], [440, 306], [395, 302], [365, 270]], brows: [[394, 186, 441, 201]], browSign: -1, eyes: [[416, 210], [416, 210], 9], skin: '#eaa579', sleeve: '#6e1e22', legs: null,
      views: { back: 'arifBack', sit: 'arifSit' },
      hands: [{ pivot: [346, 579], shape: [[306, 570], [326, 565], [342, 569], [358, 580], [371, 595], [372, 604], [338, 656], [316, 696], [310, 748], [244, 752], [244, 690], [278, 636]], swing: 0.16, raise: 0.28, joint: 19 },
        { pivot: [610, 583], shape: [[576, 587], [600, 581], [646, 580], [646, 690], [656, 772], [586, 772], [577, 742], [576, 700], [581, 646]], swing: -0.16, joint: 19 }],
      clearBelow: 861,
      stride: [{ pivot: [425, 832], shape: [[372, 856], [466, 856], [476, 900], [478, 960], [478, 1092], [456, 1106], [414, 1138], [310, 1146], [310, 1102], [386, 1078], [386, 960]], swing: 0.2 },
        { pivot: [515, 832], shape: [[466, 856], [570, 856], [574, 960], [568, 1125], [566, 1184], [404, 1184], [408, 1138], [456, 1108], [478, 1092], [478, 960], [476, 900]], swing: -0.2 }], cloth: '#f0e2c4' },
    arifBack: { hidden: true, type: 'boy', face: 0, top: 81, feet: 1172, size: 1, ratio: 0.98, mouth: null, neck: [445, 240], head: null, brows: [], eyes: null, skin: '#eaa579', sleeve: '#6e1e22', legs: null, clearBelow: 856,
      stride: [{ pivot: [388, 832], shape: [[340, 856], [438, 856], [422, 1000], [408, 1110], [412, 1180], [303, 1180], [303, 1128], [343, 1100], [340, 960]], swing: 0.12 },
        { pivot: [510, 832], shape: [[462, 856], [564, 856], [560, 960], [554, 1105], [598, 1135], [598, 1180], [488, 1180], [488, 1110], [476, 960]], swing: -0.12 }], cloth: '#f0e2c4' },
    arifSit: { hidden: true, type: 'boy', face: -1, top: 105, feet: 1150, size: 1, ratio: 0.93, waist: 622, mouth: [460, 267, 50, -0.2], neck: [465, 305], head: [[370, 90], [552, 90], [552, 284], [500, 306], [450, 320], [398, 292], [370, 250]], brows: [[408, 202, 442, 217], [456, 193, 505, 210]], eyes: [[427, 224], [483, 218], 12], skin: '#eaa579', sleeve: '#6e1e22', legs: null },
    tanvir: { label: 'তানভীর', type: 'boy', face: 1, top: 75, feet: 1690, size: 0.96, mouth: [462, 334, 70, 0.04], neck: [462, 368], head: [[300, 50], [625, 50], [625, 305], [560, 352], [515, 380], [430, 382], [365, 345], [300, 300]], brows: [[382, 213, 455, 243], [483, 217, 548, 251]], eyes: [[418, 261], [512, 266], 24], skin: '#f1ab82', sleeve: '#8fbcdd', legs: 'jeans',
      hands: [{ pivot: [748, 602], shape: [[662, 318], [848, 318], [848, 440], [806, 520], [782, 610], [716, 604], [712, 500], [662, 420]], swing: 0.17 }] },
    rafi: { label: 'রাফি', type: 'boy', face: 1, top: 78, feet: 1680, size: 1, mouth: [485, 336, 58, -0.015], neck: [462, 388], head: [[290, 50], [615, 50], [615, 300], [550, 388], [490, 408], [420, 396], [370, 350], [290, 330]], brows: [[406, 211, 488, 240], [508, 212, 556, 240]], eyes: [[445, 254], [527, 256], 21], skin: '#e4a47c', sleeve: '#d29a3e', legs: 'kurta',
      hands: [{ pivot: [738, 672], shape: [[700, 528], [845, 528], [845, 612], [778, 692], [716, 662], [698, 622]], swing: 0.24 }] }
  };

  var pictures = null;
  function image(src) {
    return new Promise(function (resolve, reject) {
      var i = new Image();
      i.onload = function () { resolve(i); }; i.onerror = function () { reject(new Error('Picture could not be read')); };
      i.src = src;
    });
  }
  function canvas(w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  function path(ctx, pts) { ctx.beginPath(); pts.forEach(function (p) { ctx.lineTo(p[0], p[1]); }); ctx.closePath(); }

  async function loadAll() {
    if (pictures) return pictures;
    var data = root.CCCastData, out = {};
    for (var id in PEOPLE) {
      var p = PEOPLE[id], img = await image(data[id]);
      var base = canvas(W0, H0), b = base.getContext('2d', { willReadFrequently: true });
      b.drawImage(img, 0, 0, W0, H0);
      var skin = p.eyes ? p.eyes.slice(0, 2).map(function (e) {
        var d = b.getImageData(e[0], Math.round(e[1] + p.eyes[2] * 1.7), 1, 1).data;
        return 'rgb(' + d[0] + ',' + d[1] + ',' + d[2] + ')';
      }) : null;
      var jean = b.getImageData(345, 1192, 1, 1).data;
      var whole = canvas(W0, H0); whole.getContext('2d').drawImage(base, 0, 0);
      var face = liftBrows(whole, p);
      var piece = function (pts) { var cut = canvas(W0, H0), g = cut.getContext('2d'); g.save(); path(g, pts); g.clip(); g.drawImage(whole, 0, 0); g.restore(); return cut; };
      var head = null;
      if (p.head) head = piece(p.head.map(function (q) { return [q[0], q[1] > p.neck[1] - 60 ? q[1] + 9 : q[1]]; })); // a little overlap hides the join
      var bare = canvas(W0, H0), bg = bare.getContext('2d'); bg.drawImage(whole, 0, 0);
      bg.globalCompositeOperation = 'destination-out';
      [p.head].concat((p.hands || []).map(function (h) { return h.shape; }), (p.stride || []).map(function (l) { return l.shape; }))
        .forEach(function (pts) { if (pts) { path(bg, pts); bg.fill(); } });
      if (p.legs === 'saree') bg.fillRect(0, 902, W0, H0); // lowerBody draws this part, stretched down to the feet
      if (p.clearBelow) bg.fillRect(0, p.clearBelow, W0, H0); // the legs are drawn by themselves
      out[id] = {
        whole: whole, body: bare, head: head, face: face, jean: 'rgb(' + jean[0] + ',' + jean[1] + ',' + jean[2] + ')',
        hands: (p.hands || []).map(function (h) { return piece(h.shape); }), stride: (p.stride || []).map(function (l) { return piece(l.shape); }),
        eyes: p.eyes ? { points: p.eyes.slice(0, 2).map(function (e) { return { x: e[0] / W0, y: e[1] / H0 }; }), r: p.eyes[2] / W0, colors: skin } : null,
        mouth: p.mouth ? { x: p.mouth[0] / W0, y: p.mouth[1] / H0, w: p.mouth[2] / W0, a: p.mouth[3] } : null
      };
    }
    out.duo = await image(data.duo);
    pictures = out;
    return out;
  }

  /* Separate the eyebrows from the face, so that they can frown, rise and droop. */
  function liftBrows(whole, p) {
    var g = whole.getContext('2d');
    return p.brows.map(function (b) {
      var w = b[2] - b[0], h = b[3] - b[1], data = g.getImageData(b[0], b[1], w, h), d = data.data;
      var brow = canvas(w, h), bd = brow.getContext('2d').createImageData(w, h);
      var skin = canvas(w, h), sd = skin.getContext('2d').createImageData(w, h);
      for (var x = 0; x < w; x++) {
        var dark = [];
        for (var y = 0; y < h; y++) { var i = (y * w + x) * 4; if (d[i + 3] > 200 && d[i] * 0.3 + d[i + 1] * 0.6 + d[i + 2] * 0.1 < 105) dark.push(y); }
        if (!dark.length) continue;
        var from = Math.max(0, dark[0] - 3), to = Math.min(h - 1, dark[dark.length - 1] + 3);
        for (var j = from; j <= to; j++) {
          var at = (j * w + x) * 4, a = (from * w + x) * 4, z = (to * w + x) * 4, mix = (j - from) / Math.max(1, to - from);
          for (var c = 0; c < 3; c++) { bd.data[at + c] = d[at + c]; sd.data[at + c] = d[a + c] * (1 - mix) + d[z + c] * mix; }
          var light = d[at] * 0.3 + d[at + 1] * 0.6 + d[at + 2] * 0.1;
          bd.data[at + 3] = Math.max(0, Math.min(255, (150 - light) * 5)); sd.data[at + 3] = 255;
        }
      }
      brow.getContext('2d').putImageData(bd, 0, 0); skin.getContext('2d').putImageData(sd, 0, 0);
      return { x: b[0], y: b[1], w: w, h: h, brow: brow, skin: skin };
    });
  }

  /* lift = how far up (negative is up), tilt > 0 pulls the inner ends down (angry). */
  function brows(g, pic, lift, tilt) {
    if (Math.abs(lift) < 1 && Math.abs(tilt) < 0.02) return;
    pic.face.forEach(function (f) { g.drawImage(f.skin, f.x, f.y); });
    pic.face.forEach(function (f, i) {
      g.save(); g.translate(f.x + f.w / 2, f.y + f.h / 2 + lift); g.rotate(i ? -tilt : tilt); g.drawImage(f.brow, -f.w / 2, -f.h / 2); g.restore();
    });
  }

  /* Which picture plays which name: the user's choice, then the name itself, then boy or girl. */
  function assign(plan, choices) {
    var map = {}, used = {};
    var wanted = [[/অনন্যা|ananya/i, 'ananya'], [/আরিফ|arif/i, 'arif'], [/প্রিয়া|priya/i, 'priya'], [/রুমকি|ভাবি|ভাবী|rumki/i, 'rumki'], [/তানভীর|tanvir/i, 'tanvir'], [/রাফি|rafi/i, 'rafi']];
    plan.cast.forEach(function (m) {
      var c = (choices || {})[m.name] || '';
      if (c.indexOf('art:') === 0 && PEOPLE[c.slice(4)]) { map[m.name] = c.slice(4); used[map[m.name]] = true; }
    });
    plan.cast.forEach(function (m) {
      if (map[m.name] || (m.type !== 'girl' && m.type !== 'boy')) return;
      var hit = wanted.find(function (w) { return w[0].test(m.name) && PEOPLE[w[1]].type === m.type && !used[w[1]]; });
      if (hit) { map[m.name] = hit[1]; used[hit[1]] = true; }
    });
    plan.cast.forEach(function (m) {
      if (map[m.name] || (m.type !== 'girl' && m.type !== 'boy')) return;
      var list = m.type === 'girl' ? ['priya', 'ananya', 'rumki'] : ['arif', 'rafi', 'tanvir'];
      map[m.name] = list.find(function (id) { return !used[id]; }) || list[0];
      used[map[m.name]] = true;
    });
    return map;
  }

  async function prepare(plan, options) {
    return { art: await loadAll(), who: assign(plan, options.choices) };
  }

  /* ---------- one character, drawn in picture pixels ---------- */

  function blob(g, x, y, rx, ry, fill, turn) { g.beginPath(); g.ellipse(x, y, rx, ry, turn || 0, 0, 7); g.fillStyle = fill; g.fill(); g.stroke(); }
  function shape(g, pts, fill) { path(g, pts); g.fillStyle = fill; g.fill(); g.stroke(); }

  function swingAt(g, x, y, angle, draw) { g.save(); g.translate(x, y); g.rotate(angle); g.translate(-x, -y); draw(); g.restore(); }

  function lowerBody(g, p, pic, step) {
    g.lineWidth = 5; g.strokeStyle = INK; g.lineJoin = 'round';
    function sandal(x, y, color) { blob(g, x, y - 16, 62, 22, color); }
    if (p.legs === 'jeans') {
      [[372, -1], [532, 1]].forEach(function (leg) {
        var x = leg[0];
        swingAt(g, x, 1170, step * 0.14 * leg[1], function () {
          shape(g, [[x - 74, 1170], [x + 70, 1170], [x + 48, 1650], [x - 44, 1650]], pic.jean);
          g.save(); path(g, [[x - 72, 1190], [x + 68, 1190], [x + 46, 1648], [x - 42, 1648]]); g.clip();
          g.drawImage(pic.whole, x - 70, 1180, 136, 16, x - 74, 1186, 144, 464); g.restore();
          sandal(x + 14, 1694, '#e9e6df');
        });
      });
    } else if (p.legs === 'kurta') {
      [[355, -1], [500, 1]].forEach(function (leg) {
        var x = leg[0];
        swingAt(g, x, 1300, step * 0.16 * leg[1], function () {
          shape(g, [[x - 62, 1290], [x + 62, 1290], [x + 36, 1650], [x - 34, 1650]], '#efe3c6');
          sandal(x + 12, 1686, '#6b3f22');
        });
      });
      g.save(); g.translate(0, 2396); g.scale(1, -1); // the kurta continues: its lower rows, turned over
      g.drawImage(pic.whole, 268, 1058, 340, 140, 268, 1058, 340, 140);
      g.restore();
      g.beginPath(); g.moveTo(268, 1336); g.lineTo(606, 1336); g.stroke();
    } else if (p.legs === 'saree') {
      sandal(390 + step * 30, 1565 - Math.max(0, step) * 26, p.skin);
      sandal(590 - step * 30, 1565 - Math.max(0, -step) * 26, p.skin);
      g.save(); g.transform(1, 0, step * -0.05, 1, step * 0.05 * 900, 0); // the hem swings while walking
      g.drawImage(pic.whole, 0, 898, W0, 302, 0, 898, W0, 640);
      g.strokeStyle = '#c9825a'; g.lineWidth = 14; g.beginPath(); g.moveTo(262, 1532); g.quadraticCurveTo(500, 1556, 742, 1532); g.stroke();
      g.restore();
    }
  }

  /* Render the person into a small canvas of their own. s = picture pixel -> screen pixel. */
  function compose(c, o) {
    var p = c.p, pic = c.pic, s = o.s, pad = 90, height = Math.max(H0, p.feet) + 20;
    var buf = c.buf || (c.buf = canvas(1, 1));
    var bw = Math.ceil((W0 + pad * 2) * s), bh = Math.ceil(height * s);
    if (buf.width !== bw || buf.height !== bh) { buf.width = bw; buf.height = bh; }
    var g = buf.getContext('2d');
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, bw, bh);
    g.setTransform(s, 0, 0, s, pad * s, 0);
    if (!o.noLegs && p.legs) lowerBody(g, p, pic, o.step);
    else if (p.legs === 'saree') g.drawImage(pic.whole, 0, 898, W0, 302, 0, 898, W0, 302);
    (p.stride || []).forEach(function (l, i) {
      swingAt(g, l.pivot[0], l.pivot[1], o.step * l.swing, function () {
        g.fillStyle = p.cloth; g.fillRect(l.pivot[0] - 34, l.pivot[1], 68, 40); // no gap under the kurta
        g.drawImage(pic.stride[i], 0, 0);
      });
    });
    (p.hands || []).forEach(function (h) { // fills the elbow, behind the sleeve, as the arm lifts
      if (h.joint) { g.lineWidth = 3; g.strokeStyle = '#7a3b22'; blob(g, h.pivot[0], h.pivot[1] + 5, h.joint, h.joint, p.skin); }
    });
    g.drawImage(pic.body, 0, 0);
    (p.hands || []).forEach(function (h, i) {
      var angle = o.hand * h.swing + (o.talking && h.raise ? h.raise * (0.6 + 0.4 * Math.sin(o.clock * 2.3)) : 0);
      swingAt(g, h.pivot[0], h.pivot[1], angle, function () { g.drawImage(pic.hands[i], 0, 0); });
    });
    if (p.head) swingAt(g, p.neck[0], p.neck[1], (o.tilt || 0) * (p.tiltScale || 1), function () { // the head and everything on the face move together
      g.drawImage(pic.head, 0, 0);
      brows(g, pic, o.brow || 0, (o.frown || 0) * (p.browSign || 1));
      if (o.open > 0.05) {
        var mouthShape = 0.86 + 0.28 * Math.abs(Math.sin(o.clock * 5.3)); // round and wide mouth shapes take turns
        root.CCVideo.mouth(g, pic.whole, { x: pic.mouth.x, y: pic.mouth.y, w: pic.mouth.w * mouthShape, a: pic.mouth.a }, o.open);
      }
      if (o.closed) root.CCVideo.blink(g, pic.whole, pic.eyes, 0.05, 0); // eyes shut
      else root.CCVideo.blink(g, pic.whole, pic.eyes, o.clock, o.offset);
    });
    return { canvas: buf, pad: pad * s };
  }

  /* Put the person on the stage: feet (or a chosen picture row) at (x, y), bending gently from the feet up. */
  function place(ctx, c, made, o) {
    var s = o.s, src = made.canvas, anchorY = o.anchor * s, cx = made.pad + W0 / 2 * s, strips = 26, part = src.height / strips;
    ctx.save();
    ctx.translate(o.x, o.y); ctx.scale(o.flip ? -o.scale : o.scale, o.scale * o.breathe); ctx.scale(1 / s, 1 / s);
    for (var i = 0; i < strips; i++) {
      var sy = i * part, up = Math.max(0, (anchorY - sy) / anchorY); // 1 at the head, 0 at the anchor
      var dx = o.lean * s * Math.pow(up, 1.6) * (o.flip ? -1 : 1) + (o.skirt || 0) * s * Math.max(0, 1 - up * 2.6); // the hem swings
      ctx.drawImage(src, 0, sy, src.width, part + 1, dx - cx, sy - anchorY, src.width, part + 1);
    }
    ctx.restore();
  }

  /* ---------- sets and furniture ---------- */

  function room(ctx, W, H, t) {
    var u = Math.min(W, H) / 720, floor = H * 0.68;
    ctx.fillStyle = '#d29a55'; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#a8532c'; ctx.fillRect(0, H * 0.5, W, floor - H * 0.5);
    ctx.fillStyle = '#7d4d28'; ctx.fillRect(0, floor, W, H - floor);
    ctx.lineWidth = 4 * u; ctx.strokeStyle = INK;
    ctx.fillStyle = '#8a5a2b'; ctx.fillRect(0, 0, W, H * 0.1);
    for (var x = 0; x < W; x += 60 * u) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H * 0.1); ctx.stroke(); }
    [0.035, 0.1].forEach(function (y) { ctx.fillStyle = '#c9944c'; ctx.fillRect(0, H * y - 11 * u, W, 22 * u); ctx.strokeRect(-9, H * y - 11 * u, W + 18, 22 * u); });
    ctx.strokeStyle = '#f7e7c8'; ctx.lineWidth = 3 * u;
    [H * 0.13, H * 0.5].forEach(function (y) {
      ctx.beginPath(); for (var k = 0; k <= W / (24 * u) + 1; k++) ctx.lineTo(k * 24 * u, y + (k % 2 ? 18 * u : 0)); ctx.stroke();
    });
    ctx.strokeStyle = INK; ctx.lineWidth = 5 * u;
    shape(ctx, [[W * 0.08, floor], [W * 0.08, H * 0.24], [W * 0.34, H * 0.24], [W * 0.34, floor]], '#6b3f1f');
    ctx.beginPath(); ctx.moveTo(W * 0.21, H * 0.24); ctx.lineTo(W * 0.21, floor); ctx.stroke();
    var wx = W * 0.64, wy = H * 0.22, ww = W * 0.28, wh = H * 0.18;
    ctx.fillStyle = '#bfe3f7'; ctx.fillRect(wx, wy, ww, wh);
    blob(ctx, wx + ww * 0.75, wy + wh * 0.28, ww * 0.34, wh * 0.28, '#4f9a4a');
    ctx.fillStyle = '#b9d65c'; ctx.fillRect(wx, wy + wh * 0.75, ww, wh * 0.25);
    ctx.strokeStyle = '#6b3f1f'; ctx.lineWidth = 16 * u; ctx.strokeRect(wx, wy, ww, wh);
    ctx.lineWidth = 7 * u; ctx.beginPath(); ctx.moveTo(wx + ww / 2, wy); ctx.lineTo(wx + ww / 2, wy + wh); ctx.stroke();
    var lx = W * 0.5 + Math.sin(t * 1.3) * 5 * u;
    ctx.lineWidth = 4 * u; ctx.strokeStyle = INK; ctx.beginPath(); ctx.moveTo(W * 0.5, H * 0.1); ctx.lineTo(lx, H * 0.16); ctx.stroke();
    var glow = ctx.createRadialGradient(lx, H * 0.19, 5, lx, H * 0.19, 150 * u);
    glow.addColorStop(0, 'rgba(255,214,110,0.75)'); glow.addColorStop(1, 'rgba(255,214,110,0)');
    ctx.fillStyle = glow; ctx.fillRect(lx - 150 * u, H * 0.19 - 150 * u, 300 * u, 300 * u);
    blob(ctx, lx, H * 0.19, 24 * u, 36 * u, '#ffe08a');
    shape(ctx, [[lx - 30 * u, H * 0.19 - 34 * u], [lx + 30 * u, H * 0.19 - 34 * u], [lx, H * 0.19 - 56 * u]], '#5a3a1a');
  }

  function table(ctx, x, y, w, H, u) { // a table with a cloth down to the floor
    ctx.lineWidth = 4 * u; ctx.strokeStyle = INK;
    shape(ctx, [[x - w / 2, y], [x + w / 2, y], [x + w / 2 + 14 * u, H * 0.94], [x - w / 2 - 14 * u, H * 0.94]], '#2f7d6b');
    shape(ctx, [[x - w / 2 - 12 * u, y - 16 * u], [x + w / 2 + 12 * u, y - 16 * u], [x + w / 2 + 12 * u, y + 14 * u], [x - w / 2 - 12 * u, y + 14 * u]], '#b07a43');
    ctx.fillStyle = '#f2c14e'; ctx.fillRect(x - w / 2 - 6 * u, y + 46 * u, w + 12 * u, 14 * u);
  }

  function eating(ctx, c, x, y, mouthX, mouthY, t, u, side) {
    var cycle = (t % 1.8) / 1.8, up = cycle < 0.4 ? cycle / 0.4 : cycle < 0.55 ? 1 : Math.max(0, 1 - (cycle - 0.55) / 0.35);
    var px = x + side * 34 * u;
    ctx.lineWidth = 4 * u; ctx.strokeStyle = INK;
    blob(ctx, px, y - 14 * u, 70 * u, 20 * u, '#f8fafc');
    blob(ctx, px, y - 24 * u, 42 * u, 16 * u, '#fffbea');
    blob(ctx, px + 16 * u, y - 30 * u, 13 * u, 9 * u, '#d97706');
    var fromX = x + side * 96 * u, fromY = y - 140 * u;
    var hx = px + (mouthX - px) * up, hy = y - 34 * u + (mouthY + 16 * u - y + 34 * u) * up;
    ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.moveTo(fromX, fromY); ctx.lineTo(x + side * 128 * u, y - 24 * u); ctx.lineTo(hx + side * 14 * u, hy + 12 * u);
    ctx.strokeStyle = INK; ctx.lineWidth = 36 * u; ctx.stroke(); ctx.strokeStyle = c.p.sleeve; ctx.lineWidth = 28 * u; ctx.stroke();
    ctx.restore();
    ctx.lineWidth = 3 * u; blob(ctx, hx, hy, 18 * u, 14 * u, c.p.skin, -0.4 * side);
    blob(ctx, hx - side * 12 * u, hy - 9 * u, 8 * u, 7 * u, '#fffbea');
    return cycle > 0.45 && cycle < 0.95 ? Math.abs(Math.sin(t * 11)) * 0.35 : up > 0.8 ? 0.8 : 0; // open, then chew
  }

  function reading(ctx, c, x, y, t, u) {
    var flip = (t % 3.2) > 2.85 ? ((t % 3.2) - 2.85) / 0.35 : 0, top = y - 118 * u;
    ctx.lineWidth = 4 * u; ctx.strokeStyle = INK;
    shape(ctx, [[x - 104 * u, top], [x, top + 22 * u], [x + 104 * u, top], [x + 104 * u, y - 14 * u], [x, y + 6 * u], [x - 104 * u, y - 14 * u]], '#b91c1c');
    shape(ctx, [[x - 94 * u, top + 8 * u], [x, top + 28 * u], [x, y - 4 * u], [x - 94 * u, y - 22 * u]], '#fffdf3');
    shape(ctx, [[x + 94 * u, top + 8 * u], [x, top + 28 * u], [x, y - 4 * u], [x + 94 * u, y - 22 * u]], '#fffdf3');
    ctx.save(); ctx.strokeStyle = '#9ca3af'; ctx.lineWidth = 3 * u;
    [-1, 1].forEach(function (s) { for (var i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(x + s * 14 * u, top + (46 + i * 16) * u); ctx.lineTo(x + s * 80 * u, top + (32 + i * 16) * u); ctx.stroke(); } });
    ctx.restore();
    if (flip) shape(ctx, [[x, top + 28 * u], [x + 94 * u * Math.cos(flip * Math.PI), top + (8 - 40 * Math.sin(flip * Math.PI)) * u], [x + 94 * u * Math.cos(flip * Math.PI), y - (22 + 40 * Math.sin(flip * Math.PI)) * u], [x, y - 4 * u]], '#f5f0dc');
    blob(ctx, x - 104 * u, y - 44 * u, 17 * u, 22 * u, c.p.skin); blob(ctx, x + 104 * u, y - 44 * u, 17 * u, 22 * u, c.p.skin);
  }

  function broom(ctx, x, y, t, u, side) {
    var swing = Math.sin(t * 5) * 46 * u;
    ctx.save(); ctx.lineCap = 'round'; ctx.strokeStyle = '#8a5a2b'; ctx.lineWidth = 12 * u;
    ctx.beginPath(); ctx.moveTo(x + side * 20 * u, y - 280 * u); ctx.lineTo(x + side * 130 * u + swing, y - 70 * u); ctx.stroke();
    ctx.strokeStyle = '#c99a45'; ctx.lineWidth = 6 * u;
    for (var i = -4; i <= 4; i++) { ctx.beginPath(); ctx.moveTo(x + side * 130 * u + swing, y - 74 * u); ctx.lineTo(x + side * 140 * u + swing + i * 13 * u, y + 2 * u); ctx.stroke(); }
    ctx.restore();
  }

  function bed(ctx, W, H, u) {
    var top = H * 0.735;
    ctx.lineWidth = 5 * u; ctx.strokeStyle = INK;
    ctx.fillStyle = '#3b2416'; ctx.fillRect(W * 0.03, top + 90 * u, W * 0.94, H * 0.93 - top - 90 * u);
    [0.015, 0.945].forEach(function (x) { shape(ctx, [[W * x, top - 120 * u], [W * (x + 0.04), top - 120 * u], [W * (x + 0.04), H * 0.93], [W * x, H * 0.93]], '#6b3f1f'); });
    shape(ctx, [[W * 0.03, top - 10 * u], [W * 0.97, top - 10 * u], [W * 0.97, top + 90 * u], [W * 0.03, top + 90 * u]], '#f3e8d2');
    shape(ctx, [[W * 0.02, top + 90 * u], [W * 0.98, top + 90 * u], [W * 0.98, top + 130 * u], [W * 0.02, top + 130 * u]], '#8a5a2b');
  }

  function quilt(ctx, x0, x1, H, u) {
    var top = H * 0.735, w = x1 - x0;
    ctx.lineWidth = 5 * u; ctx.strokeStyle = INK;
    ctx.beginPath(); ctx.moveTo(x0, top + 100 * u); ctx.lineTo(x0, top - 6 * u);
    ctx.bezierCurveTo(x0 + w * 0.25, top - 70 * u, x0 + w * 0.75, top - 38 * u, x1, top - 22 * u);
    ctx.lineTo(x1, top + 100 * u); ctx.closePath(); ctx.fillStyle = '#c0456a'; ctx.fill(); ctx.stroke();
    var colors = ['#f2c14e', '#2f7d6b', '#e8784a', '#6d5bd0'];
    for (var i = 0; i < 6; i++) blob(ctx, x0 + w * (0.09 + i * 0.165), top + (i % 2 ? 34 : 56) * u, 20 * u, 20 * u, colors[i % 4]);
  }

  /* ---------- the picture of two friends on a bed ---------- */

  function friends(ctx, plan, kit, t, now) {
    var W = kit.W, H = kit.H, img = kit.cast.art.duo, beat = now.beat;
    var spots = [{ x: 263, top: 712, lip: 733, end: 750, half: 24 }, { x: 527, top: 712, lip: 737, end: 754, half: 27 }];
    var names = plan.cast.map(function (m) { return m.name; }), speaker = beat.speaker ? names.indexOf(beat.speaker) % 2 : -1;
    var open = speaker >= 0 ? root.CCVideo.openness(kit, beat, now.inBeat) : 0;
    var frame = canvas(img.width, img.height), g = frame.getContext('2d');
    g.drawImage(img, 0, 0);
    spots.forEach(function (m, n) {
      var amount = n === speaker ? 0.12 + 0.88 * open : 0.12, columns = 24, step = m.half * 2 / columns;
      for (var i = 0; i < columns; i++) {
        var u = (i + 0.5) / columns * 2 - 1, d = (m.lip - m.top) * Math.pow(Math.max(0, 1 - u * u), 0.6);
        if (d < 1) continue;
        var x = m.x - m.half + i * step;
        g.drawImage(img, x, m.top, step + 0.6, d, x, m.top, step + 0.6, d * amount); // the open part, squeezed
        g.drawImage(img, x, m.top + d, step + 0.6, m.end - m.top - d, x, m.top + d * amount, step + 0.6, m.end - m.top - d * amount); // chin follows
      }
    });
    var cover = Math.max(W / img.width, H / img.height), ease = Math.min(1, now.inBeat / 0.5);
    var zoom = 1 + 0.05 * Math.min(1, now.inScene / now.sceneLength) + (speaker >= 0 ? 0.14 * ease : 0);
    var fx = speaker >= 0 ? spots[speaker].x : img.width / 2, fy = speaker >= 0 ? 760 : img.height / 2;
    var s = cover * zoom;
    var dx = Math.min(0, Math.max(W - img.width * s, W / 2 - (img.width / 2 + (fx - img.width / 2) * 0.45 * ease) * s));
    var dy = Math.min(0, Math.max(H - img.height * s, H / 2 - (img.height / 2 + (fy - img.height / 2) * 0.6 * ease) * s));
    ctx.drawImage(frame, dx, dy, img.width * s, img.height * s);
  }

  /* ---------- a moment of the story ---------- */

  function setOf(scene, stage) {
    var bg = scene.background;
    if (/market|shop/.test(bg)) return 'market';
    if (/village|park|playground/.test(bg)) return 'yard';
    if (/home|bedroom|restaurant/.test(bg)) return scene.cast.some(function (n) { return stage[n].task === 'cook' || stage[n].task === 'sweep'; }) ? 'yard' : 'room';
    return bg;
  }

  function frame(ctx, plan, kit, t, now) {
    var W = kit.W, H = kit.H, scene = now.scene, beat = now.beat, clock = kit.live ? kit.live.clock : t;
    if (scene.background === 'duo') { friends(ctx, plan, kit, t, now); return; }
    var video = root.CCVideo, tall = H > W, u = Math.min(W, H) / 720, floor = H * 0.9;
    var stage = video.staging(scene, scene.beats.indexOf(beat)), where = setOf(scene, stage);
    var count = scene.cast.length, slots = count === 1 ? [0.5] : count === 2 ? [0.28, 0.72] : [0.18, 0.5, 0.82];
    var manHeight = H * (tall ? 0.62 : 0.8);

    // The camera: wide while someone is doing something, closer while people just talk.
    function wide(b) {
      var at = video.staging(scene, scene.beats.indexOf(b));
      return scene.cast.some(function (n) { return at[n].moving || at[n].task || at[n].sit; }) || count > 2;
    }
    var index = scene.beats.indexOf(beat), closeZoom = count === 1 ? 1.5 : 1.27;
    var target = wide(beat) ? 1 : closeZoom, before = index > 0 ? (wide(scene.beats[index - 1]) ? 1 : closeZoom) : target;
    var blend = Math.min(1, now.inBeat / 0.6); blend = blend * blend * (3 - 2 * blend);
    var zoom = before + (target - before) * blend + 0.03 * Math.min(1, now.inScene / now.sceneLength);
    var headY = floor - manHeight * 0.74, fx = W / 2, faceY = headY;
    // A close shot of the speaker for a strong feeling and for every second spoken line.
    var said = scene.beats.slice(0, index + 1).filter(function (b) { return b.speaker; }).length;
    var who = beat.speaker ? scene.cast.indexOf(beat.speaker) : -1;
    var lying = scene.cast.some(function (n) { return stage[n].lie; });
    if (lying) { zoom = 1.18; faceY = H * 0.7; }
    var close = who >= 0 && !stage[beat.speaker].moving && !stage[beat.speaker].task &&
      (said % 3 === 0 || (said % 2 === 0 && /angry|surprised/.test(beat.expression)));
    if (close) {
      var lead = PEOPLE[kit.cast.who[beat.speaker]];
      if (lead && lead.views && (stage[beat.speaker].sit || stage[beat.speaker].lie)) lead = PEOPLE[lead.views.sit];
      if (lead && stage[beat.speaker].lie) { zoom = 1.6; fx = W * (slots[who] <= 0.5 ? 0.3 : 0.7); faceY = H * 0.69; }
      else if (lead) {
        zoom = (tall ? 1.85 : 1.7) + 0.08 * Math.min(1, now.inBeat / beat.duration);
        var size = manHeight * lead.size / (lead.feet - lead.top);
        fx = W * slots[who];
        faceY = stage[beat.speaker].sit && !lead.ratio ? H * 0.76 - (((lead.waist || (lead.legs ? 880 : 760))) - lead.mouth[1]) * size : floor - (lead.feet - lead.mouth[1]) * size;
        faceY += H * 0.05;
      }
    }
    fx = Math.min(W - W / 2 / zoom, Math.max(W / 2 / zoom, fx));
    var fy = Math.min(H - H * 0.55 / zoom, Math.max(H * 0.45 / zoom, faceY));
    ctx.save();
    ctx.translate(W / 2, H * 0.45); ctx.scale(zoom, zoom); ctx.translate(-fx, -fy);

    if (where === 'room') room(ctx, W, H, clock);
    else if (where === 'yard') video.courtyard(ctx, W, H);
    else if (where === 'market') video.bazaar(ctx, W, H);
    else ctx.drawImage(kit.backgrounds[scene.background], 0, 0, W, H);

    var people = scene.cast.map(function (name, i) {
      var st = stage[name], id = kit.cast.who[name];
      var c = id ? { p: PEOPLE[id], pic: kit.cast.art[id] } : null;
      if (c) c.buf = (kit.cast.bufs || (kit.cast.bufs = {}))[name] || (kit.cast.bufs[name] = canvas(1, 1));
      return { name: name, i: i, st: st, c: c, home: W * slots[i] };
    }).filter(function (a) { return a.st.here; });

    // Farthest first: people behind a bed, then the bed, then the rest.
    people.sort(function (a, b) { return (a.st.lie ? 2 : a.st.sit ? 0 : 1) - (b.st.lie ? 2 : b.st.sit ? 0 : 1); });
    var bedDrawn = false;

    people.forEach(function (a) {
      var st = a.st, name = a.name, talking = beat.speaker === name;
      var open = talking ? video.openness(kit, beat, now.inBeat) : 0;
      var x = a.home, y = floor, depth = 1, step = 0, walking = false, dir = 0, move = st.moving;
      if (move) {
        var span = Math.min(beat.duration, move.fast ? 1.4 : 2.6), go = Math.min(1, now.inBeat / span), ease = go * go * (3 - 2 * go);
        var door = where === 'yard' && move.door;
        var side = a.home < W / 2 ? -1 : 1, outside = door ? W * 0.73 : side < 0 ? -W * 0.32 : W * 1.32;
        if (move.type === 'enter') { x = outside + (a.home - outside) * ease; if (door) depth = 0.55 + 0.45 * ease; dir = a.home > outside ? 1 : -1; walking = go < 1; }
        else { x = a.home + (outside - a.home) * ease; if (door) depth = 1 - 0.45 * ease; dir = outside > a.home ? 1 : -1; walking = go < 1; if (go >= 1) return; }
        if (door) y = floor - (1 - depth) * H * 0.55;
        if (walking) step = Math.sin(clock * (move.fast ? 12 : 7.5));
      }
      if (!a.c) { // a cat or a dog keeps its drawn look
        var sprite = kit.sprites[name + '|' + video.expressionFor(beat, name)];
        video.drawCharacter(ctx, sprite, root.CCArt.WIDTH[kit.people[name].appearance.bodyShape], root.CCArt.pose(walking ? 'walking' : talking ? 'talking' : 'idle', clock), x, y, manHeight * 0.45);
        return;
      }
      var c = a.c, p = c.p, main = p, view = '';
      if (p.views) {
        var away = walking && move.type === 'leave' && move.door;
        view = st.lie ? 'sit' : away || (st.back && !walking) ? 'back' : st.sit && !walking && st.task !== 'cook' ? 'sit' : ''; // lying needs the front face
        if (view) { p = PEOPLE[main.views[view]]; c = { p: p, pic: kit.cast.art[main.views[view]], buf: c.buf }; }
      }
      var k = manHeight * main.size * (p.ratio || 1) * depth / (main.feet - main.top), s = Math.min(1, Math.max(0.25, k * zoom));
      var others = count > 1 ? (a.home < W / 2 ? 1 : a.home > W / 2 ? -1 : 0) : 0;
      var facing = walking ? dir : st.back ? -others : others;
      var flip = facing !== 0 && p.face !== 0 && facing !== p.face;
      var toward = (others || 1);
      var mood = talking ? beat.expression : '';
      var lean = Math.sin(clock * 1.3 + a.i * 2) * 5, lift = 0, breathe = 1 + 0.005 * Math.sin(clock * 2.1 + a.i * 2);
      if (talking) { lean = Math.sin(clock * 3.2) * 14 + toward * 16; lift = open * 5 * u; }
      if (mood === 'angry') lean = toward * 30 + Math.sin(clock * 14) * 9;
      if (mood === 'sad') { lean = toward * 8 + Math.sin(clock * 1.4) * 5; breathe *= 0.985; }
      if (mood === 'surprised') lift += Math.max(0, Math.sin(Math.min(1, now.inBeat / 0.45) * Math.PI)) * 26 * u;
      if (mood === 'laughing') lift += Math.abs(Math.sin(clock * 9)) * 10 * u;
      if (walking) { lean = dir * 18; lift = Math.abs(step) * 14 * u * depth; }
      var hand = walking ? step : talking ? Math.sin(clock * 5.2) : 0.12 * Math.sin(clock * 1.5 + a.i);
      var tilt = Math.sin(clock * 1.1 + a.i * 2) * 0.012, brow = 0, frown = 0, happyEyes = false;
      if (talking) { tilt = Math.sin(clock * 2.7) * 0.04; brow = -Math.max(0, Math.sin(clock * 3.3)) * 7; }
      else if (beat.speaker && others) tilt = others * 0.025 + Math.max(0, Math.sin(clock * 2 + a.i)) * 0.015; // listening, with small nods
      if (mood === 'angry') { frown = 0.24; brow = 4; tilt = Math.sin(clock * 12) * 0.025; }
      if (mood === 'sad') { frown = -0.24; brow = -3; tilt = -toward * 0.06; }
      if (mood === 'surprised') { brow = -12; tilt = -0.02; }
      if (mood === 'laughing') { brow = -6; tilt = Math.sin(clock * 9) * 0.035; happyEyes = (clock % 1.6) < 0.9; }
      if (!talking && beat.speaker && beat.expression === 'surprised') brow = -9;
      var pose = { s: s, step: step, hand: hand, open: open, clock: clock, offset: a.i * 1.3, noLegs: false, closed: happyEyes, talking: talking,
        tilt: flip ? -tilt : tilt, brow: brow, frown: frown };

      if (st.lie) {
        if (!bedDrawn) { bed(ctx, W, H, u); bedDrawn = true; }
        var left = a.home <= W / 2, turn = left ? -1.3 : 1.3; // head on the pillow at the near end
        var px = left ? W * 0.27 : W * 0.73, py = H * 0.735 - 50 * u;
        var headK = Math.min(k, W * 0.0010);
        ctx.lineWidth = 4 * u; ctx.strokeStyle = INK;
        blob(ctx, px, py + 14 * u, 100 * u, 44 * u, '#ffffff', left ? 0.1 : -0.1);
        pose.noLegs = true; pose.closed = happyEyes || (/sleep|ঘুমা/i.test(beat.text) && !talking); pose.tilt = 0; pose.s = Math.min(1, headK * zoom * 1.2);
        var made = compose(c, pose);
        ctx.save();
        ctx.translate(px, py - 20 * u); ctx.rotate(turn); ctx.scale(headK / pose.s, headK / pose.s);
        var keep = (p.mouth[1] + 190) * pose.s;
        ctx.drawImage(made.canvas, 0, 0, made.canvas.width, keep, -made.pad - p.mouth[0] * pose.s, -(p.mouth[1] - 40) * pose.s, made.canvas.width, keep);
        ctx.restore();
        var from = left ? px + 70 * u : W * 0.04, to = left ? W * 0.96 : px - 70 * u;
        var partner = people.some(function (q) { return q !== a && q.st.lie; });
        if (!partner) quilt(ctx, from, to, H, u);
        else if (people.filter(function (q) { return q.st.lie; }).pop() === a) quilt(ctx, W * 0.27 + 34 * u, W * 0.73 - 34 * u, H, u); // one quilt for two
        return;
      }

      if (st.task === 'cook') { // squatting by the stove
        pose.noLegs = true;
        var madeCook = compose(c, pose), sideCook = others || 1;
        ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, floor - 8 * u); ctx.clip();
        place(ctx, c, madeCook, { s: s, scale: k, x: x, y: floor + 60 * u, anchor: 930, lean: Math.sin(clock * 2.6) * 22 + sideCook * 30, flip: flip, breathe: breathe });
        ctx.restore();
        video.stove(ctx, x + sideCook * 120 * u, floor, u * 1.3, clock);
        return;
      }

      if (st.sit && !walking && view === 'sit' && !st.task) { // a real sitting picture: whole body on a stool
        var seatY = floor - (p.feet - 735) * k;
        var mid = x + 20 * k * (flip ? -1 : 1);
        ctx.lineWidth = 4 * u; ctx.strokeStyle = INK;
        [-1, 1].forEach(function (side) { shape(ctx, [[mid + side * 190 * k, seatY], [mid + side * 150 * k, seatY], [mid + side * 160 * k, floor - 30 * k], [mid + side * 200 * k, floor - 30 * k]], '#7a4a24'); });
        shape(ctx, [[mid - 230 * k, seatY - 26 * k], [mid + 230 * k, seatY - 26 * k], [mid + 230 * k, seatY + 22 * k], [mid - 230 * k, seatY + 22 * k]], '#b07a43');
        ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.beginPath(); ctx.ellipse(mid, floor - 6 * k, 260 * k, 28 * k, 0, 0, 7); ctx.fill();
        var madeReal = compose(c, pose);
        place(ctx, c, madeReal, { s: s, scale: k, x: x, y: floor - lift, anchor: p.feet, lean: lean * 0.5, flip: flip, breathe: breathe });
        return;
      }

      if (st.sit && !walking) { // on a stool behind a table
        pose.noLegs = true; pose.step = 0;
        var topY = H * 0.76, waist = p.waist || (p.legs ? 880 : 760);
        var chew = 0;
        ctx.save(); ctx.beginPath(); ctx.rect(-W, -H, W * 3, topY + H); ctx.clip();
        var eatingNow = st.task === 'eat';
        var mouthX = x + (p.mouth[0] - W0 / 2) * k * (flip ? -1 : 1), mouthY = topY - (waist - p.mouth[1]) * k - lift;
        if (eatingNow) { var cycle = (clock % 1.8) / 1.8; chew = cycle > 0.45 && cycle < 0.95 ? Math.abs(Math.sin(clock * 11)) * 0.35 : cycle > 0.3 && cycle <= 0.45 ? 0.8 : 0; }
        pose.open = Math.max(open, chew); if (st.task === 'read' && !talking) pose.hand = 0;
        var madeSit = compose(c, pose);
        place(ctx, c, madeSit, { s: s, scale: k, x: x, y: topY - lift, anchor: waist, lean: st.task === 'read' && !talking ? toward * 6 + Math.sin(clock * 1.2) * 4 : lean, flip: flip, breathe: breathe });
        ctx.restore();
        var tableWidth = Math.min(390 * u, W * (count > 2 ? 0.3 : 0.44));
        table(ctx, x, topY, tableWidth, H, u);
        if (eatingNow) eating(ctx, c, x, topY, mouthX, mouthY, clock, u, -(others || 1));
        else if (st.task === 'read') reading(ctx, c, x, topY - 6 * u, clock, u);
        else { ctx.lineWidth = 3 * u; ctx.strokeStyle = INK; blob(ctx, x + (others || 1) * 60 * u, topY - 34 * u, 20 * u, 22 * u, '#f8fafc'); }
        return;
      }

      ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.beginPath(); ctx.ellipse(x, y, 230 * k, 26 * k, 0, 0, 7); ctx.fill();
      if (st.task === 'sweep') lean = (others || 1) * 60 + Math.sin(clock * 5) * 30;
      var madeStand = compose(c, pose);
      place(ctx, c, madeStand, { s: s, scale: k, x: x, y: y - lift, anchor: p.feet, lean: lean, flip: flip, breathe: breathe, skirt: walking && p.sway ? step * p.sway : 0 });
      if (st.task === 'sweep') broom(ctx, x, y, clock, u, others || 1);
    });
    if (kit.animals && where === 'yard') video.flock(ctx, kit, clock);
    ctx.restore();
  }

  root.CCCast = { PEOPLE: PEOPLE, prepare: prepare, frame: frame, assign: assign };
})(window);
