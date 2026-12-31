/* Draws a scene on a 2D canvas. Shared by the editor, preview, thumbnails and (later) animation and export. */
(function (root) {
  'use strict';

  var assets = root.CCSceneAssets, art = root.CCArt;
  var SIZES = { '9:16': [720, 1280], '16:9': [1280, 720] };
  var FONT = 'system-ui, "Noto Sans Bengali", sans-serif';

  function size(ratio) { var s = SIZES[ratio] || SIZES['9:16']; return { w: s[0], h: s[1] }; }
  function svgUrl(svg) { return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg); }

  /* One Renderer per screen; its image cache is freed with it. */
  function Renderer(onLoad) { this.cache = new Map(); this.onLoad = onLoad || function () {}; }

  Renderer.prototype.image = function (key, source) {
    var entry = this.cache.get(key);
    if (entry) return entry;
    var self = this, img = new Image();
    entry = { img: img, ready: false };
    entry.done = new Promise(function (resolve) {
      img.onload = function () { entry.ready = true; resolve(); self.onLoad(); };
      img.onerror = function () { console.warn('Image failed to load', key.slice(0, 60)); resolve(); };
    });
    img.src = source();
    this.cache.set(key, entry);
    return entry;
  };

  Renderer.prototype.background = function (scene) {
    var s = size(scene.aspectRatio), bg = scene.background;
    if (bg.type === 'custom' && scene.assets[bg.id]) return this.image('a:' + bg.id, function () { return scene.assets[bg.id]; });
    var id = assets.BACKGROUNDS[bg.id] ? bg.id : 'park';
    return this.image('bg:' + id + scene.aspectRatio, function () { return svgUrl(assets.backgroundSvg(id, s.w, s.h)); });
  };

  Renderer.prototype.element = function (scene, el) {
    if (el.type === 'character') {
      var ch = scene.characterCache[el.characterId];
      if (!ch) return null;
      return this.image('c:' + el.characterId + ':' + ch.updatedAt, function () { return svgUrl(art.svg(ch)); });
    }
    if (el.type === 'object') {
      if (el.assetId) return scene.assets[el.assetId] ? this.image('a:' + el.assetId, function () { return scene.assets[el.assetId]; }) : null;
      return this.image('o:' + el.objectId, function () { return svgUrl(assets.objectSvg(el.objectId)); });
    }
    return null;
  };

  var measure = document.createElement('canvas').getContext('2d');

  function textLayout(el, maxWidth) {
    measure.font = 'bold ' + el.fontSize + 'px ' + FONT;
    var lines = [];
    String(el.text || ' ').split('\n').forEach(function (paragraph) {
      var line = '';
      paragraph.split(' ').forEach(function (word) {
        var next = line ? line + ' ' + word : word;
        if (measure.measureText(next).width <= maxWidth) { line = next; return; }
        if (line) lines.push(line);
        line = '';
        // Break very long words between characters, keeping combined letters together.
        var parts = root.Intl && Intl.Segmenter ? Array.from(new Intl.Segmenter().segment(word), function (x) { return x.segment; }) : Array.from(word);
        parts.forEach(function (ch) {
          if (line && measure.measureText(line + ch).width > maxWidth) { lines.push(line); line = ''; }
          line += ch;
        });
      });
      lines.push(line);
    });
    var width = Math.max.apply(null, lines.map(function (l) { return measure.measureText(l).width; }).concat([el.fontSize]));
    var lh = el.fontSize * 1.4, pad = el.fontSize * 0.6;
    return { lines: lines, lh: lh, pad: pad, textWidth: width, w: width + pad * 2, h: lines.length * lh + pad * 2 };
  }

  /* Unscaled size of an element, centred on (x, y). */
  Renderer.prototype.bounds = function (scene, el) {
    if (el.type === 'text') { var l = textLayout(el, size(scene.aspectRatio).w * 0.8); return { w: l.w, h: l.h }; }
    if (el.type === 'character') return { w: 400, h: 624 };
    if (el.objectId && assets.OBJECTS[el.objectId]) return { w: assets.OBJECTS[el.objectId].w, h: assets.OBJECTS[el.objectId].h };
    return { w: el.width || 300, h: el.height || 300 };
  };

  function bubble(ctx, el, l) {
    var w = l.w, h = l.h, x = -w / 2, y = -h / 2, rad = Math.min(28, h / 2);
    if (el.style === 'none') return;
    ctx.lineWidth = 5; ctx.strokeStyle = '#2b2438';
    ctx.fillStyle = el.style === 'caption' ? 'rgba(10,14,28,0.75)' : '#ffffff';
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, el.style === 'thought' ? h / 2 : rad);
    ctx.fill();
    if (el.style !== 'caption') ctx.stroke();
    if (el.style === 'speech') {
      ctx.beginPath(); ctx.moveTo(-18, y + h - 3); ctx.lineTo(-34, y + h + 34); ctx.lineTo(20, y + h - 3); ctx.fill();
      ctx.beginPath(); ctx.moveTo(-18, y + h); ctx.lineTo(-34, y + h + 34); ctx.lineTo(20, y + h); ctx.stroke();
    }
    if (el.style === 'thought') {
      [[-30, 18, 13], [-50, 40, 8]].forEach(function (d) {
        ctx.beginPath(); ctx.arc(d[0], y + h + d[1], d[2], 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      });
    }
  }

  function drawText(ctx, el, maxWidth) {
    var l = textLayout(el, maxWidth);
    bubble(ctx, el, l);
    ctx.font = 'bold ' + el.fontSize + 'px ' + FONT;
    ctx.textBaseline = 'middle';
    ctx.textAlign = el.align;
    ctx.fillStyle = el.color;
    var x = el.align === 'left' ? -l.textWidth / 2 : el.align === 'right' ? l.textWidth / 2 : 0;
    l.lines.forEach(function (line, i) { ctx.fillText(line, x, -l.h / 2 + l.pad + l.lh * (i + 0.5)); });
  }

  /* Elements are drawn in array order: the last one is on top. */
  Renderer.prototype.draw = function (ctx, scene, selectedId) {
    var self = this, s = size(scene.aspectRatio);
    ctx.clearRect(0, 0, s.w, s.h);
    var bg = this.background(scene);
    if (bg.ready) { // cover the frame without stretching
      var k = Math.max(s.w / bg.img.width, s.h / bg.img.height);
      ctx.drawImage(bg.img, (s.w - bg.img.width * k) / 2, (s.h - bg.img.height * k) / 2, bg.img.width * k, bg.img.height * k);
    }
    scene.elements.forEach(function (el) {
      ctx.save();
      ctx.translate(el.x, el.y);
      ctx.rotate(el.rotation * Math.PI / 180);
      ctx.scale(el.scale, el.scale);
      var b = self.bounds(scene, el);
      if (el.type === 'text') drawText(ctx, el, s.w * 0.8);
      else {
        var entry = self.element(scene, el);
        if (entry && entry.ready) ctx.drawImage(entry.img, -b.w / 2, -b.h / 2, b.w, b.h);
      }
      if (el.id === selectedId) {
        ctx.lineWidth = 4 / el.scale;
        ctx.setLineDash([14 / el.scale, 8 / el.scale]);
        ctx.strokeStyle = '#2563eb';
        ctx.strokeRect(-b.w / 2, -b.h / 2, b.w, b.h);
      }
      ctx.restore();
    });
  };

  /* Resolve once every image the scene needs has loaded. */
  Renderer.prototype.ready = function (scene) {
    var self = this;
    var all = [this.background(scene)].concat(scene.elements.map(function (el) { return self.element(scene, el); }));
    return Promise.all(all.filter(Boolean).map(function (e) { return e.done; }));
  };

  /* Topmost element under a point given in scene coordinates. */
  Renderer.prototype.hit = function (scene, x, y) {
    for (var i = scene.elements.length - 1; i >= 0; i--) {
      var el = scene.elements[i], b = this.bounds(scene, el);
      var a = -el.rotation * Math.PI / 180, dx = x - el.x, dy = y - el.y;
      var lx = (dx * Math.cos(a) - dy * Math.sin(a)) / el.scale, ly = (dx * Math.sin(a) + dy * Math.cos(a)) / el.scale;
      if (Math.abs(lx) <= b.w / 2 && Math.abs(ly) <= b.h / 2) return el;
    }
    return null;
  };

  root.CCRenderer = { Renderer: Renderer, size: size };
})(window);
