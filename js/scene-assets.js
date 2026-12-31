/* Original SVG backgrounds, props and starter templates. Pure functions, no DOM. */
(function (root) {
  'use strict';

  var O = '#2b2438';
  function r(x, y, w, h, fill, rx, sw) { return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="' + (rx || 0) + '" fill="' + fill + '" stroke="' + O + '" stroke-width="' + (sw === undefined ? 4 : sw) + '"/>'; }
  function flat(x, y, w, h, fill) { return r(x, y, w, h, fill, 0, 0); }
  function c(x, y, rad, fill, sw) { return '<circle cx="' + x + '" cy="' + y + '" r="' + rad + '" fill="' + fill + '" stroke="' + O + '" stroke-width="' + (sw === undefined ? 4 : sw) + '"/>'; }
  function p(d, fill, sw, stroke) { return '<path d="' + d + '" fill="' + fill + '" stroke="' + (stroke || O) + '" stroke-width="' + (sw === undefined ? 4 : sw) + '" stroke-linecap="round" stroke-linejoin="round"/>'; }
  function t(x, y, text, size, fill) { return '<text x="' + x + '" y="' + y + '" font-family="sans-serif" font-weight="bold" font-size="' + size + '" text-anchor="middle" fill="' + (fill || O) + '">' + text + '</text>'; }
  /* Place a drawing whose origin is its bottom centre. */
  function at(x, y, s, inner) { return '<g transform="translate(' + x + ' ' + y + ') scale(' + s + ')">' + inner + '</g>'; }

  /* ---------- props: each drawn inside a w x h box ---------- */

  var tree = r(105, 190, 50, 140, '#8B5A2B', 10) + c(75, 150, 65, '#3FA34D') + c(185, 150, 65, '#3FA34D') + c(130, 90, 80, '#4FB35D') + c(130, 170, 60, '#4FB35D', 0);
  var car = p('M15 130L20 90Q25 75 50 72L90 30Q100 20 120 20L200 20Q218 20 230 34L262 72Q300 76 305 100L305 130Z', '#E5484D') + p('M100 68L122 36L155 36L155 68ZM170 68L170 36L204 36L232 68Z', '#BFE3FF') + c(80, 132, 30, '#333') + c(80, 132, 12, '#ccc') + c(242, 132, 30, '#333') + c(242, 132, 12, '#ccc');
  var house = r(40, 120, 220, 160, '#FCE7B0') + p('M20 125L150 20L280 125Z', '#C2413B') + r(125, 190, 55, 90, '#8B5A2B', 8) + c(167, 238, 5, '#FACC15', 2) + r(60, 160, 48, 48, '#BFE3FF', 4) + r(195, 160, 48, 48, '#BFE3FF', 4) + p('M84 160V208M60 184H108M219 160V208M195 184H243', 'none', 3);

  var OBJECTS = {
    table: { label: 'Table', w: 300, h: 170, svg: r(20, 40, 24, 126, '#A0673A', 4) + r(256, 40, 24, 126, '#A0673A', 4) + r(4, 14, 292, 34, '#C98A55', 8) },
    chair: { label: 'Chair', w: 150, h: 230, svg: r(24, 6, 22, 220, '#A0673A', 6) + r(24, 16, 90, 30, '#C98A55', 8) + r(24, 60, 90, 24, '#C98A55', 8) + r(110, 140, 20, 86, '#A0673A', 5) + r(20, 122, 118, 28, '#C98A55', 8) },
    tree: { label: 'Tree', w: 260, h: 334, svg: tree },
    flower: { label: 'Flower', w: 100, h: 170, svg: p('M50 70V166', 'none', 8, '#2F855A') + p('M50 130Q20 100 14 122Q28 142 50 130ZM50 112Q80 84 88 104Q74 124 50 112Z', '#4FB35D') + c(50, 22, 18, '#F472B6') + c(78, 44, 18, '#F472B6') + c(68, 76, 18, '#F472B6') + c(32, 76, 18, '#F472B6') + c(22, 44, 18, '#F472B6') + c(50, 52, 18, '#FACC15') },
    ball: { label: 'Ball', w: 140, h: 140, svg: c(70, 70, 66, '#fff') + p('M70 4Q20 30 30 116Q46 134 70 136Q52 70 70 4Z', '#EF4444') + p('M70 4Q130 34 112 116Q94 134 70 136Q96 70 70 4Z', '#3B82F6') + c(70, 70, 66, 'none') },
    book: { label: 'Book', w: 170, h: 130, svg: p('M10 28Q48 10 85 30Q122 10 160 28L160 116Q122 100 85 120Q48 100 10 116Z', '#3B82F6') + p('M20 24Q52 12 85 32Q118 12 150 24L150 104Q118 92 85 110Q52 92 20 104Z', '#fff') + p('M85 32V110M34 44L70 50M34 62L70 68M100 50L136 44M100 68L136 62', 'none', 3) },
    schoolbag: { label: 'School bag', w: 170, h: 200, svg: p('M55 50Q55 8 85 8Q115 8 115 50', 'none', 12, '#5B21B6') + r(18, 40, 134, 155, '#8B5CF6', 36) + r(38, 110, 94, 66, '#A78BFA', 14) + p('M38 132H132M85 132V146', 'none') },
    car: { label: 'Car', w: 320, h: 165, svg: car },
    house: { label: 'House', w: 300, h: 284, svg: house },
    lamp: { label: 'Lamp', w: 130, h: 260, svg: r(58, 80, 14, 160, '#6B7280') + r(28, 234, 74, 22, '#4B5563', 8) + p('M32 12H98L124 96H6Z', '#FBBF24') + c(65, 100, 11, '#FEF3C7') },
    cup: { label: 'Cup', w: 130, h: 120, svg: p('M94 42Q128 40 122 66Q116 86 90 84', 'none', 10) + p('M14 26H100L90 108Q88 114 80 114H34Q26 114 24 108Z', '#14B8A6') + p('M34 6q-8 8 0 14M58 4q-8 8 0 14M82 6q-8 8 0 14', 'none', 4, '#9CA3AF') },
    plate: { label: 'Food plate', w: 240, h: 120, svg: '<ellipse cx="120" cy="80" rx="114" ry="36" fill="#fff" stroke="' + O + '" stroke-width="4"/><ellipse cx="120" cy="76" rx="84" ry="23" fill="#E5E7EB"/>' + p('M52 80Q60 30 112 56Q130 80 90 90Z', '#FFF7D6') + p('M118 74Q126 36 160 46Q192 62 168 84Q140 94 118 74Z', '#D97706') + c(176, 80, 14, '#EF4444') + c(96, 86, 12, '#22C55E') }
  };

  function objectSvg(id) {
    var o = OBJECTS[id];
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + o.w + ' ' + o.h + '" width="' + o.w + '" height="' + o.h + '">' + o.svg + '</svg>';
  }
  function prop(id, x, y, s) { var o = OBJECTS[id]; return at(x, y, s, '<g transform="translate(' + -o.w / 2 + ' ' + -o.h + ')">' + o.svg + '</g>'); }

  /* ---------- backgrounds ---------- */

  // k: W, H, G (floor line), u (size unit), x(fraction of width)
  function sky(k, top, ground) {
    return flat(0, 0, k.W, k.H, top || '#BDE4FF') + c(k.x(0.86), k.H * 0.1, 46 * k.u, '#FDE047', 0) + cloud(k, 0.2, 0.12) + cloud(k, 0.6, 0.2) + flat(0, k.G, k.W, k.H - k.G, ground);
  }
  function cloud(k, fx, fy) { return at(k.x(fx), k.H * fy, k.u, '<g fill="#fff"><circle cx="0" cy="0" r="34"/><circle cx="40" cy="-14" r="44"/><circle cx="84" cy="0" r="32"/><rect x="0" y="0" width="84" height="32"/></g>'); }
  function room(k, wall, floor) {
    var s = flat(0, 0, k.W, k.H, wall) + flat(0, k.G, k.W, k.H - k.G, floor) + p('M0 ' + k.G + 'H' + k.W, 'none', 6);
    for (var i = 1; i < 4; i++) s += p('M0 ' + (k.G + (k.H - k.G) * i / 4) + 'H' + k.W, 'none', 2, '#00000033');
    return s;
  }
  function windowAt(k, fx, y) { return at(k.x(fx), y, k.u, r(-90, -160, 180, 160, '#BDE4FF', 6, 10) + p('M0 -160V0M-90 -80H90', 'none', 8) + c(45, -125, 20, '#FDE047', 0)); }
  function building(k, fx, w, h, color, sign) {
    var s = r(-w / 2, -h, w, h, color, 4);
    for (var y = -h + 24; y < -130; y += 72) for (var x = -w / 2 + 22; x < w / 2 - 40; x += 62) s += r(x, y, 38, 46, '#FEF9C3', 3, 3);
    s += r(-30, -86, 60, 86, '#7C4A2D', 6);
    if (sign) s += r(-w / 2 + 8, -126, w - 16, 34, '#fff', 6) + t(0, -101, sign, 26);
    return at(k.x(fx), k.G, k.u, s);
  }
  function stall(k, fx, color, goods) {
    var s = r(-105, -200, 12, 200, '#8B5A2B') + r(93, -200, 12, 200, '#8B5A2B') + r(-115, -90, 230, 90, '#C98A55', 6);
    for (var i = 0; i < 6; i++) s += p('M' + (-120 + i * 40) + ' -230h40v42q-20 22 -40 0z', i % 2 ? '#fff' : color);
    for (var j = 0; j < 7; j++) s += c(-78 + j * 26, -102, 17, goods[j % goods.length], 3);
    return at(k.x(fx), k.G + 50 * k.u, k.u, s);
  }
  function hut(k, fx) { return at(k.x(fx), k.G + 20 * k.u, k.u, r(-100, -130, 200, 130, '#D9A066') + p('M-135 -115L0 -240L135 -115Z', '#B7791F') + p('M-90 -130L-20 -215M-40 -125L10 -225M20 -130L40 -200', 'none', 3) + r(-28, -84, 56, 84, '#6B3F22', 6) + r(45, -90, 34, 34, '#3B2A20', 3)); }

  var BACKGROUNDS = {
    home: ['Home', function (k) { return room(k, '#FDE9C8', '#C98A55') + windowAt(k, 0.24, k.G - 220 * k.u) + at(k.x(0.68), k.G - 250 * k.u, k.u, r(-55, -80, 110, 80, '#fff', 4, 8) + p('M-40 -14L-8 -52L14 -30L28 -44L40 -14Z', '#4FB35D', 3)) + at(k.x(0.5), k.G + 24 * k.u, k.u, r(-170, -180, 340, 100, '#E5677A', 30) + r(-190, -110, 70, 100, '#D9485F', 24) + r(120, -110, 70, 100, '#D9485F', 24) + r(-130, -100, 260, 70, '#EF7F8F', 14)) + prop('lamp', k.x(0.9), k.G + 20 * k.u, k.u); }],
    bedroom: ['Bedroom', function (k) { return room(k, '#D9D6FF', '#B98A62') + windowAt(k, 0.74, k.G - 230 * k.u) + at(k.x(0.34), k.G + 60 * k.u, k.u, r(-190, -220, 30, 220, '#8B5A2B', 8) + r(-170, -120, 370, 80, '#fff', 14) + r(-60, -126, 260, 92, '#3B82F6', 14) + r(-152, -154, 90, 46, '#FEF3C7', 20) + r(180, -90, 22, 90, '#8B5A2B', 5)) + prop('lamp', k.x(0.84), k.G + 30 * k.u, k.u * 0.8); }],
    school: ['School', function (k) { return sky(k, '#BDE4FF', '#8FCF7A') + at(k.x(0.5), k.G, k.u, r(-250, -220, 500, 220, '#F6C177', 4) + p('M-80 -220L0 -300L80 -220Z', '#C2413B') + r(-80, -220, 160, 220, '#FCD9A0') + r(-64, -212, 128, 38, '#fff', 4) + t(0, -185, 'SCHOOL', 28) + r(-36, -96, 72, 96, '#7C4A2D', 4) + c(0, -140, 22, '#fff') + p('M0 -154V-140H12', 'none') + [-215, -145, 107, 177].map(function (x) { return r(x, -185, 40, 50, '#BFE3FF') + r(x, -100, 40, 50, '#BFE3FF'); }).join('') + p('M0 -300V-370', 'none', 6) + p('M0 -370H60V-336H0Z', '#EF4444')) + p('M' + k.x(0.4) + ' ' + k.H + 'L' + k.x(0.46) + ' ' + k.G + 'H' + k.x(0.54) + 'L' + k.x(0.6) + ' ' + k.H + 'Z', '#E7D3AE'); }],
    classroom: ['Classroom', function (k) { var bw = Math.min(k.W * 0.82, 640 * k.u); return room(k, '#FFF1CF', '#C9996B') + r(k.W / 2 - bw / 2, k.G - 330 * k.u, bw, 220 * k.u, '#1F6F50', 8, 12) + t(k.W / 2, k.G - 235 * k.u, 'A B C   1 2 3', 44 * k.u, '#fff') + p('M' + (k.W / 2 - 90 * k.u) + ' ' + (k.G - 180 * k.u) + 'h' + 180 * k.u, 'none', 4, '#fff') + prop('table', k.x(0.22), k.G + 110 * k.u, k.u * 0.8) + prop('table', k.x(0.78), k.G + 110 * k.u, k.u * 0.8) + prop('book', k.x(0.22), k.G - 16 * k.u, k.u * 0.6); }],
    park: ['Park', function (k) { return sky(k, '#BDE4FF', '#7FC96B') + p('M' + k.x(0.3) + ' ' + k.H + 'C' + k.x(0.5) + ' ' + (k.G + 120 * k.u) + ' ' + k.x(0.4) + ' ' + (k.G + 60 * k.u) + ' ' + k.x(0.52) + ' ' + k.G + 'H' + k.x(0.6) + 'C' + k.x(0.56) + ' ' + (k.G + 90 * k.u) + ' ' + k.x(0.75) + ' ' + (k.G + 140 * k.u) + ' ' + k.x(0.7) + ' ' + k.H + 'Z', '#E7D3AE') + prop('tree', k.x(0.14), k.G + 30 * k.u, k.u) + prop('tree', k.x(0.88), k.G + 10 * k.u, k.u * 0.85) + at(k.x(0.36), k.G + 46 * k.u, k.u, r(-80, -40, 12, 40, '#555') + r(68, -40, 12, 40, '#555') + r(-95, -56, 190, 18, '#B7791F', 4) + r(-95, -100, 190, 18, '#B7791F', 4)) + prop('flower', k.x(0.8), k.G + 100 * k.u, k.u * 0.6); }],
    playground: ['Playground', function (k) { return sky(k, '#C7ECFF', '#E9CF8F') + at(k.x(0.27), k.G + 50 * k.u, k.u, p('M-110 0L-70 -250H70L110 0', 'none', 14, '#3B82F6') + p('M-30 -250V-80M30 -250V-80', 'none', 5) + r(-45, -84, 90, 18, '#EF4444', 6)) + at(k.x(0.74), k.G + 50 * k.u, k.u, p('M-90 0V-190M-40 0V-190M-90 -50H-40M-90 -100H-40M-90 -150H-40', 'none', 10, '#6B7280') + p('M-40 -190C30 -190 40 -20 130 -16L130 4C10 4 10 -160 -40 -160Z', '#F59E0B') + r(-100, -204, 70, 18, '#22C55E', 4)) + prop('ball', k.x(0.52), k.G + 120 * k.u, k.u * 0.6); }],
    village: ['Village', function (k) { return sky(k, '#BDE4FF', '#86C66A') + p('M0 ' + k.G + 'Q' + k.x(0.25) + ' ' + (k.G - 190 * k.u) + ' ' + k.x(0.55) + ' ' + k.G + 'Q' + k.x(0.8) + ' ' + (k.G - 150 * k.u) + ' ' + k.W + ' ' + k.G + 'Z', '#5FA95A') + hut(k, 0.24) + hut(k, 0.72) + prop('tree', k.x(0.95), k.G + 30 * k.u, k.u * 0.9) + '<ellipse cx="' + k.x(0.5) + '" cy="' + (k.G + (k.H - k.G) * 0.65) + '" rx="' + 170 * k.u + '" ry="' + 46 * k.u + '" fill="#60A5FA" stroke="' + O + '" stroke-width="4"/>'; }],
    city: ['City Street', function (k) { return sky(k, '#BDE4FF', '#9CA3AF') + building(k, 0.1, 170, 360, '#94A3D8') + building(k, 0.36, 180, 270, '#E8A87C') + building(k, 0.63, 170, 420, '#7FB7BE') + building(k, 0.9, 180, 300, '#C79BD1') + flat(0, k.G + 60 * k.u, k.W, k.H - k.G - 60 * k.u, '#4B5563') + p('M0 ' + (k.G + 60 * k.u + (k.H - k.G - 60 * k.u) / 2) + 'H' + k.W, 'none', 8 * k.u, '#FDE047').replace('/>', ' stroke-dasharray="' + 50 * k.u + ' ' + 40 * k.u + '"/>') + prop('car', k.x(0.72), k.G + 150 * k.u, k.u * 0.9); }],
    restaurant: ['Restaurant', function (k) { return room(k, '#B9483F', '#7A4A2A') + r(k.x(0.5) - 160 * k.u, k.G - 350 * k.u, 320 * k.u, 70 * k.u, '#FEF3C7', 10) + t(k.x(0.5), k.G - 302 * k.u, 'RESTAURANT', 40 * k.u) + windowAt(k, 0.18, k.G - 80 * k.u) + windowAt(k, 0.82, k.G - 80 * k.u) + prop('table', k.x(0.5), k.G + 120 * k.u, k.u) + prop('plate', k.x(0.43), k.G - 24 * k.u, k.u * 0.55) + prop('cup', k.x(0.6), k.G - 36 * k.u, k.u * 0.55) + prop('chair', k.x(0.2), k.G + 120 * k.u, k.u * 0.85); }],
    forest: ['Forest', function (k) { var s = flat(0, 0, k.W, k.H, '#A7DCC0') + flat(0, k.G, k.W, k.H - k.G, '#4C8C4A'); [0.02, 0.2, 0.38, 0.55, 0.73, 0.92].forEach(function (f, i) { s += prop('tree', k.x(f), k.G + (i % 2 ? 0 : 30) * k.u, k.u * (i % 2 ? 1.3 : 1)); }); return s + prop('flower', k.x(0.16), k.G + 130 * k.u, k.u * 0.55) + prop('flower', k.x(0.84), k.G + 100 * k.u, k.u * 0.55) + at(k.x(0.64), k.G + 110 * k.u, k.u, r(-9, -34, 18, 34, '#FEF3C7') + p('M-40 -30Q0 -90 40 -30Z', '#EF4444') + c(-10, -50, 6, '#fff', 0) + c(14, -42, 5, '#fff', 0)); }],
    beach: ['Beach', function (k) { var sea = k.G - 130 * k.u; return sky(k, '#AEE1FF', '#F5D99B') + flat(0, sea, k.W, k.G - sea, '#2E9BD6') + p('M0 ' + (sea + 50 * k.u) + 'q30 -18 60 0t60 0t60 0t60 0M' + k.x(0.55) + ' ' + (sea + 90 * k.u) + 'q30 -18 60 0t60 0t60 0', 'none', 6, '#fff') + at(k.x(0.2), k.G + 80 * k.u, k.u, p('M0 0L14 -200', 'none', 10) + p('M-105 -180Q14 -330 133 -180Z', '#EF4444') + p('M-30 -184Q14 -290 58 -184Z', '#fff')) + at(k.x(0.86), k.G + 30 * k.u, k.u, p('M0 0Q-30 -130 10 -260', 'none', 24, '#8B5A2B') + p('M10 -260Q-80 -310 -120 -220Q-50 -260 10 -260ZM10 -260Q40 -350 120 -300Q50 -300 10 -260ZM10 -260Q100 -270 110 -180Q60 -240 10 -260ZM10 -260Q-60 -360 -100 -320Q-30 -310 10 -260Z', '#2F9E58')) + prop('ball', k.x(0.55), k.G + 100 * k.u, k.u * 0.5); }],
    shop: ['Shop', function (k) { var s = room(k, '#CDEBE3', '#D6D3D1') + r(k.x(0.5) - 110 * k.u, k.G - 420 * k.u, 220 * k.u, 66 * k.u, '#F59E0B', 10) + t(k.x(0.5), k.G - 374 * k.u, 'SHOP', 40 * k.u); [0.24, 0.76].forEach(function (f) { var g = r(-120, -300, 240, 300, '#A0673A', 6); [0, 1, 2].forEach(function (row) { g += r(-108, -288 + row * 96, 216, 80, '#7C4A2D', 3); ['#EF4444', '#3B82F6', '#FACC15', '#22C55E', '#EC4899'].forEach(function (col, i) { g += r(-100 + i * 42, -260 + row * 96 + (i % 2) * 10, 30, 52 - (i % 2) * 10, col, 5, 3); }); }); s += at(k.x(f), k.G + 10 * k.u, k.u, g); }); return s + at(k.x(0.5), k.G + 90 * k.u, k.u, r(-130, -120, 260, 120, '#60A5FA', 10) + r(-145, -140, 290, 30, '#1D4ED8', 6)); }],
    market: ['Market', function (k) { return sky(k, '#FFE3B8', '#C9A77C') + building(k, 0.15, 200, 300, '#D6A77A') + building(k, 0.85, 200, 260, '#B9C48C') + stall(k, 0.24, '#EF4444', ['#EF4444', '#F97316']) + stall(k, 0.76, '#22C55E', ['#22C55E', '#FACC15', '#A855F7']); }]
  };

  function backgroundSvg(id, W, H) {
    var u = Math.min(W, H) / 720;
    var k = { W: W, H: H, G: H * 0.66, u: u, x: function (f) { return W * f; } };
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" height="' + H + '">' + BACKGROUNDS[id][1](k) + '</svg>';
  }

  // items: [object id or 'text', fx, fy, size relative to width, or text]
  var TEMPLATES = {
    schoolDay: { label: 'School Morning', background: 'school', items: [['schoolbag', 0.2, 0.86, 0.17], ['text', 0.5, 0.12, 'সুপ্রভাত! Good morning!']] },
    parkPlay: { label: 'Play in the Park', background: 'park', items: [['ball', 0.55, 0.85, 0.15], ['text', 0.5, 0.12, 'চলো খেলি!']] },
    lunch: { label: 'Lunch Time', background: 'home', items: [['table', 0.5, 0.82, 0.55], ['plate', 0.42, 0.74, 0.22], ['cup', 0.64, 0.73, 0.11]] },
    beachDay: { label: 'Beach Day', background: 'beach', items: [['book', 0.75, 0.88, 0.18], ['text', 0.5, 0.12, 'What a sunny day!']] },
    homework: { label: 'Homework', background: 'bedroom', items: [['chair', 0.8, 0.82, 0.18], ['table', 0.65, 0.85, 0.34], ['book', 0.65, 0.74, 0.16]] }
  };

  root.CCSceneAssets = { OBJECTS: OBJECTS, BACKGROUNDS: BACKGROUNDS, TEMPLATES: TEMPLATES, objectSvg: objectSvg, backgroundSvg: backgroundSvg };
})(window);
