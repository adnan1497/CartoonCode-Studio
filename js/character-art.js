/* SVG character parts and action poses. No DOM or storage code, so later phases can reuse it.
   All styling is inline presentation attributes, so the SVG can be drawn onto a canvas. */
(function (root) {
  'use strict';

  var OUT = '#2b2438'; // outline colour

  var OPTIONS = {
    type: { boy: 'Boy', girl: 'Girl', cat: 'Cat', dog: 'Dog' },
    faceShape: { round: 'Round', oval: 'Oval', square: 'Soft square', heart: 'Heart' },
    eyeStyle: { round: 'Round', oval: 'Tall', dot: 'Dot', lashes: 'Lashes' },
    eyebrows: { thin: 'Thin', thick: 'Thick', arched: 'Arched', none: 'None' },
    nose: { button: 'Button', small: 'Small', triangle: 'Triangle', wide: 'Wide' },
    mouth: { smile: 'Smile', line: 'Straight', small: 'Small', grin: 'Grin' },
    hairStyle: { none: 'None', short: 'Short', spiky: 'Spiky', curly: 'Curly', long: 'Long', ponytail: 'Ponytail', buns: 'Two buns' },
    bodyShape: { regular: 'Regular', slim: 'Slim', chubby: 'Chubby' },
    shirtStyle: { tee: 'T-shirt', stripes: 'Striped', hoodie: 'Hoodie', collar: 'Collar' },
    bottomStyle: { pants: 'Pants', shorts: 'Shorts', skirt: 'Skirt' },
    shoeStyle: { sneakers: 'Sneakers', boots: 'Boots', sandals: 'Sandals' },
    glasses: { none: 'None', round: 'Round', square: 'Square', sun: 'Sunglasses' },
    hat: { none: 'None', cap: 'Cap', party: 'Party hat', beanie: 'Beanie', crown: 'Crown' },
    backpack: { none: 'None', classic: 'Backpack' },
    extra: { none: 'None', bowtie: 'Bow tie', scarf: 'Scarf', bow: 'Hair bow', medal: 'Medal' },
    expression: { neutral: 'Neutral', happy: 'Happy', sad: 'Sad', angry: 'Angry', surprised: 'Surprised', laughing: 'Laughing' },
    action: { idle: 'Idle', walking: 'Walking', running: 'Running', talking: 'Talking', waving: 'Waving', jumping: 'Jumping', sitting: 'Sitting', eating: 'Eating', laughing: 'Laughing', crying: 'Crying' }
  };

  var BASE = {
    faceShape: 'round', skinColor: '#F2C49B', eyeStyle: 'round', eyeColor: '#3B2A20', eyebrows: 'thin',
    nose: 'button', mouth: 'smile', hairStyle: 'short', hairColor: '#35251D', bodyShape: 'regular',
    accessories: { glasses: 'none', hat: 'none', backpack: 'none', extra: 'none', hatColor: '#E5484D', backpackColor: '#8B5CF6', extraColor: '#F59E0B' },
    clothing: { shirtStyle: 'tee', shirt: '#1677FF', bottomStyle: 'shorts', pants: '#26364A', shoeStyle: 'sneakers', shoes: '#FFFFFF' }
  };

  // What changes when the character type changes.
  var TYPE_LOOK = {
    boy: { skinColor: '#F2C49B', hairStyle: 'short', nose: 'button' },
    girl: { skinColor: '#F2C49B', hairStyle: 'ponytail', nose: 'small' },
    cat: { skinColor: '#F5A64A', hairStyle: 'none', nose: 'triangle' },
    dog: { skinColor: '#C98F5A', hairStyle: 'none', nose: 'wide' }
  };

  function defaults(type) {
    var a = JSON.parse(JSON.stringify(BASE));
    Object.assign(a, TYPE_LOOK[type] || TYPE_LOOK.boy);
    if (type === 'girl') { a.eyeStyle = 'lashes'; a.clothing.shirt = '#EC4899'; a.clothing.bottomStyle = 'skirt'; a.clothing.pants = '#6D28D9'; }
    if (type === 'cat') { a.eyeColor = '#2F855A'; a.clothing.shirt = '#10B981'; }
    if (type === 'dog') { a.clothing.shirt = '#EF4444'; }
    return a;
  }

  function shade(hex, amount) { // amount -1..1: darker or lighter
    var n = parseInt(hex.slice(1), 16);
    return '#' + [16, 8, 0].map(function (s) {
      var c = (n >> s) & 255;
      c = Math.round(amount < 0 ? c * (1 + amount) : c + (255 - c) * amount);
      return (c < 16 ? '0' : '') + c.toString(16);
    }).join('');
  }

  function path(d, fill, stroke, width, extra) {
    return '<path d="' + d + '" fill="' + fill + '" stroke="' + (stroke || OUT) + '" stroke-width="' + (width === undefined ? 4 : width) + '" stroke-linecap="round" stroke-linejoin="round"' + (extra || '') + '/>';
  }
  function line(d, color, width) { return path(d, 'none', color, width); }
  function ellipse(cx, cy, rx, ry, fill, width) {
    return '<ellipse cx="' + cx + '" cy="' + cy + '" rx="' + rx + '" ry="' + ry + '" fill="' + fill + '" stroke="' + OUT + '" stroke-width="' + (width === undefined ? 4 : width) + '"/>';
  }
  function dot(cx, cy, r, fill) { return '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="' + fill + '"/>'; }
  function group(name, inner) { return '<g data-part="' + name + '">' + inner + '</g>'; }
  function animal(type) { return type === 'cat' || type === 'dog'; }

  /* ---------- head ---------- */

  var FACES = {
    round: 'M200 88C262 88 302 130 302 190C302 250 258 290 200 290C142 290 98 250 98 190C98 130 138 88 200 88Z',
    oval: 'M200 82C252 82 288 126 288 188C288 252 248 298 200 298C152 298 112 252 112 188C112 126 148 82 200 82Z',
    square: 'M200 90C270 90 298 114 298 180L298 210C298 268 268 288 200 288C132 288 102 268 102 210L102 180C102 114 130 90 200 90Z',
    heart: 'M200 90C266 90 306 126 302 180C298 236 234 296 200 296C166 296 102 236 98 180C94 126 134 90 200 90Z'
  };

  function ears(type, a) {
    var skin = a.skinColor;
    if (type === 'cat') {
      return path('M112 140L108 58L178 98Z', skin) + path('M288 140L292 58L222 98Z', skin) +
        path('M124 114L122 80L152 98Z', '#F9A8B8', 'none', 0) + path('M276 114L278 80L248 98Z', '#F9A8B8', 'none', 0);
    }
    if (type === 'dog') return ''; // floppy ears are drawn in front of the face
    return ellipse(101, 195, 17, 23, skin) + ellipse(299, 195, 17, 23, skin);
  }

  function dogEars(a) {
    var c = shade(a.skinColor, -0.35);
    return path('M128 108C84 100 60 150 68 214C72 248 108 244 116 214C122 180 130 150 150 118Z', c) +
      path('M272 108C316 100 340 150 332 214C328 248 292 244 284 214C278 180 270 150 250 118Z', c);
  }

  function hairBack(a) {
    var c = a.hairColor;
    if (a.hairStyle === 'long') return path('M200 70C110 70 78 140 84 220C88 290 76 320 92 340C130 356 270 356 308 340C324 320 312 290 316 220C322 140 290 70 200 70Z', c);
    if (a.hairStyle === 'ponytail') return path('M270 112C350 100 372 170 344 232C336 258 350 280 362 284C318 300 290 262 304 222C314 188 306 158 272 150Z', c);
    if (a.hairStyle === 'buns') return ellipse(108, 100, 40, 40, c) + ellipse(292, 100, 40, 40, c);
    return '';
  }

  function hairFront(a) {
    var c = a.hairColor;
    var cap = 'M98 188C90 110 136 74 200 74C264 74 310 110 302 188C290 160 280 140 262 128C230 152 164 156 128 138C112 152 104 168 98 188Z';
    if (a.hairStyle === 'none') return '';
    if (a.hairStyle === 'spiky') return path('M100 180L86 128L122 134L114 78L158 100L174 52L206 92L246 56L250 100L298 82L284 130L318 138L300 180C286 146 266 130 244 126C210 142 160 142 132 132C118 146 106 160 100 180Z', c);
    if (a.hairStyle === 'curly') {
      return [[110, 156], [118, 118], [146, 92], [182, 80], [220, 80], [256, 94], [282, 120], [290, 156]].map(function (p) {
        return ellipse(p[0], p[1], 28, 28, c);
      }).join('') + [[146, 116], [182, 106], [220, 106], [254, 118]].map(function (p) { return dot(p[0], p[1], 24, c); }).join('');
    }
    return path(cap, c) + line('M150 104C170 94 196 90 220 94', shade(c, 0.3), 6);
  }

  function brows(a, expression) {
    if (a.eyebrows === 'none') return '';
    var color = a.hairStyle === 'none' ? OUT : shade(a.hairColor, -0.2);
    var width = a.eyebrows === 'thick' ? 10 : 5;
    var lift = { surprised: -14, laughing: -4, happy: -3 }[expression] || 0;
    var outer = 0, inner = 0;
    if (expression === 'angry') { outer = -8; inner = 10; }
    if (expression === 'sad') { outer = 6; inner = -10; }
    var bend = a.eyebrows === 'arched' ? -18 : -5;
    function brow(x1, x2, y1, y2) {
      return line('M' + x1 + ' ' + (y1 + lift) + 'Q' + (x1 + x2) / 2 + ' ' + ((y1 + y2) / 2 + bend + lift) + ' ' + x2 + ' ' + (y2 + lift), color, width);
    }
    return brow(134, 176, 154 + outer, 154 + inner) + brow(224, 266, 154 + inner, 154 + outer);
  }

  function eyes(a, expression) {
    if (expression === 'laughing') return line('M138 192Q156 170 174 192', OUT, 7) + line('M226 192Q244 170 262 192', OUT, 7);
    var big = expression === 'surprised' ? 1.2 : 1;
    function eye(cx, dir) {
      var y = 188, s = '';
      if (a.eyeStyle === 'dot') s = ellipse(cx, y, 11 * big, 12 * big, a.eyeColor, 3) + dot(cx + 3, y - 4, 4, '#fff');
      else {
        var rx = (a.eyeStyle === 'oval' ? 16 : 20) * big, ry = (a.eyeStyle === 'oval' ? 28 : 22) * big;
        s = ellipse(cx, y, rx, ry, '#fff') + dot(cx, y + 2, 12, a.eyeColor) + dot(cx, y + 2, 6, '#111') + dot(cx + 5, y - 4, 4, '#fff');
        if (a.eyeStyle === 'lashes') s += line('M' + (cx + dir * 14) + ' ' + (y - 17) + 'l' + dir * 13 + ' -10M' + (cx + dir * 19) + ' ' + (y - 7) + 'l' + dir * 14 + ' -3', OUT, 5);
      }
      return s;
    }
    var tear = expression === 'sad' ? path('M140 212q-10 16 0 22q10 -6 0 -22z', '#7DD3FC', '#0284C7', 2) : '';
    return eye(156, -1) + eye(244, 1) + tear;
  }

  function nose(a, type) {
    var fill = animal(type) ? (type === 'cat' ? '#F472B6' : '#3A2A2A') : shade(a.skinColor, -0.12);
    if (a.nose === 'small') return animal(type) ? ellipse(200, 222, 8, 6, fill, 2) : line('M196 224q6 5 11 -1', shade(a.skinColor, -0.4), 4);
    if (a.nose === 'triangle') return path('M188 215L212 215L200 229Z', fill, OUT, 3);
    if (a.nose === 'wide') return ellipse(200, 221, 19, 12, fill, 3) + dot(194, 217, 3, '#ffffff99');
    return ellipse(200, 221, 11, 10, fill, 3);
  }

  function openMouth() { return path('M178 244Q200 238 222 244Q218 276 200 276Q182 276 178 244Z', '#7A2135') + path('M189 268Q200 256 212 268Q200 278 189 268Z', '#FB7185', 'none', 0); }

  function restMouth(a, expression) {
    if (expression === 'sad') return line('M176 262Q200 240 224 262', OUT, 5);
    if (expression === 'angry') return path('M176 262Q200 238 224 262Q200 252 176 262Z', '#7A2135');
    if (expression === 'surprised') return ellipse(200, 258, 15, 19, '#7A2135');
    if (expression === 'laughing') return path('M160 240Q200 248 240 240Q234 284 200 284Q166 284 160 240Z', '#7A2135') + path('M178 275Q200 258 222 275Q200 288 178 275Z', '#FB7185', 'none', 0);
    var happy = expression === 'happy';
    if (a.mouth === 'line') return line(happy ? 'M176 250Q200 264 224 250' : 'M180 254L220 254', OUT, 5);
    if (a.mouth === 'small') return line(happy ? 'M186 248Q200 266 214 248' : 'M188 252Q200 260 212 252', OUT, 5);
    if (a.mouth === 'grin') return path(happy ? 'M164 240Q200 244 236 240Q224 278 200 278Q176 278 164 240Z' : 'M170 244L230 244Q220 270 200 270Q180 270 170 244Z', '#fff') + line('M176 255Q200 260 224 255', OUT, 2);
    return line(happy ? 'M168 242Q200 284 232 242' : 'M176 246Q200 266 224 246', OUT, 5);
  }

  function muzzle(a, type) {
    if (!animal(type)) return dot(130, 232, 14, '#ff6b8155') + dot(270, 232, 14, '#ff6b8155');
    var light = shade(a.skinColor, 0.65);
    var s = '<ellipse cx="200" cy="245" rx="62" ry="42" fill="' + light + '"/>';
    if (type === 'cat') s += line('M140 232L76 220M140 248L78 254M260 232L324 220M260 248L322 254', OUT, 3);
    return s;
  }

  function glasses(a) {
    var g = a.accessories.glasses;
    if (g === 'none') return '';
    var fill = g === 'sun' ? '#111827dd' : '#ffffff22';
    function lens(x) {
      return g === 'round' ? ellipse(x, 188, 31, 31, fill, 6)
        : '<rect x="' + (x - 33) + '" y="163" width="66" height="50" rx="' + (g === 'sun' ? 20 : 8) + '" fill="' + fill + '" stroke="' + OUT + '" stroke-width="6"/>';
    }
    return lens(156) + lens(244) + line('M188 186Q200 178 212 186M123 184L102 180M277 184L298 180', OUT, 6);
  }

  function hat(a) {
    var h = a.accessories.hat, c = a.accessories.hatColor;
    if (h === 'cap') return path('M110 130C112 60 164 46 200 46C250 46 292 70 292 130Z', c) + path('M196 112C270 104 338 118 340 136C306 146 250 134 196 130Z', shade(c, -0.2)) + dot(200, 47, 9, shade(c, -0.3));
    if (h === 'party') return path('M150 110L204 8L254 112Q202 90 150 110Z', c) + line('M176 62L228 70M164 86L240 92', '#fff', 7) + ellipse(204, 10, 12, 12, '#FDE047', 3);
    if (h === 'beanie') return path('M106 140C100 42 300 42 294 140Z', c) + path('M102 122Q200 96 298 122L298 148Q200 124 102 148Z', shade(c, -0.2)) + ellipse(200, 62, 18, 18, shade(c, 0.35));
    if (h === 'crown') return path('M138 108L130 40L170 72L200 26L230 72L270 40L262 108Q200 88 138 108Z', '#FACC15') + dot(200, 76, 9, c);
    return '';
  }

  function head(type, a, expression) {
    var bow = a.accessories.extra === 'bow'
      ? path('M262 96L230 72L232 122ZM262 96L298 74L294 122Z', a.accessories.extraColor) + ellipse(262, 96, 11, 11, a.accessories.extraColor) : '';
    return group('head',
      group('ears', ears(type, a)) +
      path(FACES[a.faceShape], a.skinColor) +
      muzzle(a, type) +
      group('hair-front', hairFront(a)) +
      group('eyes', eyes(a, expression)) +
      group('eyebrows', brows(a, expression)) +
      group('nose', nose(a, type)) +
      '<g data-part="mouth">' + restMouth(a, expression) + '</g>' +
      '<g data-part="mouth-open" display="none">' + openMouth() + '</g>' +
      (type === 'dog' ? dogEars(a) : '') +
      group('glasses', glasses(a)) +
      hat(a) + bow);
  }

  /* ---------- body ---------- */

  var WIDTH = { slim: 46, regular: 56, chubby: 72 }; // half width of the torso

  function leg(side, a, type) {
    var x = 200 + side * 27, c = a.clothing, skin = a.skinColor, s;
    s = '<rect x="' + (x - 17) + '" y="420" width="34" height="122" rx="14" fill="' + skin + '" stroke="' + OUT + '" stroke-width="4"/>';
    if (c.bottomStyle === 'pants') s += path('M' + (x - 23) + ' 415L' + (x + 23) + ' 415L' + (x + 20) + ' 528L' + (x - 20) + ' 528Z', c.pants);
    if (c.bottomStyle === 'shorts') s += path('M' + (x - 25) + ' 415L' + (x + 25) + ' 415L' + (x + 23) + ' 470L' + (x - 23) + ' 470Z', c.pants);
    // One shoe is drawn pointing right, then mirrored for the left foot.
    var sole = shade(c.shoes, -0.3), shoe;
    var foot = 'M-20 532Q-20 522 0 522Q36 532 32 558L-20 558Z';
    if (c.shoeStyle === 'boots') shoe = path('M-21 496L21 496L21 530L34 540L32 558L-21 558Z', c.shoes) + line('M-18 508L18 508', sole, 6);
    else if (c.shoeStyle === 'sandals') shoe = path(foot, skin) + line('M-17 537L17 537', c.shoes, 9) + line('M-18 556L30 556', c.shoes, 9);
    else shoe = path(foot, c.shoes) + line('M-16 550L28 550', sole, 5);
    s += '<g transform="translate(' + x + ' 0) scale(' + side + ' 1)">' + shoe + '</g>';
    return group(side < 0 ? 'leg-left' : 'leg-right', s);
  }

  /* Drawn pointing down from the shoulder, then tilted: a tapered arm and a hand with a thumb and fingers.
     Light and shadow strokes give it a rounded, 3D-cartoon look. */
  function arm(side, a) {
    var w = WIDTH[a.bodyShape], x = 200 + side * (w - 6), c = a.clothing, skin = a.skinColor;
    var long = c.shirtStyle === 'hoodie' || c.shirtStyle === 'collar';
    var tube = long ? c.shirt : skin;
    var light = function (d, width) { return line(d, '#ffffff55', width); };
    var s = path('M-13 0C-14 25 -10 40 -10 50C-12 64 -8 82 -7 93L7 93C8 82 12 64 10 50C11 40 14 25 13 0Z', tube) +
      line('M7 12C7 35 5 50 6 60C7 70 4 80 3 88', shade(tube, -0.18), 4) + light('M-6 12C-7 35 -4 50 -5 60C-6 70 -3 80 -3 88', 4);
    // The hand is mirrored so that both thumbs face the body.
    s += '<g transform="scale(' + side + ' 1)">' +
      path('M-8 94C-17 97 -25 108 -22 117C-19 123 -13 119 -11 111Z', skin, OUT, 3) +
      path('M-8 91C-14 101 -15 113 -13 123C-12 131 -5 131 -5 124C-5 135 3 135 3 125C3 136 11 134 11 124C12 130 18 127 17 119C18 108 14 99 8 91Z', skin, OUT, 3) +
      line('M-5 123V113M3 124V113M11 123V114', shade(skin, -0.28), 2.5) + light('M-7 100C-10 107 -10 114 -9 120', 4) + '</g>';
    if (long) s += path('M-9 86L9 86L8 95L-8 95Z', shade(c.shirt, -0.2), OUT, 3);
    else s += path('M-16 -2C-19 18 -16 34 -14 43Q0 50 14 43C16 34 19 18 16 -2Q0 -14 -16 -2Z', c.shirt) +
      line('M9 6C11 18 10 30 9 40', shade(c.shirt, -0.2), 5) + light('M-9 6C-11 18 -10 30 -9 40', 5);
    return group(side < 0 ? 'arm-left' : 'arm-right', '<g transform="translate(' + x + ' 318) rotate(' + -side * 19 + ')">' + s + '</g>');
  }

  function torso(type, a) {
    var w = WIDTH[a.bodyShape], c = a.clothing, x = a.accessories.extra, xc = a.accessories.extraColor;
    var l = 200 - w, r = 200 + w, belly = a.bodyShape === 'chubby' ? 16 : 0;
    var shape = 'M' + (l + 8) + ' 304Q200 276 ' + (r - 8) + ' 304C' + (r + 6 + belly) + ' 350 ' + (r + belly) + ' 390 ' + r + ' 428Q200 442 ' + l + ' 428C' + (l - belly) + ' 390 ' + (l - 6 - belly) + ' 350 ' + (l + 8) + ' 304Z';
    var s = '';
    if (c.bottomStyle === 'skirt') s += path('M' + (l + 2) + ' 412L' + (r - 2) + ' 412L' + (r + 28) + ' 482Q200 500 ' + (l - 28) + ' 482Z', c.pants) + line('M' + (200 - 24) + ' 436L' + (200 - 36) + ' 484M224 436L236 484', shade(c.pants, -0.25), 4);
    s += path(shape, c.shirt);
    s += path('M' + l + ' 416Q200 430 ' + r + ' 416L' + r + ' 428Q200 442 ' + l + ' 428Z', c.pants);
    if (c.shirtStyle === 'stripes') s += line('M' + (l + 6) + ' 345Q200 358 ' + (r - 6) + ' 345M' + (l + 2) + ' 378Q200 392 ' + (r - 2) + ' 378', shade(c.shirt, 0.55), 12);
    if (c.shirtStyle === 'hoodie') s += path('M160 296Q200 344 240 296Q200 318 160 296Z', shade(c.shirt, -0.2)) + line('M186 320L182 356M214 320L218 356', '#fff', 4) + path('M172 372L228 372L240 408L160 408Z', shade(c.shirt, -0.1));
    if (c.shirtStyle === 'collar') s += path('M200 302L168 290L170 322ZM200 302L232 290L230 322Z', '#fff') + dot(200, 340, 5, OUT) + dot(200, 368, 5, OUT) + dot(200, 396, 5, OUT);
    if (c.shirtStyle === 'tee') s += line('M176 294Q200 316 224 294', shade(c.shirt, -0.3), 7);
    if (a.accessories.backpack !== 'none') {
      var strap = shade(a.accessories.backpackColor, -0.15);
      s += line('M' + (l + 20) + ' 298Q' + (l + 8) + ' 350 ' + (l + 16) + ' 390M' + (r - 20) + ' 298Q' + (r - 8) + ' 350 ' + (r - 16) + ' 390', strap, 12);
    }
    if (x === 'scarf') s += path('M148 284Q200 314 252 284L254 306Q200 338 146 306Z', xc) + path('M222 312L250 308L254 374L228 378Z', xc);
    if (x === 'bowtie') s += path('M200 308L170 292L170 326ZM200 308L230 292L230 326Z', xc) + ellipse(200, 308, 9, 9, xc);
    if (x === 'medal') s += line('M178 294L200 356L222 294', xc, 7) + ellipse(200, 366, 18, 18, '#FACC15');
    return group('torso', s);
  }

  function backpack(a) {
    if (a.accessories.backpack === 'none') return '';
    var c = a.accessories.backpackColor, w = WIDTH[a.bodyShape] + 34;
    return group('backpack', '<rect x="' + (200 - w) + '" y="300" width="' + w * 2 + '" height="128" rx="34" fill="' + c + '" stroke="' + OUT + '" stroke-width="4"/>' + line('M' + (200 - w + 16) + ' 396L' + (200 + w - 16) + ' 396', shade(c, -0.3), 6));
  }

  function tail(type, a) {
    if (type === 'cat') return group('tail', line('M240 420C330 440 350 380 322 340', OUT, 30) + line('M240 420C330 440 350 380 322 340', a.skinColor, 22));
    if (type === 'dog') return group('tail', line('M240 415Q310 408 322 356', OUT, 32) + line('M240 415Q310 408 322 356', shade(a.skinColor, -0.35), 24));
    return '';
  }

  /* Full standalone SVG document. Values must already be validated (see CCCharacters.normalize). */
  function svg(character) {
    var type = character.type, a = character.appearance;
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 -24 400 624" width="400" height="624">' +
      '<ellipse cx="200" cy="564" rx="105" ry="13" fill="#00000033"/>' +
      group('root',
        tail(type, a) + backpack(a) + group('hair-back', hairBack(a)) +
        leg(-1, a, type) + leg(1, a, type) + torso(type, a) + arm(-1, a) + arm(1, a) +
        head(type, a, character.expression)) +
      '</svg>';
  }

  /* ---------- actions ---------- */

  /* Pose of an action at time t (seconds). Pure function: the Phase 4 engine can sample any frame. */
  function pose(action, t) {
    var p = { y: 0, lean: 0, head: 0, armL: 0, armR: 0, legL: 0, legR: 0, liftL: 0, liftR: 0, mouthOpen: false, sit: 0, tears: 0 };
    var s;
    if (action === 'walking' || action === 'running') {
      var run = action === 'running';
      s = Math.sin(t * (run ? 13 : 7));
      p.armL = s * (run ? 45 : 22); p.armR = s * (run ? 45 : 22);
      p.legL = s * (run ? 14 : 8); p.legR = s * (run ? 14 : 8);
      p.liftL = Math.max(0, s) * (run ? 42 : 18); p.liftR = Math.max(0, -s) * (run ? 42 : 18);
      p.y = -Math.abs(Math.cos(t * (run ? 13 : 7))) * (run ? 18 : 7);
      p.lean = run ? s * 3 : s * 1.5;
    } else if (action === 'talking') {
      p.mouthOpen = Math.sin(t * 16) + Math.sin(t * 7) > 0.2;
      p.head = Math.sin(t * 3) * 3; p.armR = -8 - Math.sin(t * 3) * 8;
    } else if (action === 'waving') {
      p.armR = -125 + Math.sin(t * 9) * 22; p.head = 4;
    } else if (action === 'jumping') {
      s = Math.abs(Math.sin(t * 5));
      p.y = -s * 70; p.armL = s * 120; p.armR = -s * 120; p.liftL = p.liftR = s * 18;
    } else if (action === 'sitting') {
      p.y = 62; p.sit = 0.47; p.head = Math.sin(t * 1.3) * 2;
    } else if (action === 'eating') {
      p.armR = -135 - Math.max(0, Math.sin(t * 5)) * 22; p.mouthOpen = Math.sin(t * 5) > 0.3; p.head = 3;
    } else if (action === 'laughing') {
      s = Math.abs(Math.sin(t * 11));
      p.y = -s * 8; p.head = Math.sin(t * 6) * 6; p.mouthOpen = s > 0.5;
    } else if (action === 'crying') {
      p.head = 8 + Math.sin(t * 9) * 2; p.armL = -12; p.armR = 12; p.y = Math.abs(Math.sin(t * 7)) * 4; p.tears = (t * 1.4) % 1 + 0.01;
    } else { // idle
      s = Math.sin(t * 2.2);
      p.y = s * 3; p.armL = s * 2.5; p.armR = -s * 2.5; p.head = Math.sin(t * 1.1) * 1.5;
    }
    return p;
  }

  function applyPose(svgEl, p) {
    function part(name) { return svgEl.querySelector('[data-part="' + name + '"]'); }
    function set(name, value) { var n = part(name); if (n) n.setAttribute('transform', value); }
    var w = parseFloat(svgEl.dataset.halfWidth || '56');
    set('root', 'translate(0 ' + p.y + ') rotate(' + p.lean + ' 200 430)');
    set('head', 'rotate(' + p.head + ' 200 290)');
    set('arm-left', 'rotate(' + p.armL + ' ' + (200 - w + 6) + ' 318)');
    set('arm-right', 'rotate(' + p.armR + ' ' + (200 + w - 6) + ' 318)');
    var sit = p.sit ? 'translate(0 ' + (558 - p.y) + ') scale(1 ' + (1 - p.sit) + ') translate(0 -558) ' : '';
    set('leg-left', 'translate(0 ' + -p.liftL + ') ' + sit + 'rotate(' + p.legL + ' 173 425)');
    set('leg-right', 'translate(0 ' + -p.liftR + ') ' + sit + 'rotate(' + p.legR + ' 227 425)');
    part('mouth').setAttribute('display', p.mouthOpen ? 'none' : 'inline');
    part('mouth-open').setAttribute('display', p.mouthOpen ? 'inline' : 'none');
  }

  root.CCArt = { OPTIONS: OPTIONS, WIDTH: WIDTH, defaults: defaults, typeLook: TYPE_LOOK, svg: svg, pose: pose, applyPose: applyPose };
})(window);
