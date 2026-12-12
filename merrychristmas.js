/*! merrychristmas.js 2.0 | GPL-3.0 | https://github.com/slloyd88/merrychristmas
 *
 * Turns any web page into a Christmas show. No dependencies, no image or audio files.
 *
 *   <script src="merrychristmas.js"></script>
 *   <button onclick="return merryChristmas();">Merry Christmas</button>
 *
 * The page itself is never restyled: everything is drawn on an overlay that
 * ignores the mouse, and removing the overlay puts things back exactly.
 */
(function () {
  'use strict';
  if (window.merryChristmas && window.merryChristmas.version) return;

  var TAU = Math.PI * 2;
  var BULBS = ['#ff3b4e', '#ffb627', '#38d67a', '#3d9bff', '#ff6ad5'];
  var DEFAULTS = {
    message: 'Merry Christmas',
    blessing: 'Glory to God in the highest',   // written in lights during Silent Night
    music: null,        // URL of your own song; null plays the built-in carols; false is silent
    volume: 0.6,
    night: 0.95,        // how far the page dims, 0 to 1
    snow: 1,            // snowfall amount, 0 to 3
    loop: false,
    sky: true,
    lights: true,
    village: true,
    tree: true,
    nativity: true,
    santa: true,
    presents: true,
    controls: true
  };

  /* ------------------------------------------------------------------ helpers */

  function rand(a, b) { return a + Math.random() * (b - a); }
  function pick(list) { return list[Math.floor(Math.random() * list.length)]; }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function ease(t) { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }

  function canvas(w, h) {
    var c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(w));
    c.height = Math.max(1, Math.round(h));
    return c;
  }

  function disc(g, x, y, r, fill) {
    g.fillStyle = fill;
    g.beginPath();
    g.arc(x, y, r, 0, TAU);
    g.fill();
  }

  var sprites = {};
  function glowSprite(color) {
    if (!sprites[color]) {
      var c = canvas(64, 64), g = c.getContext('2d');
      var grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
      grad.addColorStop(0, color + 'ff');
      grad.addColorStop(0.25, color + '88');
      grad.addColorStop(1, color + '00');
      g.fillStyle = grad;
      g.fillRect(0, 0, 64, 64);
      sprites[color] = c;
    }
    return sprites[color];
  }

  function glow(g, x, y, r, color, alpha) {
    if (alpha <= 0) return;
    var a = g.globalAlpha, op = g.globalCompositeOperation;
    g.globalAlpha = a * Math.min(1, alpha);
    g.globalCompositeOperation = 'lighter';
    g.drawImage(glowSprite(color), x - r, y - r, r * 2, r * 2);
    g.globalAlpha = a;
    g.globalCompositeOperation = op;
  }

  /* ------------------------------------------------------------------- carols */
  // All three tunes are in the public domain. Notation is "note:beats", "-" rests.

  var SONGS = [
    {
      title: 'Jingle Bells', bpm: 208, meter: 4, octave: 0, bells: true, times: 2,
      melody:
        'E5:1 E5:1 E5:2 E5:1 E5:1 E5:2 E5:1 G5:1 C5:1.5 D5:.5 E5:4 ' +
        'F5:1 F5:1 F5:1.5 F5:.5 F5:1 E5:1 E5:1 E5:.5 E5:.5 E5:1 D5:1 D5:1 E5:1 D5:2 G5:2 ' +
        'E5:1 E5:1 E5:2 E5:1 E5:1 E5:2 E5:1 G5:1 C5:1.5 D5:.5 E5:4 ' +
        'F5:1 F5:1 F5:1.5 F5:.5 F5:1 E5:1 E5:1 E5:.5 E5:.5 G5:1 G5:1 F5:1 D5:1 C5:4',
      chords: 'C C C C F C D7 G C C C C F C G7 C'
    },
    {
      title: 'Silent Night', bpm: 96, meter: 3, octave: 12, bells: false, times: 1,
      melody:
        'G4:1.5 A4:.5 G4:1 E4:3 G4:1.5 A4:.5 G4:1 E4:3 D5:2 D5:1 B4:3 C5:2 C5:1 G4:3 ' +
        'A4:2 A4:1 C5:1.5 B4:.5 A4:1 G4:1.5 A4:.5 G4:1 E4:3 ' +
        'A4:2 A4:1 C5:1.5 B4:.5 A4:1 G4:1.5 A4:.5 G4:1 E4:3 ' +
        'D5:2 D5:1 F5:1.5 D5:.5 B4:1 C5:3 E5:3 C5:1 G4:1 E4:1 G4:1.5 F4:.5 D4:1 C4:3',
      chords: 'C C C C G G C C F F C C F F C C G G C C C G7 C'
    },
    {
      title: 'We Wish You a Merry Christmas', bpm: 156, meter: 3, octave: 0, bells: true, times: 1,
      pickup: 1,
      melody:
        'G4:1 C5:1 C5:.5 D5:.5 C5:.5 B4:.5 A4:1 A4:1 A4:1 D5:1 D5:.5 E5:.5 D5:.5 C5:.5 B4:1 G4:1 G4:1 ' +
        'E5:1 E5:.5 F5:.5 E5:.5 D5:.5 C5:1 A4:1 G4:.5 G4:.5 A4:1 D5:1 B4:1 C5:2 G4:1 ' +
        'C5:1 C5:1 C5:1 B4:2 B4:1 C5:1 B4:1 A4:1 G4:2 D5:1 ' +
        'E5:1 D5:1 C5:1 G5:1 G4:1 G4:.5 G4:.5 A4:1 D5:1 B4:1 C5:3',
      chords: 'C F D7 G E7 Am G7 C C G Am G C C G7 C'
    }
  ];

  var CHORDS = {
    C: [48, 64, 67], F: [41, 65, 69], G: [43, 62, 67], G7: [43, 65, 71],
    D7: [50, 66, 72], E7: [52, 68, 74], Am: [45, 64, 69]
  };
  var STEPS = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

  function midiOf(name) {
    return (Number(name.slice(-1)) + 1) * 12 + STEPS[name[0]];
  }
  function hz(midi) { return 440 * Math.pow(2, (midi - 69) / 12); }

  // Flattens all songs into one time-ordered list of events, in seconds.
  function buildScore() {
    var events = [], cues = [], t = 0;
    SONGS.forEach(function (song, index) {
      var beat = 60 / song.bpm;
      cues.push({ t: t, song: index, title: song.title });
      for (var pass = 0; pass < song.times; pass++) {
        var at = t;
        song.melody.split(' ').forEach(function (token) {
          var part = token.split(':'), len = Number(part[1]) * beat;
          if (part[0] !== '-') {
            events.push({ t: at, kind: 'note', midi: midiOf(part[0]) + song.octave, len: len });
          }
          at += len;
        });
        var start = t + (song.pickup || 0) * beat;
        song.chords.split(' ').forEach(function (name, bar) {
          var chord = CHORDS[name], b = start + bar * song.meter * beat;
          events.push({ t: b, kind: 'bass', midi: chord[0], len: beat * 2 });
          for (var i = 1; i < song.meter; i++) {
            if (song.meter === 4 && i === 2) {
              events.push({ t: b + i * beat, kind: 'bass', midi: chord[0] + 7, len: beat });
              continue;
            }
            events.push({ t: b + i * beat, kind: 'chord', chord: chord.slice(1), len: beat });
          }
          if (song.bells) {
            for (var n = 0; n < song.meter; n++) {
              events.push({ t: b + n * beat, kind: 'bell', accent: n === 0 });
            }
          }
        });
        t = at;
      }
      t += 2.5;
    });
    events.sort(function (a, b) { return a.t - b.t; });
    return { events: events, cues: cues, length: t };
  }

  /* -------------------------------------------------------------------- synth */

  function Synth(volume) {
    var AC = window.AudioContext || window.webkitAudioContext;
    var ac = this.ac = new AC();
    var out = this.out = ac.createGain();
    out.gain.value = volume;
    var squash = ac.createDynamicsCompressor();
    out.connect(squash);
    squash.connect(ac.destination);

    // a small hall, made from decaying noise
    var len = Math.floor(ac.sampleRate * 2.2);
    var impulse = ac.createBuffer(2, len, ac.sampleRate);
    for (var ch = 0; ch < 2; ch++) {
      var data = impulse.getChannelData(ch);
      for (var i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
    }
    var hall = ac.createConvolver();
    hall.buffer = impulse;
    var wet = this.wet = ac.createGain();
    wet.gain.value = 0.28;
    wet.connect(hall);
    hall.connect(out);

    this.noise = ac.createBuffer(1, Math.floor(ac.sampleRate * 0.2), ac.sampleRate);
    var n = this.noise.getChannelData(0);
    for (var j = 0; j < n.length; j++) n[j] = Math.random() * 2 - 1;
  }

  Synth.prototype.tone = function (freq, at, dur, level, type, attack) {
    var ac = this.ac, osc = ac.createOscillator(), gain = ac.createGain();
    osc.type = type || 'sine';
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.linearRampToValueAtTime(level, at + (attack || 0.006));
    gain.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    osc.connect(gain);
    gain.connect(this.out);
    gain.connect(this.wet);
    osc.start(at);
    osc.stop(at + dur + 0.05);
  };

  Synth.prototype.play = function (e, at) {
    var self = this;
    if (e.kind === 'note') {
      // music box: a fundamental with two quick-fading overtones
      this.tone(hz(e.midi), at, e.len + 0.7, 0.26);
      this.tone(hz(e.midi) * 2, at, 0.45, 0.07);
      this.tone(hz(e.midi) * 4.02, at, 0.16, 0.035);
    } else if (e.kind === 'bass') {
      this.tone(hz(e.midi), at, e.len + 0.25, 0.2, 'triangle', 0.02);
    } else if (e.kind === 'chord') {
      e.chord.forEach(function (m) { self.tone(hz(m), at, e.len + 0.3, 0.04, 'triangle', 0.03); });
    } else if (e.kind === 'bell') {
      var ac = this.ac, src = ac.createBufferSource(), band = ac.createBiquadFilter(), g = ac.createGain();
      src.buffer = this.noise;
      band.type = 'bandpass';
      band.frequency.value = 8200;
      band.Q.value = 5;
      g.gain.setValueAtTime(e.accent ? 0.22 : 0.11, at);
      g.gain.exponentialRampToValueAtTime(0.0001, at + 0.14);
      src.connect(band);
      band.connect(g);
      g.connect(this.out);
      src.start(at);
    }
  };

  Synth.prototype.chime = function () {
    var now = this.ac.currentTime;
    for (var i = 0; i < 4; i++) this.tone(hz([84, 88, 91, 96][i]), now + i * 0.06, 0.7, 0.12);
  };

  /* --------------------------------------------------------------------- show */

  function Show(options) {
    var o = this.o = options;
    this.reduced = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
    this.score = buildScore();
    this.started = performance.now();
    this.last = this.started;
    this.age = 0;
    this.pulse = [0, 0, 0, 0, 0];
    this.step = 0;
    this.wind = 0;
    this.gust = 0;
    this.songIndex = 0;
    this.songAge = 0;
    this.flakes = [];
    this.ledges = [];
    this.piles = new Map();
    this.gifts = [];
    this.bits = [];       // confetti and sparks
    this.rockets = [];
    this.words = null;
    this.sleigh = null;
    this.shooting = null;
    this.done = {};
    this.muted = false;
    this.ending = 0;
    this.listeners = [];
    this.build();
    this.resize();
    this.scanLedges();
    this.startMusic();
    this.say(o.message, 6);

    var self = this;
    this.frame = function (now) { self.tick(now); };
    this.raf = requestAnimationFrame(this.frame);
  }

  Show.prototype.listen = function (target, type, fn, capture) {
    target.addEventListener(type, fn, capture || false);
    this.listeners.push([target, type, fn, capture || false]);
  };

  Show.prototype.build = function () {
    var self = this, o = this.o;
    var host = this.host = document.createElement('div');
    host.setAttribute('data-merrychristmas', '');
    host.style.cssText = 'all:initial;position:fixed;left:0;top:0;width:100%;height:100%;' +
      'z-index:2147483646;pointer-events:none;';
    var root = host.attachShadow({ mode: 'open' });
    root.innerHTML =
      '<style>' +
      '.sky,canvas{position:absolute;left:0;top:0;width:100%;height:100%;opacity:0;transition:opacity 1.8s}' +
      '.sky{background:linear-gradient(rgba(3,9,52,.97),rgba(10,30,112,.8) 26%,rgba(32,62,156,.6) 52%,' +
      'rgba(16,40,128,.8) 78%,rgba(6,18,76,.92))}' +
      '.bar{position:absolute;left:12px;bottom:12px;display:flex;gap:4px;align-items:center;max-width:calc(100% - 24px);' +
      'box-sizing:border-box;padding:5px 5px 5px 16px;border-radius:99px;pointer-events:auto;' +
      'background:#fff;color:#14224a;font:14px/1.2 system-ui,sans-serif;box-shadow:0 6px 30px rgba(0,0,0,.45)}' +
      '.name{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin-right:8px;min-width:0}' +
      'button{font:inherit;font-weight:600;border:0;border-radius:99px;padding:8px 13px;cursor:pointer;' +
      'white-space:nowrap;background:#e8edf7;color:#14224a}' +
      'button.stop{background:#c8102e;color:#fff}' +
      'button:focus-visible{outline:3px solid #3d9bff;outline-offset:2px}' +
      '</style>' +
      '<div class="sky"></div><canvas aria-hidden="true"></canvas>' +
      (o.controls ?
        '<div class="bar" role="group" aria-label="Christmas show">' +
        '<span class="name" aria-live="polite"></span>' +
        '<button type="button" class="sound">Mute</button>' +
        '<button type="button" class="stop">End show</button></div>' : '');
    this.sky = root.querySelector('.sky');
    this.cv = root.querySelector('canvas');
    this.g = this.cv.getContext('2d');
    this.name = root.querySelector('.name');
    this.soundButton = root.querySelector('.sound');
    if (o.controls) {
      this.soundButton.onclick = function () { self.toggleSound(); };
      root.querySelector('.stop').onclick = function () { self.stop(); };
      if (o.music === false) this.soundButton.remove();
    }
    document.body.appendChild(host);
    void host.offsetWidth; // commit the starting opacity so the fade-in runs
    if (o.sky) this.sky.style.opacity = clamp(o.night, 0, 1);
    this.cv.style.opacity = 1;

    var px = null, py = null;
    this.listen(window, 'resize', function () { self.resize(); });
    this.listen(window, 'pointermove', function (e) {
      if (px !== null) self.gust = clamp(self.gust + (e.clientX - px) * 0.9, -260, 260);
      px = e.clientX;
      py = e.clientY;
      self.mouse = { x: px, y: py };
    });
    this.listen(document, 'keydown', function (e) { if (e.key === 'Escape') self.stop(); });
    this.listen(window, 'devicemotion', function (e) {
      var a = e.acceleration;
      if (a && Math.abs(a.x) > 6) self.gust = clamp(self.gust + a.x * 20, -320, 320);
    });
    // opening a present swallows the click so the page underneath does not react
    this.listen(window, 'click', function (e) {
      if (self.openGift(e.clientX, e.clientY)) {
        e.preventDefault();
        e.stopPropagation();
      }
    }, true);
  };

  Show.prototype.resize = function () {
    var w = this.w = this.host.clientWidth || window.innerWidth;
    var h = this.h = this.host.clientHeight || window.innerHeight;
    var dpr = this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.cv.width = w * dpr;
    this.cv.height = h * dpr;
    this.g.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.small = w < 640;
    if (this.builtW === w && Math.abs(h - this.builtH) < 160) {
      this.stage = this.nativityBox();
      return;
    }
    this.builtW = w;
    this.builtH = h;
    this.scale = clamp(Math.min(w / 1200, h / 800), 0.5, 1.4);

    var count = Math.round(clamp(w * h / 4200, 90, 450) * clamp(this.o.snow, 0, 3));
    this.flakes.length = 0;
    for (var i = 0; i < count; i++) this.flakes.push(this.newFlake(rand(0, h) - h * 0.4));

    this.stars = [];
    for (var s = 0; s < w / 9; s++) {
      this.stars.push({ x: rand(0, w), y: Math.pow(Math.random(), 1.6) * h * 0.65, r: rand(0.4, 1.4), p: rand(0, TAU) });
    }
    this.ground = new Float32Array(Math.ceil(w / 4) + 1);
    this.stage = this.nativityBox();
    this.drawVillage();
  };

  Show.prototype.newFlake = function (y) {
    var z = Math.random();
    return {
      x: rand(-40, this.w + 40), y: y, z: z,
      r: 0.8 + z * z * 3.2,
      v: 22 + z * 55,
      p: rand(0, TAU),
      f: rand(0.4, 1.4)
    };
  };

  /* ---------------------------------------------------------------- scenery */

  Show.prototype.groundTop = function (x) {
    var i = clamp(Math.round(x / 4), 0, this.ground.length - 1);
    return this.h - 14 * this.scale - 6 * Math.sin(x / 140) - this.ground[i];
  };

  Show.prototype.drawVillage = function () {
    var w = this.w, k = this.scale, vh = this.villageH = Math.round(190 * k);
    var c = this.village = canvas(w * this.dpr, vh * this.dpr);
    var g = c.getContext('2d');
    g.scale(this.dpr, this.dpr);
    if (!this.o.village) return;
    var stage = this.o.nativity ? this.stage : null;
    function taken(x) { return stage && Math.abs(x - stage.x) < stage.half * 0.85; }

    function hill(base, amp, len, phase, top, bottom) {
      var grad = g.createLinearGradient(0, vh - base - amp, 0, vh);
      grad.addColorStop(0, top);
      grad.addColorStop(1, bottom);
      g.fillStyle = grad;
      g.beginPath();
      g.moveTo(0, vh);
      for (var x = 0; x <= w + 8; x += 8) g.lineTo(x, vh - base - amp * Math.sin(x / len + phase));
      g.lineTo(w, vh);
      g.fill();
    }

    function pine(x, y, size) {
      g.fillStyle = '#0d2b3a';
      for (var i = 0; i < 3; i++) {
        var top = y - size + i * size * 0.24, half = size * (0.2 + i * 0.09);
        g.beginPath();
        g.moveTo(x, top);
        g.lineTo(x + half, top + size * 0.46);
        g.lineTo(x - half, top + size * 0.46);
        g.fill();
      }
      g.strokeStyle = 'rgba(225,238,255,.55)';
      g.lineWidth = 1.5;
      g.beginPath();
      g.moveTo(x - size * 0.16, y - size * 0.66);
      g.lineTo(x, y - size);
      g.lineTo(x + size * 0.16, y - size * 0.66);
      g.stroke();
    }

    function house(x, y, hw, hh, steeple) {
      var wall = pick(['#3a2740', '#4a2432', '#1f3350', '#2c3b34']);
      g.fillStyle = wall;
      g.fillRect(x, y - hh, hw, hh + 8);
      if (steeple) {
        g.fillRect(x + hw * 0.32, y - hh - hw * 0.9, hw * 0.36, hw * 0.9);
        g.fillStyle = '#e8f1ff';
        g.beginPath();
        g.moveTo(x + hw * 0.26, y - hh - hw * 0.9);
        g.lineTo(x + hw * 0.5, y - hh - hw * 1.7);
        g.lineTo(x + hw * 0.74, y - hh - hw * 0.9);
        g.fill();
        glow(g, x + hw * 0.5, y - hh - hw * 0.62, hw * 0.28, '#ffcf6b', 0.9);
      }
      g.fillStyle = '#e8f1ff';
      g.beginPath();
      g.moveTo(x - hw * 0.14, y - hh);
      g.lineTo(x + hw * 0.5, y - hh - hw * 0.46);
      g.lineTo(x + hw * 1.14, y - hh);
      g.fill();
      for (var i = 0; i < 2; i++) {
        var wx = x + hw * (0.17 + i * 0.43), wy = y - hh * 0.72, s = hw * 0.22;
        glow(g, wx + s / 2, wy + s / 2, s * 2.4, '#ffb627', 0.5);
        g.fillStyle = '#ffd889';
        g.fillRect(wx, wy, s, s);
        g.fillStyle = wall;
        g.fillRect(wx + s / 2 - 0.6, wy, 1.2, s);
        g.fillRect(wx, wy + s / 2 - 0.6, s, 1.2);
      }
    }

    hill(70 * k, 24 * k, 190, 1.3, '#5d73ad', '#293a70');
    for (var x = 20; x < w; x += rand(26, 70) * k) {
      if (!taken(x)) pine(x, vh - 70 * k - 24 * k * Math.sin(x / 190 + 1.3) + 6, rand(22, 46) * k);
    }
    hill(38 * k, 18 * k, 130, 4, '#a9bbe4', '#4d609c');
    var church = false;
    for (var hx = rand(20, 80) * k; hx < w - 40; hx += rand(80, 190) * k) {
      if (taken(hx) || taken(hx + 60 * k)) continue;
      var y = vh - 38 * k - 18 * k * Math.sin((hx + 25 * k) / 130 + 4) + 5;
      var steeple = !church && hx > w * 0.22;
      church = church || steeple;
      house(hx, y, rand(40, 58) * k, rand(30, 40) * k, steeple);
      if (Math.random() < 0.6) pine(hx + rand(68, 80) * k, y + 4, rand(36, 60) * k);
    }
  };

  Show.prototype.drawSky = function (g, t, calm) {
    var w = this.w, h = this.h, k = this.scale;
    g.save();
    g.globalAlpha = 0.9;
    for (var i = 0; i < this.stars.length; i++) {
      var s = this.stars[i];
      var a = this.reduced ? 0.7 : 0.45 + 0.45 * Math.sin(t * 1.7 + s.p);
      g.globalAlpha = a;
      disc(g, s.x, s.y, s.r, '#fff');
    }
    g.globalAlpha = 1;

    // crescent moon
    var mx = w * 0.86, my = h * 0.17, mr = 34 * k;
    glow(g, mx, my, mr * 4, '#9fc4ff', 0.35);
    g.fillStyle = '#fdf3d0';
    g.beginPath();
    g.arc(mx, my, mr, -Math.PI * 0.5, Math.PI * 0.5, false);
    g.bezierCurveTo(mx + mr * 0.62, my + mr * 0.6, mx + mr * 0.62, my - mr * 0.6, mx, my - mr);
    g.fill();

    // northern lights, during the quiet carol
    if (calm > 0.01) {
      g.globalCompositeOperation = 'lighter';
      var colors = ['64,255,170', '80,200,255', '190,110,255'];
      for (var band = 0; band < 3; band++) {
        for (var x = 0; x <= w; x += 14) {
          var y = h * (0.1 + band * 0.07) + Math.sin(x / 210 + t * 0.35 + band * 2) * 34 +
            Math.sin(x / 83 - t * 0.5 + band) * 13;
          var len = h * (0.16 + 0.07 * Math.sin(x / 57 + t * 0.8 + band * 4));
          var grad = g.createLinearGradient(0, y - len, 0, y + 18);
          grad.addColorStop(0, 'rgba(' + colors[band] + ',0)');
          grad.addColorStop(0.82, 'rgba(' + colors[band] + ',' + (0.13 * calm).toFixed(3) + ')');
          grad.addColorStop(1, 'rgba(' + colors[band] + ',0)');
          g.fillStyle = grad;
          g.fillRect(x, y - len, 14, len + 18);
        }
      }
      g.globalCompositeOperation = 'source-over';
    }

    var sh = this.shooting;
    if (sh) {
      var p = (this.age - sh.at) / 1.3;
      if (p >= 1) this.shooting = null;
      else {
        var x1 = sh.x + p * w * 0.35, y1 = sh.y + p * h * 0.14;
        var tail = g.createLinearGradient(x1 - 110, y1 - 44, x1, y1);
        tail.addColorStop(0, 'rgba(255,255,255,0)');
        tail.addColorStop(1, 'rgba(255,255,255,' + (1 - p) + ')');
        g.strokeStyle = tail;
        g.lineWidth = 2.5;
        g.beginPath();
        g.moveTo(x1 - 110, y1 - 44);
        g.lineTo(x1, y1);
        g.stroke();
        glow(g, x1, y1, 16, '#ffffff', 1 - p);
      }
    }
    g.restore();
  };

  /* ------------------------------------------------------------------ lights */

  Show.prototype.bulb = function (g, x, y, size, index, t) {
    var c = index % BULBS.length, color = BULBS[c];
    var idle = this.reduced ? 0.6 : 0.45 + 0.12 * Math.sin(t * 2.2 + index * 1.7);
    var lit = idle + (this.reduced ? 0 : this.pulse[c] * 0.55);
    glow(g, x, y + size, size * 4.5, color, lit);
    g.fillStyle = '#c9a75a';
    g.fillRect(x - size * 0.38, y - size * 0.15, size * 0.76, size * 0.55);
    g.fillStyle = color;
    g.beginPath();
    g.moveTo(x - size * 0.45, y + size * 0.4);
    g.bezierCurveTo(x - size * 0.95, y + size * 1.3, x - size * 0.25, y + size * 1.9, x, y + size * 2.15);
    g.bezierCurveTo(x + size * 0.25, y + size * 1.9, x + size * 0.95, y + size * 1.3, x + size * 0.45, y + size * 0.4);
    g.fill();
    g.fillStyle = 'rgba(255,255,255,' + clamp(lit, 0, 0.85) + ')';
    g.beginPath();
    g.ellipse(x - size * 0.2, y + size, size * 0.17, size * 0.42, 0.25, 0, TAU);
    g.fill();
  };

  // one sagging wire from (x1,y1) to (x2,y2) with bulbs along it
  Show.prototype.swag = function (g, x1, y1, x2, y2, sag, spacing, size, offset, t) {
    var cx = (x1 + x2) / 2, cy = (y1 + y2) / 2 + sag * 2;
    g.strokeStyle = '#1d5a3c';
    g.lineWidth = Math.max(1, size * 0.28);
    g.beginPath();
    g.moveTo(x1, y1);
    g.quadraticCurveTo(cx, cy, x2, y2);
    g.stroke();
    var n = Math.max(1, Math.round((x2 - x1) / spacing));
    for (var i = 0; i < n; i++) {
      var p = (i + 0.5) / n, q = 1 - p;
      this.bulb(g, q * q * x1 + 2 * q * p * cx + p * p * x2, q * q * y1 + 2 * q * p * cy + p * p * y2,
        size, offset + i, t);
    }
  };

  Show.prototype.drawLights = function (g, t) {
    var w = this.w, k = Math.max(0.7, this.scale);
    var drop = ease(this.age / 2.2);
    var span = w / Math.max(2, Math.round(w / (260 * k)));
    var offset = 0;
    for (var x = 0; x < w - 1; x += span) {
      var sway = this.reduced ? 0 : Math.sin(t * 0.9 + x) * 3 + this.wind * 0.02;
      var y = -80 + 84 * drop;
      this.swag(g, x, y, x + span, y, 24 * k + sway, 40 * k, 8 * k, offset, t);
      offset += Math.round(span / (40 * k));
    }

    // small strings under the things on the page
    var hung = 0, fade = ease((this.age - 1.5) / 2);
    if (!fade) return;
    g.globalAlpha = fade;
    for (var i = 0; i < this.ledges.length && hung < 14; i++) {
      var l = this.ledges[i];
      if (!l.hang || !l.on || l.width < 60 || l.bottom < 30 || l.bottom > this.h - 30) continue;
      var parts = Math.max(1, Math.round(l.width / 130));
      for (var p = 0; p < parts; p++) {
        var a = l.x + l.width * p / parts, b = l.x + l.width * (p + 1) / parts;
        this.swag(g, a, l.bottom, b, l.bottom, 6, 22, 3.6, i * 3 + p * 2, t);
      }
      hung++;
    }
    g.globalAlpha = 1;
  };

  /* -------------------------------------------------------------------- tree */

  Show.prototype.treeBox = function () {
    var h = Math.min(this.h * 0.44, this.w * 0.5, 360);
    return { x: this.w - h * 0.36 - 16, base: this.h - 24 * this.scale, h: h, r: h * 0.3 };
  };

  Show.prototype.drawTree = function (g, t) {
    var box = this.treeBox(), grow = ease((this.age - 1) / 4);
    if (!grow) return;
    var h = box.h * grow, r = box.r * grow, x = box.x, base = box.base;
    var spin = this.reduced ? 0 : t * 0.45;

    g.fillStyle = '#4a2e1c';
    g.fillRect(x - r * 0.1, base - h * 0.1, r * 0.2, h * 0.1);
    for (var tier = 0; tier < 4; tier++) {
      var top = base - h + tier * h * 0.19, bottom = top + h * 0.36, half = r * (0.42 + tier * 0.2);
      var grad = g.createLinearGradient(x - half, 0, x + half, 0);
      grad.addColorStop(0, '#0e4a36');
      grad.addColorStop(0.55, '#17704b');
      grad.addColorStop(1, '#0a3328');
      g.fillStyle = grad;
      g.beginPath();
      g.moveTo(x, top);
      g.quadraticCurveTo(x + half * 0.4, bottom - h * 0.1, x + half, bottom);
      g.quadraticCurveTo(x, bottom + h * 0.05, x - half, bottom);
      g.quadraticCurveTo(x - half * 0.4, bottom - h * 0.1, x, top);
      g.fill();
    }

    // a spiral of lights wound round the cone; the far side is hidden
    for (var i = 0; i < 90; i++) {
      var f = i / 90, a = f * TAU * 6 + spin, z = Math.sin(a);
      if (z < -0.15) continue;
      var ly = base - h * 0.14 - f * h * 0.77;
      var lx = x + Math.cos(a) * r * (1 - f * 0.9) * 0.95;
      var c = i % BULBS.length, lit = 0.5 + (this.reduced ? 0 : this.pulse[c] * 0.6);
      glow(g, lx, ly, h * 0.045, BULBS[c], lit * (0.6 + z * 0.4));
      disc(g, lx, ly, h * 0.008 + z * h * 0.002, BULBS[c]);
    }

    var sy = base - h, pulse = this.reduced ? 0 : Math.max.apply(null, this.pulse);
    glow(g, x, sy, h * (0.17 + pulse * 0.07), '#ffd23f', 0.9);
    g.fillStyle = '#ffe680';
    g.beginPath();
    for (var p = 0; p < 10; p++) {
      var rr = h * (p % 2 ? 0.024 : 0.06), ang = -Math.PI / 2 + p * Math.PI / 5;
      g.lineTo(x + Math.cos(ang) * rr, sy + Math.sin(ang) * rr);
    }
    g.fill();
  };

  /* ---------------------------------------------------------------- nativity */
  // Drawn in its own units: (0, 0) is the ground under the manger, y grows downward.

  function shape(g, fill, points) {
    g.fillStyle = fill;
    g.beginPath();
    for (var i = 0; i < points.length; i += 2) g.lineTo(points[i], points[i + 1]);
    g.fill();
  }

  function stroke(g, color, width, points) {
    g.strokeStyle = color;
    g.lineWidth = width;
    g.lineCap = 'round';
    g.lineJoin = 'round';
    g.beginPath();
    for (var i = 0; i < points.length; i += 2) g.lineTo(points[i], points[i + 1]);
    g.stroke();
  }

  function oval(g, fill, x, y, rx, ry, angle) {
    g.fillStyle = fill;
    g.beginPath();
    g.ellipse(x, y, rx, ry, angle || 0, 0, TAU);
    g.fill();
  }

  // A robed figure of height h facing dir (1 right, -1 left).
  function person(g, x, h, dir, c) {
    var head = { x: x + dir * h * 0.08, y: -h * 0.84, r: h * 0.105 };
    g.fillStyle = c.robe;
    g.beginPath();
    g.moveTo(x - h * 0.24, 0);
    g.quadraticCurveTo(x - dir * h * 0.02 - h * 0.17, -h * 0.55, head.x - h * 0.1, -h * 0.75);
    g.lineTo(head.x + h * 0.1, -h * 0.75);
    g.quadraticCurveTo(x + h * 0.17, -h * 0.45, x + h * 0.24, 0);
    g.fill();
    if (c.cloak) {
      g.fillStyle = c.cloak;
      g.beginPath();
      g.moveTo(head.x - dir * h * 0.08, -h * 0.74);
      g.quadraticCurveTo(x - dir * h * 0.3, -h * 0.4, x - dir * h * 0.3, 0);
      g.lineTo(x - dir * h * 0.06, 0);
      g.fill();
    }
    disc(g, head.x, head.y, head.r, c.skin || '#e8b890');
    disc(g, head.x + dir * head.r * 0.45, head.y - head.r * 0.05, head.r * 0.11, '#3a2418');
    if (c.beard) {
      oval(g, c.beard, head.x + dir * head.r * 0.3, head.y + head.r * 0.8, head.r * 0.7, head.r * 0.75);
    }
    if (c.veil) {
      g.fillStyle = c.veil;
      g.beginPath();
      g.arc(head.x - dir * head.r * 0.15, head.y - head.r * 0.1, head.r * 1.28, Math.PI, 0);
      g.quadraticCurveTo(head.x + dir * head.r * 0.2, head.y - head.r * 0.55, head.x - dir * head.r * 0.35, head.y - head.r * 0.25);
      g.quadraticCurveTo(head.x - dir * head.r * 0.3, head.y + head.r, head.x - dir * head.r * 1.9, head.y + head.r * 2.3);
      g.quadraticCurveTo(head.x - dir * head.r * 1.6, head.y, head.x - dir * head.r * 1.43, head.y - head.r * 0.1);
      g.fill();
    }
    if (c.crown) {
      var y = head.y - head.r * 0.65, r = head.r;
      shape(g, c.crown, [head.x - r, y, head.x - r, y - r, head.x - r * 0.5, y - r * 0.45, head.x, y - r * 1.15,
        head.x + r * 0.5, y - r * 0.45, head.x + r, y - r, head.x + r, y]);
    }
    var hx = x + dir * h * 0.27, hy = -h * 0.5;
    stroke(g, c.sleeve || c.robe, h * 0.085, [x + dir * h * 0.04, -h * 0.66, x + dir * h * 0.11, -h * 0.48, hx, hy]);
    disc(g, hx, hy, h * 0.036, c.skin || '#e8b890');
    return { x: hx, y: hy };
  }

  function sheep(g, x, dir, size) {
    g.save();
    g.translate(x, 0);
    g.scale(dir * size, size);
    stroke(g, '#3b302c', 3.5, [-10, -10, -11, 0]);
    stroke(g, '#3b302c', 3.5, [9, -10, 10, 0]);
    [[-11, -17, 9], [-2, -21, 11], [9, -18, 10], [0, -13, 11], [-9, -12, 8], [10, -12, 8]].forEach(function (p) {
      disc(g, p[0], p[1], p[2], '#f4f0e6');
    });
    oval(g, '#3b302c', 20, -22, 7, 5.5, 0.4);
    oval(g, '#3b302c', 15, -26, 4, 2, -0.6);
    disc(g, 22, -23, 1.2, '#fff');
    g.restore();
  }

  function ox(g) {
    oval(g, '#8b5a3c', -92, -36, 30, 24);
    oval(g, '#a06c48', -66, -58, 17, 15, 0.2);
    oval(g, '#d9b394', -59, -50, 11, 8, 0.2);
    stroke(g, '#efe3c6', 4, [-76, -68, -86, -74, -86, -82]);
    stroke(g, '#efe3c6', 4, [-60, -72, -50, -77, -51, -85]);
    oval(g, '#8b5a3c', -82, -61, 8, 4, 0.5);
    disc(g, -63, -62, 2, '#1d100a');
    disc(g, -62, -49, 1.5, '#5a3420');
  }

  function donkey(g) {
    oval(g, '#80808c', 93, -36, 30, 24);
    oval(g, '#94949f', 65, -61, 13, 17, 0.55);
    oval(g, '#d5d3d8', 58, -51, 9, 8);
    oval(g, '#80808c', 66, -87, 4.5, 16, -0.25);
    oval(g, '#80808c', 79, -84, 4.5, 16, 0.4);
    disc(g, 63, -65, 2, '#17141c');
    disc(g, 55, -50, 1.5, '#3c3944');
  }

  Show.prototype.nativityBox = function () {
    var room = this.w - 8;
    if (this.o.tree) {
      var tree = this.treeBox();
      room = tree.x - tree.r - 8;
    }
    var s = clamp(Math.min(this.scale * 1.15, room / 480), 0.42, 1.5), half = 240 * s;
    var lift = this.w < 760 && this.o.controls ? 48 : 0; // stay clear of the buttons
    return { x: clamp(this.w / 2, half + 4, Math.max(half + 4, room - half)), base: this.h - 24 * this.scale - lift, s: s, half: half };
  };

  Show.prototype.drawNativity = function (g, t) {
    var stage = this.stage, show = ease((this.age - 0.6) / 3);
    if (!show) return;
    var calm = this.calm || 0, breathe = this.reduced ? 0 : Math.sin(t * 1.3) * 0.06;
    g.save();
    g.globalAlpha = show;
    g.translate(stage.x, stage.base);
    g.scale(stage.s, stage.s);

    // the star, and its light falling on the manger
    var sy = -268;
    var beam = g.createLinearGradient(0, sy, 0, 0);
    beam.addColorStop(0, 'rgba(255,240,190,' + (0.42 + calm * 0.3) + ')');
    beam.addColorStop(1, 'rgba(255,224,150,0)');
    g.fillStyle = beam;
    g.beginPath();
    g.moveTo(-4, sy);
    g.lineTo(4, sy);
    g.lineTo(80, 0);
    g.lineTo(-80, 0);
    g.fill();
    glow(g, 0, sy, 70 + calm * 45, '#ffd978', 0.85 + breathe);
    var long = 1 + calm * 0.45 + breathe;
    g.fillStyle = '#fffbe8';
    for (var i = 0; i < 8; i++) {
      var a = i * Math.PI / 4, len = (i === 2 ? 74 : i % 2 ? 19 : 40) * long;
      g.beginPath();
      g.moveTo(Math.cos(a) * len, sy + Math.sin(a) * len);
      g.lineTo(Math.cos(a + 1.57) * 4.5, sy + Math.sin(a + 1.57) * 4.5);
      g.lineTo(Math.cos(a - 1.57) * 4.5, sy + Math.sin(a - 1.57) * 4.5);
      g.fill();
    }
    disc(g, 0, sy, 8, '#fffdf4');

    // a mound of snow to stand on
    oval(g, '#e6edfc', 0, 9, 238, 15);

    // the stable
    shape(g, '#3b2417', [-106, 0, -106, -128, 0, -168, 106, -128, 106, 0]);
    for (var x = -84; x <= 84; x += 24) stroke(g, '#2a180f', 2, [x, -2, x, -126]);
    glow(g, 0, -40, 130, '#ffb347', 0.8 + calm * 0.2);
    stroke(g, '#6e4626', 11, [-106, 0, -106, -126]);
    stroke(g, '#6e4626', 11, [106, 0, 106, -126]);
    stroke(g, '#6e4626', 7, [-106, -118, 106, -118]);
    shape(g, '#8a5a2e', [-138, -114, 0, -186, 138, -114, 130, -103, 0, -169, -130, -103]);
    for (var r = -1; r <= 1; r += 2) {
      for (var j = 0; j < 11; j++) {
        var rx = r * (8 + j * 11.5), ry = -181 + j * 6;
        stroke(g, '#c89a4a', 2, [rx, ry, rx + r * 3, ry + 13]);
      }
    }
    stroke(g, '#f4f8ff', 6, [-139, -116, 0, -188, 139, -116]);
    stroke(g, '#e0b45c', 3, [-44, 2, -30, -6]);
    stroke(g, '#e0b45c', 3, [36, 1, 52, -5]);

    g.save();
    g.translate(-10, -4);
    ox(g);
    g.translate(34, 0);
    donkey(g);
    g.restore();

    // Mary kneels, Joseph stands watch with his staff
    person(g, -46, 90, 1, { robe: '#3d74d6', veil: '#8fb8f5' });
    var hand = person(g, 50, 122, -1, { robe: '#8a5b34', cloak: '#b7793f', beard: '#4a2f1d', veil: '#d9c4a0' });
    stroke(g, '#c9a06a', 4.5, [hand.x - 2, 0, hand.x - 2, -112, hand.x + 4, -118]);

    // the manger and the child
    stroke(g, '#7a4c28', 6, [-22, 0, 8, -24]);
    stroke(g, '#7a4c28', 6, [22, 0, -8, -24]);
    shape(g, '#93602f', [-31, -34, 31, -34, 22, -16, -22, -16]);
    stroke(g, '#6e4626', 2, [-27, -26, 27, -26]);
    for (var k = 0; k < 17; k++) {
      var sx = -31 + k * 3.9;
      stroke(g, '#ffd66b', 2.2, [sx, -32, sx + (k % 3 - 1) * 6, -42 - (k % 2) * 4]);
    }
    glow(g, 2, -41, 46, '#fff1c4', 0.95 + breathe);
    oval(g, '#fffdf6', 4, -39, 19, 8, 0.08);
    stroke(g, '#d9d2bd', 1.5, [-4, -45, 8, -33]);
    stroke(g, '#d9d2bd', 1.5, [6, -46, 16, -35]);
    disc(g, -14, -43, 7.5, '#f2c6a0');
    stroke(g, '#8a5a3a', 1, [-17, -43, -14, -42]);
    g.strokeStyle = '#ffe488';
    g.lineWidth = 2;
    g.beginPath();
    g.arc(-14, -43, 12, Math.PI * 0.72, Math.PI * 1.95);
    g.stroke();

    // a shepherd and the flock
    var crook = person(g, -162, 108, 1, { robe: '#6f7f4f', cloak: '#4d5a37', beard: '#7a5a3c', veil: '#c7a77b' });
    g.strokeStyle = '#d2ac74';
    g.lineWidth = 4;
    g.beginPath();
    g.moveTo(crook.x + 2, 0);
    g.lineTo(crook.x + 2, -104);
    g.arc(crook.x + 11, -104, 9, Math.PI, 0.2);
    g.stroke();
    sheep(g, -210, 1, 1);
    sheep(g, -122, 1, 0.8);

    // three wise men arrive from the east, bearing gold, frankincense and myrrh
    var p = this.reduced ? 1 : this.magiAt === undefined ? 0 : ease((this.age - this.magiAt) / 10);
    if (p > 0) {
      var away = (1 - p) * 300;
      g.globalAlpha = show * clamp(p * 4, 0, 1);
      [
        { x: 122, h: 88, robe: '#8b2fa0', cloak: '#c8102e', beard: '#e9e4da', gift: '#ffd23f' },
        { x: 170, h: 114, robe: '#177a68', cloak: '#0f4f66', beard: '#2c1d14', gift: '#dfe7f5', skin: '#8d5a3b' },
        { x: 216, h: 108, robe: '#c2452d', cloak: '#7d2450', gift: '#c58a52' }
      ].forEach(function (m, n) {
        var step = p < 1 ? Math.abs(Math.sin(t * 5 + n * 2)) * 3 : 0;
        g.save();
        g.translate(away, -step);
        var held = person(g, m.x, m.h, -1, { robe: m.robe, cloak: m.cloak, beard: m.beard, skin: m.skin, crown: '#ffd23f' });
        glow(g, held.x - 3, held.y - 6, 16, '#ffd978', 0.6);
        g.fillStyle = m.gift;
        g.fillRect(held.x - 9, held.y - 12, 13, 11);
        g.fillStyle = '#a5761f';
        g.fillRect(held.x - 9, held.y - 9, 13, 2);
        disc(g, held.x - 2.5, held.y - 14, 3, m.gift);
        g.restore();
      });
    }
    g.restore();
  };

  /* -------------------------------------------------------------------- snow */

  var LEDGE_SELECTOR = 'h1,h2,h3,button,img,video,input:not([type=hidden]),select,textarea,pre,table,hr,' +
    'blockquote,figure,fieldset,header,nav,[class*="card"],[class*="btn"],[data-snow]';

  Show.prototype.scanLedges = function () {
    var found = [], list = document.querySelectorAll(LEDGE_SELECTOR);
    for (var i = 0; i < list.length && found.length < 70; i++) {
      var el = list[i];
      if (el === this.host) continue;
      var box = el.getBoundingClientRect();
      if (box.bottom < -200 || box.top > this.h + 200 || box.width < 30) continue;
      if (el.checkVisibility ? !el.checkVisibility({ opacityProperty: true, visibilityProperty: true })
        : getComputedStyle(el).visibility === 'hidden') continue;
      var pile = this.piles.get(el);
      if (!pile) this.piles.set(el, pile = new Float32Array(640));
      found.push({
        el: el,
        text: /^H[1-3]$/.test(el.tagName),
        hang: /^(H1|H2|IMG|VIDEO|PRE|TABLE|BUTTON|FIGURE|HEADER|NAV)$/.test(el.tagName),
        pile: pile
      });
    }
    this.ledges = found;
    this.measure();
  };

  Show.prototype.measure = function () {
    var range = this.range || (this.range = document.createRange());
    for (var i = 0; i < this.ledges.length; i++) {
      var l = this.ledges[i], box = l.el.getBoundingClientRect(), top = box.top;
      var left = box.left, width = box.width;
      if (l.text) {
        // headings are often wider than their words; sit snow on the first line of text
        range.selectNodeContents(l.el);
        var line = range.getClientRects()[0];
        if (line) {
          left = line.left;
          width = line.width;
          top = line.top + line.height * 0.2;
        }
      }
      l.x = left;
      l.width = width;
      l.y = top;
      l.bottom = box.bottom;
      l.on = width >= 30 && top > 8 && top < this.h - 8 && l.el.isConnected;
    }
  };

  function deposit(pile, i, amount, max) {
    for (var d = -2; d <= 2; d++) {
      var j = i + d;
      if (j < 0 || j >= pile.length) continue;
      pile[j] = Math.min(max, (pile[j] || 0) + amount * (1 - Math.abs(d) * 0.3));
    }
  }

  Show.prototype.updateSnow = function (g, dt, calm) {
    var w = this.w, h = this.h, slow = (this.reduced ? 0.45 : 1) * (1 - calm * 0.4);
    var ledges = this.ledges;
    g.fillStyle = '#fff';
    for (var i = 0; i < this.flakes.length; i++) {
      var f = this.flakes[i], before = f.y;
      f.p += dt * f.f;
      f.y += f.v * slow * dt;
      f.x += (Math.sin(f.p) * 14 + this.wind * (0.3 + f.z)) * dt;
      if (f.x > w + 45) f.x = -40;
      if (f.x < -45) f.x = w + 40;

      var landed = false;
      if (f.z > 0.45) {
        for (var j = 0; j < ledges.length; j++) {
          var l = ledges[j];
          if (!l.on || f.x < l.x || f.x > l.x + l.width || before > l.y || f.y < l.y) continue;
          if (Math.random() < 0.9) {
            var col = Math.floor((f.x - l.x) / 4), max = l.text ? 8 : 13;
            var taper = Math.min(1, col / 4 + 0.2, (l.width / 4 - col) / 4 + 0.2);
            deposit(l.pile, col, f.r * 1.1, max * taper);
            landed = true;
          }
          break;
        }
        if (!landed && f.y >= this.groundTop(f.x)) {
          var clear = this.o.nativity && Math.abs(f.x - this.stage.x) < this.stage.half;
          deposit(this.ground, Math.round(f.x / 4), f.r * 0.3, (clear ? 4 : 26) * this.scale);
          landed = true;
        }
      }
      if (landed || f.y > h + 8) {
        this.flakes[i] = this.newFlake(rand(-30, -4));
        continue;
      }
      g.globalAlpha = 0.45 + f.z * 0.55;
      g.beginPath();
      g.arc(f.x, f.y, f.r, 0, TAU);
      g.fill();
    }
    g.globalAlpha = 1;
  };

  Show.prototype.drawPiles = function (g) {
    g.fillStyle = '#f3f7ff';
    for (var i = 0; i < this.ledges.length; i++) {
      var l = this.ledges[i];
      if (!l.on) continue;
      var n = Math.min(l.pile.length, Math.ceil(l.width / 4));
      g.beginPath();
      for (var c = 0; c < n; c++) {
        var v = l.pile[c];
        if (!v) continue;
        var x = l.x + Math.min(c * 4 + 2, l.width);
        g.moveTo(x + 4, l.y);
        g.ellipse(x, l.y, 4, v, 0, 0, Math.PI, true);
      }
      g.fill();
    }
  };

  Show.prototype.drawGround = function (g) {
    var h = this.h, w = this.w;
    var grad = g.createLinearGradient(0, h - 45 * this.scale, 0, h);
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(1, '#b9c8ee');
    g.fillStyle = grad;
    g.beginPath();
    g.moveTo(0, h);
    for (var x = 0; x <= w + 8; x += 8) g.lineTo(x, this.groundTop(x));
    g.lineTo(w, h);
    g.fill();
  };

  /* ------------------------------------------------------------------ sleigh */

  function reindeer(g, x, y, phase) {
    g.save();
    g.translate(x, y + Math.sin(phase) * 3);
    g.lineCap = 'round';
    g.strokeStyle = '#8a5a38';
    g.lineWidth = 3.5;
    for (var i = 0; i < 4; i++) {
      var front = i < 2, hip = front ? 11 : -12;
      var swing = Math.sin(phase + (front ? 0 : Math.PI) + (i % 2) * 0.6) * 0.85;
      var kx = hip + Math.sin(swing) * 11, ky = 5 + Math.cos(swing) * 11;
      g.beginPath();
      g.moveTo(hip, 3);
      g.lineTo(kx, ky);
      g.lineTo(kx + Math.sin(swing + (front ? -0.8 : 0.8)) * 10, ky + Math.cos(swing) * 9);
      g.stroke();
    }
    g.fillStyle = '#a8704a';
    g.beginPath();
    g.ellipse(0, 0, 19, 9, 0, 0, TAU);
    g.fill();
    disc(g, -19, -5, 3.5, '#f1dcc4');
    g.strokeStyle = '#a8704a';
    g.lineWidth = 8;
    g.beginPath();
    g.moveTo(13, -2);
    g.lineTo(22, -15);
    g.stroke();
    g.beginPath();
    g.ellipse(26, -17, 8, 5.5, 0.3, 0, TAU);
    g.fill();
    disc(g, 33, -15, 2.2, '#2a1a12');
    disc(g, 26, -19, 1.3, '#140c08');
    g.strokeStyle = '#e9cfa0';
    g.lineWidth = 1.8;
    g.beginPath();
    g.moveTo(22, -21); g.quadraticCurveTo(14, -30, 17, -39);
    g.moveTo(18, -29); g.lineTo(10, -33);
    g.moveTo(24, -22); g.quadraticCurveTo(28, -31, 36, -34);
    g.moveTo(28, -29); g.lineTo(27, -37);
    g.stroke();
    g.strokeStyle = '#c8102e';
    g.lineWidth = 2.5;
    g.beginPath();
    g.moveTo(16, -12);
    g.lineTo(21, -5);
    g.stroke();
    disc(g, 20, -5, 2.4, '#ffd23f');
    g.restore();
  }

  function sleighArt(g, phase) {
    // reins, then team, then the sleigh behind them
    g.strokeStyle = '#d9a441';
    g.lineWidth = 1.5;
    g.beginPath();
    g.moveTo(-40, -8);
    g.quadraticCurveTo(60, 12, 196, -12);
    g.stroke();
    for (var i = 0; i < 4; i++) reindeer(g, 24 + i * 56, 0, phase + i * 1.3);

    g.fillStyle = '#6b4528';
    g.beginPath();
    g.ellipse(-78, -18, 17, 20, -0.2, 0, TAU);
    g.fill();
    g.fillStyle = '#2f8f5b';
    g.fillRect(-88, -42, 13, 12);
    g.fillStyle = '#3d9bff';
    g.fillRect(-73, -40, 10, 10);

    disc(g, -45, -14, 14, '#e02238');
    disc(g, -41, -32, 8, '#f6c6a4');
    g.fillStyle = '#fff';
    g.beginPath();
    g.ellipse(-37, -26, 8, 7, 0, 0, TAU);
    g.fill();
    g.fillStyle = '#e02238';
    g.beginPath();
    g.moveTo(-50, -36);
    g.quadraticCurveTo(-42, -52, -60, -44);
    g.lineTo(-34, -36);
    g.fill();
    disc(g, -60, -43, 3.5, '#fff');
    disc(g, -39, -33, 1.3, '#201410');
    g.strokeStyle = '#e02238';
    g.lineWidth = 6;
    g.beginPath();
    g.moveTo(-42, -18);
    g.quadraticCurveTo(-32, -8, -26, -14 + Math.sin(phase) * 2);
    g.stroke();

    g.fillStyle = '#c8102e';
    g.strokeStyle = '#ffd23f';
    g.lineWidth = 2.5;
    g.beginPath();
    g.moveTo(-100, -22);
    g.quadraticCurveTo(-96, 16, -66, 14);
    g.lineTo(-32, 14);
    g.quadraticCurveTo(-12, 12, -16, -12);
    g.quadraticCurveTo(-30, -2, -48, -5);
    g.quadraticCurveTo(-82, -2, -100, -22);
    g.fill();
    g.stroke();
    g.beginPath();
    g.moveTo(-104, 18);
    g.quadraticCurveTo(-80, 27, -40, 25);
    g.lineTo(-20, 25);
    g.quadraticCurveTo(0, 24, -4, 9);
    g.moveTo(-72, 14); g.lineTo(-74, 24);
    g.moveTo(-36, 14); g.lineTo(-34, 25);
    g.stroke();
  }

  Show.prototype.flySleigh = function (dir) {
    if (!this.o.santa || this.reduced || this.sleigh) return;
    this.sleigh = { at: this.age, dir: dir, x: 0, y: 0, nextGift: 0.18 };
  };

  Show.prototype.drawSleigh = function (g, t) {
    var s = this.sleigh;
    if (!s) return;
    var k = Math.max(0.55, this.scale), length = 340 * k;
    var p = (this.age - s.at) / 9;
    if (p >= 1) {
      this.sleigh = null;
      return;
    }
    var travel = -length + p * (this.w + length * 2);
    s.x = s.dir > 0 ? travel : this.w - travel;
    s.y = this.h * (0.25 - 0.09 * Math.sin(p * Math.PI)) + Math.sin(p * 17) * 9;

    if (Math.random() < 0.7) {
      this.bits.push({
        x: s.x - s.dir * 90 * k, y: s.y + 16 * k + rand(-8, 8), vx: rand(-25, 25), vy: rand(-8, 36),
        life: rand(0.6, 1.5), max: 1.5, size: rand(1.2, 2.6), color: pick(['#ffd23f', '#ffc44d', '#fff2b0']), spark: true
      });
    }
    g.save();
    g.translate(s.x, s.y);
    g.scale(s.dir * k, k);
    glow(g, 50, -10, 190, '#9fc4ff', 0.16);
    sleighArt(g, t * 11);
    g.restore();

    if (this.o.presents && p > s.nextGift && s.nextGift < 0.85 && s.x > 40 && s.x < this.w - 40) {
      this.dropGift(s.x - s.dir * 75 * k, s.y + 10);
      s.nextGift += 0.17;
    }
  };

  /* ---------------------------------------------------- presents and sparks */

  Show.prototype.dropGift = function (x, y) {
    if (this.gifts.length >= 14) this.gifts.shift();
    var color = pick(BULBS);
    this.gifts.push({
      x: x, y: y, vy: 0, size: rand(28, 38), color: color,
      ribbon: color === '#ffb627' ? '#c8102e' : '#ffe9a8', phase: rand(0, TAU), landed: false, on: null
    });
  };

  Show.prototype.drawGifts = function (g, dt, t) {
    for (var i = 0; i < this.gifts.length; i++) {
      var p = this.gifts[i], s = p.size;
      if (p.on) {
        // ride along with the element it landed on, fall again if it goes away
        if (!p.on.el.isConnected) { p.on = null; p.landed = false; }
        else {
          var box = p.on.el.getBoundingClientRect();
          p.x = box.left + p.dx;
          p.y = box.top + p.dy;
        }
      } else if (!p.landed) {
        var before = p.y;
        p.vy = Math.min(p.vy + 160 * dt, 75);
        p.y += p.vy * dt;
        p.x += (Math.sin(t * 2 + p.phase) * 22 + this.wind * 0.25) * dt;
        p.x = clamp(p.x, s, this.w - s);
        for (var j = 0; j < this.ledges.length; j++) {
          var l = this.ledges[j];
          if (!l.on || p.x < l.x || p.x > l.x + l.width || before > l.y || p.y < l.y) continue;
          var r = l.el.getBoundingClientRect();
          p.y = l.y;
          p.on = l;
          p.dx = p.x - r.left;
          p.dy = p.y - r.top;
          p.landed = true;
          break;
        }
        if (!p.landed && p.y >= this.groundTop(p.x)) p.landed = true;
      } else {
        p.y = this.groundTop(p.x) + 3;
      }

      if (p.y < -60 || p.y > this.h + 60) continue;
      g.save();
      g.translate(p.x, p.y);
      if (!p.landed) {
        g.rotate(Math.sin(t * 2 + p.phase) * 0.18);
        g.strokeStyle = 'rgba(255,255,255,.7)';
        g.lineWidth = 1;
        g.beginPath();
        g.moveTo(-s * 0.9, -s * 2.2);
        g.lineTo(-s * 0.4, -s);
        g.moveTo(s * 0.9, -s * 2.2);
        g.lineTo(s * 0.4, -s);
        g.stroke();
        g.fillStyle = p.color;
        g.beginPath();
        g.arc(0, -s * 2.2, s * 0.9, Math.PI, 0);
        g.quadraticCurveTo(s * 0.45, -s * 2.5, 0, -s * 2.2);
        g.quadraticCurveTo(-s * 0.45, -s * 2.5, -s * 0.9, -s * 2.2);
        g.fill();
      } else if (this.mouse && Math.hypot(this.mouse.x - p.x, this.mouse.y - p.y + s / 2) < s) {
        g.rotate(Math.sin(t * 24) * 0.12);
        glow(g, 0, -s / 2, s * 1.8, '#ffffff', 0.5);
      }
      g.fillStyle = p.color;
      g.fillRect(-s / 2, -s, s, s);
      g.fillStyle = 'rgba(0,0,0,.18)';
      g.fillRect(s * 0.18, -s, s * 0.32, s);
      g.fillStyle = p.ribbon;
      g.fillRect(-s * 0.09, -s, s * 0.18, s);
      g.fillRect(-s / 2, -s * 0.62, s, s * 0.18);
      g.strokeStyle = p.ribbon;
      g.lineWidth = s * 0.11;
      g.beginPath();
      g.ellipse(-s * 0.17, -s * 1.1, s * 0.17, s * 0.1, 0.4, 0, TAU);
      g.ellipse(s * 0.17, -s * 1.1, s * 0.17, s * 0.1, -0.4, 0, TAU);
      g.stroke();
      g.restore();
    }
  };

  Show.prototype.openGift = function (x, y) {
    for (var i = this.gifts.length - 1; i >= 0; i--) {
      var p = this.gifts[i];
      if (Math.abs(x - p.x) < p.size * 0.8 && y > p.y - p.size * 1.6 && y < p.y + 6) {
        this.gifts.splice(i, 1);
        this.burst(p.x, p.y - p.size / 2, 60, 260);
        if (this.synth && !this.muted) this.synth.chime();
        return true;
      }
    }
    return false;
  };

  Show.prototype.burst = function (x, y, count, speed, color) {
    for (var i = 0; i < count; i++) {
      var a = rand(0, TAU), v = speed * Math.sqrt(Math.random()), life = rand(0.9, 1.9);
      this.bits.push({
        x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - (color ? 0 : speed * 0.4),
        life: life, max: life, size: rand(2.5, 5.5), color: color || pick(BULBS), spark: !!color, spin: rand(-12, 12)
      });
    }
  };

  Show.prototype.drawBits = function (g, dt) {
    var keep = [];
    for (var i = 0; i < this.bits.length; i++) {
      var b = this.bits[i];
      b.life -= dt;
      if (b.life <= 0) continue;
      var drag = Math.pow(b.spark ? 0.35 : 0.2, dt);
      b.vx *= drag;
      b.vy = b.vy * drag + (b.spark ? 55 : 230) * dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      var a = clamp(b.life / b.max * 1.8, 0, 1);
      if (b.spark) {
        glow(g, b.x, b.y, b.size * 3, b.color, a);
      } else {
        g.globalAlpha = a;
        g.fillStyle = b.color;
        g.save();
        g.translate(b.x, b.y);
        g.rotate(b.life * b.spin);
        g.fillRect(-b.size / 2, -b.size / 4, b.size, b.size / 2);
        g.restore();
        g.globalAlpha = 1;
      }
      keep.push(b);
    }
    this.bits = keep;
  };

  Show.prototype.launch = function () {
    if (this.reduced) return;
    this.rockets.push({
      x: rand(this.w * 0.12, this.w * 0.88), y: this.h, to: rand(this.h * 0.12, this.h * 0.45), color: pick(BULBS)
    });
  };

  Show.prototype.drawRockets = function (g, dt) {
    var keep = [];
    for (var i = 0; i < this.rockets.length; i++) {
      var r = this.rockets[i];
      r.y -= this.h * 0.85 * dt;
      glow(g, r.x, r.y, 9, '#fff2b0', 1);
      if (r.y <= r.to) this.burst(r.x, r.y, 80, 280, r.color);
      else keep.push(r);
    }
    this.rockets = keep;
  };

  /* -------------------------------------------------------- words in lights */

  Show.prototype.say = function (text, seconds) {
    if (!text) return;
    var w = this.w, h = this.h;
    var words = String(text).split(/\s+/);
    var lines = w < 800 && words.length > 1
      ? [words.slice(0, Math.ceil(words.length / 2)).join(' '), words.slice(Math.ceil(words.length / 2)).join(' ')]
      : [String(text)];
    var c = canvas(w, h * 0.5), g = c.getContext('2d', { willReadFrequently: true });
    var size = Math.min(150, h * 0.18);
    var font = function (px) { return 'italic 700 ' + px + 'px Georgia, "Times New Roman", serif'; };
    g.font = font(size);
    var widest = Math.max.apply(null, lines.map(function (l) { return g.measureText(l).width; }));
    if (widest > w * 0.9) size *= w * 0.9 / widest;
    g.font = font(size);
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    lines.forEach(function (line, i) {
      g.fillText(line, w / 2, c.height / 2 + (i - (lines.length - 1) / 2) * size * 1.1);
    });
    var data = g.getImageData(0, 0, c.width, c.height).data;
    var gap = Math.max(3, Math.round(size / 22)), dots = [];
    for (var y = 0; y < c.height; y += gap) {
      for (var x = 0; x < c.width; x += gap) {
        if (data[(y * c.width + x) * 4 + 3] > 140) {
          dots.push({
            x: x, y: y + h * 0.1,
            sx: x + rand(-220, 220), sy: rand(-h * 0.3, h * 0.2),
            delay: x / c.width * 0.9 + rand(0, 0.3), p: rand(0, TAU)
          });
        }
      }
    }
    this.words = { at: this.age, hold: seconds, dots: dots, r: gap * 0.42 };
  };

  Show.prototype.drawWords = function (g, t) {
    var words = this.words;
    if (!words) return;
    var age = this.age - words.at, leaving = age - words.hold;
    if (leaving > 3) {
      this.words = null;
      return;
    }
    var fade = leaving > 0 ? 1 - ease(leaving / 2.6) : 1;
    // a soft shadow keeps the letters legible over whatever the page holds
    g.save();
    g.translate(this.w / 2, this.h * 0.35);
    g.scale(this.w * 0.48, this.h * 0.2);
    var shade = g.createRadialGradient(0, 0, 0, 0, 0, 1);
    var a = 0.72 * fade * ease(age / 1.5);
    shade.addColorStop(0, 'rgba(6,10,36,' + a + ')');
    shade.addColorStop(0.6, 'rgba(6,10,36,' + a * 0.7 + ')');
    shade.addColorStop(1, 'rgba(6,10,36,0)');
    g.fillStyle = shade;
    g.fillRect(-1, -1, 2, 2);
    g.restore();

    var gold = glowSprite('#ffc44d'), r = words.r;
    for (var i = 0; i < words.dots.length; i++) {
      var d = words.dots[i];
      var p = this.reduced ? 1 : ease((age - d.delay) / 1.6);
      var x = d.sx + (d.x - d.sx) * p, y = d.sy + (d.y - d.sy) * p;
      if (leaving > 0 && !this.reduced) {
        x += Math.sin(d.p + leaving * 3) * leaving * 14;
        y += leaving * leaving * (14 + d.p * 6);
      }
      var alpha = fade * (this.reduced ? ease(age) : clamp((age - d.delay) * 2, 0, 1));
      if (alpha <= 0) continue;
      g.globalAlpha = alpha * (this.reduced ? 0.5 : 0.35 + 0.25 * Math.sin(t * 3 + d.p));
      g.drawImage(gold, x - r * 3, y - r * 3, r * 6, r * 6);
      g.globalAlpha = alpha;
      g.fillStyle = '#fff6d8';
      g.fillRect(x - r / 2, y - r / 2, r, r);
    }
    g.globalAlpha = 1;
  };

  /* ------------------------------------------------------------------- music */

  Show.prototype.startMusic = function () {
    var self = this, o = this.o;
    this.next = 0;
    this.queue = [];
    this.clockAt = performance.now();
    if (o.music === false) {
      this.setTitle(o.message);
    } else if (o.music) {
      var audio = this.audio = new Audio(o.music);
      audio.volume = clamp(o.volume, 0, 1);
      audio.loop = !!o.loop;
      audio.onended = function () { self.finish(); };
      this.setTitle(o.message);
      var p = audio.play();
      if (p) p.catch(function () { self.needSound(); });
    } else {
      try {
        this.synth = new Synth(clamp(o.volume, 0, 1));
      } catch (err) {
        return; // no Web Audio: the show still runs on the page clock
      }
      var ac = this.synth.ac;
      this.zero = ac.currentTime + 0.4;
      if (ac.state !== 'running') {
        // browsers keep audio off until the visitor clicks; resume() settles once allowed
        this.needSound();
        ac.resume().then(function () {
          if (ac.state === 'running' && self.synth) self.soundIsOn();
        }, function () {});
      }
    }
    this.timer = setInterval(function () { self.schedule(); }, 120);
    this.schedule();
  };

  Show.prototype.needSound = function () {
    this.blocked = true;
    if (this.soundButton) this.soundButton.textContent = 'Turn sound on';
  };

  Show.prototype.soundIsOn = function () {
    this.blocked = false;
    if (this.soundButton) this.soundButton.textContent = this.muted ? 'Unmute' : 'Mute';
  };

  Show.prototype.toggleSound = function () {
    var self = this;
    if (this.blocked) {
      if (this.audio) this.audio.play().then(function () { self.soundIsOn(); }, function () {});
      else if (this.synth) this.synth.ac.resume().then(function () { self.soundIsOn(); }, function () {});
      return;
    }
    this.muted = !this.muted;
    if (this.audio) this.audio.muted = this.muted;
    if (this.synth) this.synth.out.gain.value = this.muted ? 0 : clamp(this.o.volume, 0, 1);
    this.soundButton.textContent = this.muted ? 'Unmute' : 'Mute';
  };

  // Seconds into the score: the audio clock when sound is running, else the page clock.
  Show.prototype.songTime = function () {
    var ac = this.synth && this.synth.ac;
    if (ac && ac.state === 'running') {
      var time = ac.currentTime - this.zero;
      this.clockAt = performance.now() - time * 1000;
      return time;
    }
    if (ac) this.zero = ac.currentTime - (performance.now() - this.clockAt) / 1000;
    return (performance.now() - this.clockAt) / 1000;
  };

  // Queue notes a little ahead; the lookahead covers throttled background tabs.
  Show.prototype.schedule = function () {
    if (this.ending) return;
    var events = this.score.events, now = this.songTime();
    var audible = this.synth && this.synth.ac.state === 'running';
    while (this.next < events.length && events[this.next].t < now + 1.4) {
      var e = events[this.next++];
      if (e.t < now - 0.1) continue;
      if (audible) this.synth.play(e, this.zero + e.t);
      if (e.kind === 'note') this.queue.push(e);
    }
  };

  Show.prototype.setTitle = function (title) {
    if (this.name) this.name.textContent = title;
  };

  /* ----------------------------------------------------------------- the loop */

  Show.prototype.direct = function (now) {
    var self = this, cues = this.score.cues;
    while (this.queue.length && this.queue[0].t <= now) {
      this.queue.shift();
      this.pulse[this.step++ % BULBS.length] = 1;
    }
    var index = 0;
    for (var i = 0; i < cues.length; i++) if (now >= cues[i].t) index = i;
    this.songIndex = index;
    this.songAge = now - cues[index].t;
    if (!this.audio && this.o.music !== false && this.titled !== index) {
      this.titled = index;
      this.setTitle(cues[index].title);
    }
    if (this.audio) {
      this.songIndex = 0;
      this.songAge = this.age;
    }

    function once(key, when, fn) {
      if (!self.done[key] && self.songAge >= when) {
        self.done[key] = true;
        fn();
      }
    }
    // without the carols there is no Silent Night, so the wise men set out on their own
    if (this.audio || this.o.music === false) once('magi', 12, function () { self.magiAt = self.age; });
    if (this.songIndex === 0) {
      once('sleigh1', 6.5, function () { self.flySleigh(1); });
      once('sleigh2', 23, function () { self.flySleigh(-1); });
    } else if (this.songIndex === 1) {
      once('magi', 0, function () { if (self.magiAt === undefined) self.magiAt = self.age; });
      once('blessing', 12, function () { self.say(self.o.blessing, 9); });
      once('star1', 5, function () { self.shoot(); });
      once('star2', 22, function () { self.shoot(); });
      once('sleigh3', 30, function () { self.flySleigh(1); });
    } else {
      once('sleigh4', 1, function () { self.flySleigh(-1); });
      once('words', 10, function () { self.say(self.o.message, 8); });
      var shell = Math.floor((this.songAge - 4) / 0.8);
      if (shell >= 0 && shell < 20) once('rocket' + shell, 4, function () { self.launch(); });
    }

    if (!this.audio && now > this.score.length + 4) {
      if (this.o.loop) this.restart();
      else this.finish();
    }
  };

  Show.prototype.shoot = function () {
    if (!this.reduced) this.shooting = { at: this.age, x: rand(this.w * 0.05, this.w * 0.5), y: rand(this.h * 0.08, this.h * 0.25) };
  };

  Show.prototype.restart = function () {
    this.done = {};
    this.titled = null;
    this.next = 0;
    this.queue.length = 0;
    this.clockAt = performance.now() + 400;
    if (this.synth) this.zero = this.synth.ac.currentTime + 0.4;
  };

  Show.prototype.tick = function (now) {
    var dt = Math.min(0.05, (now - this.last) / 1000);
    if (dt < 0) dt = 0;
    this.last = now;
    this.age += dt;
    var g = this.g, t = this.age, o = this.o;

    if (!this.ending) this.direct(this.songTime());
    for (var i = 0; i < this.pulse.length; i++) this.pulse[i] *= Math.pow(0.06, dt);
    this.gust *= Math.pow(0.25, dt);
    this.wind = this.gust + (this.reduced ? 0 : Math.sin(t * 0.23) * 14);
    var calm = !this.audio && this.songIndex === 1 ? ease(this.songAge / 5) : 0;
    this.calm = this.calm === undefined ? 0 : this.calm + (calm - this.calm) * Math.min(1, dt * 0.8);

    if (!this.scanned || t - this.scanned > 2) {
      this.scanned = t;
      this.scanLedges();
    } else {
      this.measure();
    }

    g.clearRect(0, 0, this.w, this.h);
    if (o.sky) this.drawSky(g, t, this.calm);
    this.drawSleigh(g, t);
    this.drawRockets(g, dt);
    if (o.village) g.drawImage(this.village, 0, this.h - this.villageH, this.w, this.villageH);
    this.drawGround(g);
    if (o.tree) this.drawTree(g, t);
    this.drawPiles(g);
    if (o.lights) this.drawLights(g, t);
    this.drawGifts(g, dt, t);
    if (o.nativity) this.drawNativity(g, t);
    this.updateSnow(g, dt, this.calm);
    this.drawWords(g, t);
    this.drawBits(g, dt);

    if (this.host) this.raf = requestAnimationFrame(this.frame);
  };

  // the songs are over: fade out, then remove everything
  Show.prototype.finish = function () {
    var self = this;
    if (this.ending) return;
    this.ending = 1;
    this.sky.style.opacity = 0;
    this.cv.style.opacity = 0;
    this.endTimer = setTimeout(function () { self.destroy(); }, 1900);
  };

  Show.prototype.stop = function () {
    this.destroy();
  };

  Show.prototype.destroy = function () {
    if (!this.host) return;
    cancelAnimationFrame(this.raf);
    clearInterval(this.timer);
    clearTimeout(this.endTimer);
    this.listeners.forEach(function (l) { l[0].removeEventListener(l[1], l[2], l[3]); });
    if (this.audio) {
      this.audio.onended = null;
      this.audio.pause();
    }
    if (this.synth) {
      this.synth.ac.close();
      this.synth = null;
    }
    this.host.remove();
    this.host = null;
    this.ending = 1;
    if (active === this) active = null;
    document.dispatchEvent(new CustomEvent('merrychristmas:stop'));
  };

  /* --------------------------------------------------------------- public API */

  var active = null;
  var script = document.currentScript;

  // data-* attributes on the script tag, e.g. data-message="Happy holidays" data-snow="2"
  function fromAttributes() {
    var found = {};
    if (!script) return found;
    Object.keys(DEFAULTS).forEach(function (key) {
      var v = script.getAttribute('data-' + key);
      if (v === null) return;
      if (v === 'true' || v === 'false') found[key] = v === 'true';
      else found[key] = typeof DEFAULTS[key] === 'number' ? Number(v) : v;
    });
    return found;
  }

  function start(options) {
    if (active) active.destroy();
    active = new Show(Object.assign({}, DEFAULTS, fromAttributes(), options));
    document.dispatchEvent(new CustomEvent('merrychristmas:start'));
  }

  // Starts the show, or ends it if one is running. Returns false for use in onclick.
  function merryChristmas(options) {
    if (active) active.destroy();
    else start(options);
    return false;
  }
  merryChristmas.version = '2.0.0';
  merryChristmas.start = function (options) { start(options); return false; };
  merryChristmas.stop = function () { if (active) active.destroy(); return false; };
  merryChristmas.isPlaying = function () { return !!active; };
  window.merryChristmas = merryChristmas;

  // yoursite.com/?merrychristmas starts the show on load, handy for sending to someone
  function autostart() {
    var wanted = /[?&#]merrychristmas\b/i.test(location.search + location.hash) ||
      (script && script.hasAttribute('data-autostart'));
    if (wanted && !active) start();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', autostart);
  else autostart();
})();
