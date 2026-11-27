/* =========================================================
   বড়দিনের দৃশ্য – script.js
   গঠন: ছোট helper  →  Snow ক্লাস  →  Scene ক্লাস  →  শুরু (init)
   ========================================================= */
'use strict';

const NS = 'http://www.w3.org/2000/svg';

/* ---------- Helper: SVG উপাদান বানানোর শর্টকাট ---------- */
function el(tag, attrs = {}, parent = null) {
  const node = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
  if (parent) parent.appendChild(node);
  return node;
}

/* ---------- Helper: সিড-ভিত্তিক random (প্রতিবার একই জায়গায় আলো পড়বে) ---------- */
function seededRandom(seed) {
  return () => (seed = (seed * 16807) % 2147483647) / 2147483647;
}

/* ---------- Helper: পাঁচ কোণা তারার বিন্দু ---------- */
function starPoints(cx, cy, outer, inner) {
  const pts = [];
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? outer : inner;
    const a = (Math.PI / 5) * i - Math.PI / 2;
    pts.push(`${(cx + r * Math.cos(a)).toFixed(1)},${(cy + r * Math.sin(a)).toFixed(1)}`);
  }
  return pts.join(' ');
}

/* =========================================================
   Snow: Canvas দিয়ে বরফ পড়া
   ========================================================= */
class Snow {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.flakes = [];
    this.enabled = true;
    this.paused = false;
    this.resize();
    window.addEventListener('resize', () => this.resize());
    this.loop = this.loop.bind(this);
    requestAnimationFrame(this.loop);
  }

  resize() {
    // হাই-ডিপিআই স্ক্রিনেও ঝকঝকে রাখতে devicePixelRatio ব্যবহার
    const dpr = window.devicePixelRatio || 1;
    const { clientWidth: w, clientHeight: h } = this.canvas;
    this.canvas.width = w * dpr;
    this.canvas.height = h * dpr;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.w = w; this.h = h;
    const count = Math.round((w * h) / 6000);      // স্ক্রিন যত বড়, বরফ তত বেশি
    this.flakes = Array.from({ length: count }, () => this.makeFlake(true));
  }

  makeFlake(randomY = false) {
    return {
      x: Math.random() * this.w,
      y: randomY ? Math.random() * this.h : -5,
      r: Math.random() * 2.2 + 0.8,
      speed: Math.random() * 0.8 + 0.4,
      drift: Math.random() * Math.PI * 2
    };
  }

  loop() {
    this.ctx.clearRect(0, 0, this.w, this.h);
    if (this.enabled) {
      this.ctx.fillStyle = 'rgba(255,255,255,.9)';
      for (const f of this.flakes) {
        if (!this.paused) {
          f.y += f.speed;
          f.drift += 0.02;
          f.x += Math.sin(f.drift) * 0.4;
          if (f.y > this.h) Object.assign(f, this.makeFlake());
        }
        this.ctx.beginPath();
        this.ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        this.ctx.fill();
      }
    }
    requestAnimationFrame(this.loop);
  }
}

/* =========================================================
   Scene: দৃশ্যের সব উপাদান এখানে তৈরি ও নিয়ন্ত্রিত হয়
   ========================================================= */
class Scene {
  constructor(svg) {
    this.svg = svg;
    this.layers = {
      sky: svg.querySelector('#layer-sky'),
      ground: svg.querySelector('#layer-ground'),
      tree: svg.querySelector('#layer-tree'),
      gifts: svg.querySelector('#layer-gifts'),
      children: svg.querySelector('#layer-children'),
      dog: svg.querySelector('#layer-dog')
    };
    this.rand = seededRandom(42);
    this.status = document.getElementById('status');
  }

  /* একবারে সব আঁকা */
  build() {
    this.addSky();
    this.addGround();
    this.addTree();
    this.addGifts();
    this.addChildren();
    this.addDog();
    return this;
  }

  /* --- আকাশ ও ছোট তারা --- */
  addSky() {
    el('rect', { class: 'sky', x: 0, y: 0, width: 800, height: 500 }, this.layers.sky);
    for (let i = 0; i < 40; i++) {
      el('circle', {
        class: 'sky-star',
        cx: this.rand() * 800, cy: this.rand() * 260,
        r: this.rand() * 1.4 + 0.4, fill: '#fff',
        style: `animation-delay:${(this.rand() * 3).toFixed(2)}s`
      }, this.layers.sky);
    }
  }

  /* --- বরফে ঢাকা মাটি --- */
  addGround() {
    el('path', {
      d: 'M0 430 Q200 405 400 420 T800 415 V500 H0 Z',
      fill: '#eef4ff'
    }, this.layers.ground);
  }

  /* --- গাছ: তিন স্তর + কাণ্ড + তারা + আলো --- */
  addTree() {
    const g = this.layers.tree;
    el('rect', { x: 385, y: 365, width: 30, height: 55, rx: 4, fill: '#6b4226' }, g);

    // [চূড়া y, ভিত্তি y, অর্ধ-প্রস্থ, রঙ]
    const layers = [
      { top: 120, base: 215, half: 55,  fill: '#1f6b4a' },
      { top: 160, base: 290, half: 80,  fill: '#1a5e41' },
      { top: 215, base: 375, half: 110, fill: '#14503a' }
    ];
    layers.forEach(l => {
      el('polygon', {
        points: `400,${l.top} ${400 - l.half},${l.base} ${400 + l.half},${l.base}`,
        fill: l.fill
      }, g);
    });

    // তারা (মাথায়)
    el('polygon', {
      class: 'star-glow',
      points: starPoints(400, 112, 20, 8),
      fill: '#ffd25e', filter: 'url(#glow)'
    }, g);

    // আলো: প্রতিটি স্তরের ভেতরে এলোমেলো বিন্দু
    const colors = ['#ff5b6e', '#ffd25e', '#6fd0ff', '#b69cff', '#ffffff'];
    layers.forEach(l => {
      const count = Math.round(l.half / 6);
      for (let i = 0; i < count; i++) {
        const y = l.top + 18 + this.rand() * (l.base - l.top - 28);
        const maxHalf = (l.half * (y - l.top)) / (l.base - l.top) - 8;
        const x = 400 + (this.rand() * 2 - 1) * maxHalf;
        el('circle', {
          class: 'light', cx: x.toFixed(1), cy: y.toFixed(1), r: 4.2,
          fill: colors[Math.floor(this.rand() * colors.length)],
          style: `animation-delay:${(this.rand() * 1.6).toFixed(2)}s`
        }, g);
      }
    });
  }

  /* --- উপহার: ফোকাসযোগ্য, ক্লিকে ripple --- */
  addGifts() {
    const defs = [
      { x: 300, w: 44, h: 34, body: '#d23a48', ribbon: '#ffd25e', label: 'লাল উপহার' },
      { x: 352, w: 36, h: 28, body: '#3b7dd8', ribbon: '#ffffff', label: 'নীল উপহার' },
      { x: 412, w: 48, h: 40, body: '#8e5bd6', ribbon: '#ffd25e', label: 'বেগুনি উপহার' },
      { x: 468, w: 34, h: 26, body: '#2aa876', ribbon: '#ffffff', label: 'সবুজ উপহার' }
    ];
    defs.forEach(d => this.makeGift(d));
  }

  makeGift({ x, w, h, body, ribbon, label }) {
    const baseY = 424;
    const g = el('g', {
      class: 'gift', tabindex: 0, role: 'button',
      'aria-label': `${label} – খুলতে Enter চাপুন`
    }, this.layers.gifts);
    const y = baseY - h;
    el('rect', { x, y, width: w, height: h, rx: 3, fill: body }, g);
    el('rect', { x: x + w / 2 - 4, y, width: 8, height: h, fill: ribbon }, g);
    el('rect', { x, y: y + h / 2 - 4, width: w, height: 8, fill: ribbon }, g);
    el('ellipse', { cx: x + w / 2 - 7, cy: y - 3, rx: 8, ry: 5, fill: ribbon }, g);
    el('ellipse', { cx: x + w / 2 + 7, cy: y - 3, rx: 8, ry: 5, fill: ribbon }, g);

    const open = () => this.openGift(g, x + w / 2, y + h / 2, label);
    g.addEventListener('click', open);
    g.addEventListener('keydown', e => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); }
    });
  }

  openGift(g, cx, cy, label) {
    // লাফ
    g.classList.remove('pop'); void g.getBoundingClientRect(); g.classList.add('pop');
    // ঢেউ: নতুন বৃত্ত যোগ করে অ্যানিমেশন শেষে সরিয়ে ফেলা
    const ring = el('circle', { class: 'ripple', cx, cy, r: 18 }, this.layers.gifts);
    ring.addEventListener('animationend', () => ring.remove());
    this.status.textContent = `${label} খোলা হলো! 🎁`;
  }

  /* --- শিশু: দুই হাত নেড়ে স্বাগত --- */
  addChildren() {
    const kids = [
      { x: 70,  s: 1.15, coat: '#d23a48', delay: 0 },
      { x: 140, s: 1.0,  coat: '#3b7dd8', delay: .2 },
      { x: 205, s: 1.2,  coat: '#2aa876', delay: .4 },
      { x: 590, s: 1.1,  coat: '#8e5bd6', delay: .1 },
      { x: 660, s: 1.25, coat: '#ff9b3d', delay: .3 },
      { x: 730, s: 1.0,  coat: '#e8508a', delay: .5 }
    ];
    kids.forEach((k, i) => this.makeChild(k, i));
  }

  makeChild({ x, s, coat, delay }, i) {
    const y = 438 + (i % 2) * 8;            // সামনে-পিছনে ভাব আনতে
    const g = el('g', {
      transform: `translate(${x} ${y}) scale(${s})`,
      role: 'img', 'aria-label': 'হাত নাড়ানো একটি শিশু'
    }, this.layers.children);
    const inner = el('g', { class: 'kid-bounce', style: `--delay:${delay}s` }, g);

    el('rect', { x: -8, y: -16, width: 6, height: 16, rx: 2, fill: '#3a3a5a' }, inner);   // পা
    el('rect', { x: 2,  y: -16, width: 6, height: 16, rx: 2, fill: '#3a3a5a' }, inner);
    el('rect', { x: -12, y: -42, width: 24, height: 28, rx: 8, fill: coat }, inner);       // শরীর
    el('circle', { cx: 0, cy: -52, r: 11, fill: '#f5c9a0' }, inner);                       // মাথা
    el('circle', { cx: -4, cy: -53, r: 1.5, fill: '#222' }, inner);                         // চোখ
    el('circle', { cx: 4,  cy: -53, r: 1.5, fill: '#222' }, inner);
    el('path', { d: 'M-4 -48 Q0 -44 4 -48', stroke: '#c0392b', 'stroke-width': 1.6, fill: 'none', 'stroke-linecap': 'round' }, inner);
    // সান্তা টুপি
    el('path', { d: 'M-11 -58 Q0 -80 11 -58 Z', fill: '#d23a48' }, inner);
    el('rect', { x: -12, y: -61, width: 24, height: 5, rx: 2.5, fill: '#fff' }, inner);
    el('circle', { cx: 0, cy: -73, r: 3.2, fill: '#fff' }, inner);

    // হাত: বাম (--dir:1) ও ডান (--dir:-1)
    [[-12, 1], [12, -1]].forEach(([sx, dir]) => {
      const arm = el('g', { transform: `translate(${sx} -38)` }, inner);
      el('rect', {
        class: 'arm', x: -2.5, y: 0, width: 5, height: 18, rx: 2.5, fill: coat,
        style: `--dir:${dir}; --delay:${delay + (dir > 0 ? 0 : .25)}s`
      }, arm);
    });
  }

  /* --- কুকুরছানা: লেজ নাড়ে --- */
  addDog() {
    const g = el('g', {
      transform: 'translate(515 438) scale(1.25)',
      role: 'img', 'aria-label': 'লেজ নাড়ানো একটি ছোট্ট কুকুরছানা'
    }, this.layers.dog);
    const fur = '#d9a066', dark = '#8a5a2b';

    // লেজ (সবার আগে যাতে শরীরের পিছনে থাকে)
    const tailBase = el('g', { transform: 'translate(-20 -24)' }, g);
    el('path', {
      class: 'tail', d: 'M0 0 Q-10 -4 -13 -17',
      stroke: fur, 'stroke-width': 6, 'stroke-linecap': 'round', fill: 'none'
    }, tailBase);

    // পা
    [-14, -6, 10, 18].forEach(px => el('rect', { x: px - 3, y: -12, width: 6, height: 12, rx: 3, fill: fur }, g));
    // শরীর
    el('ellipse', { cx: 0, cy: -20, rx: 22, ry: 12, fill: fur }, g);
    // মাথা
    el('circle', { cx: 24, cy: -32, r: 12, fill: fur }, g);
    // কান
    el('ellipse', { cx: 15, cy: -36, rx: 5, ry: 9, fill: dark, transform: 'rotate(15 15 -36)' }, g);
    el('ellipse', { cx: 33, cy: -37, rx: 5, ry: 9, fill: dark, transform: 'rotate(-15 33 -37)' }, g);
    // মুখ
    el('ellipse', { cx: 29, cy: -28, rx: 7, ry: 5, fill: '#f3d7b5' }, g);
    el('circle', { cx: 33, cy: -30, r: 2.4, fill: '#222' }, g);                 // নাক
    el('circle', { cx: 21, cy: -35, r: 1.8, fill: '#222' }, g);                 // চোখ
    el('circle', { cx: 28, cy: -35, r: 1.8, fill: '#222' }, g);
    // গলার লাল ফিতা
    el('path', { d: 'M13 -24 Q20 -19 27 -22', stroke: '#d23a48', 'stroke-width': 3, fill: 'none', 'stroke-linecap': 'round' }, g);
  }

  /* --- নিয়ন্ত্রণ --- */
  setPaused(flag)  { this.svg.closest('body').classList.toggle('paused', flag); }
  setLights(flag)  { this.svg.classList.toggle('lights-off', !flag); }
}

/* =========================================================
   শুরু (init): বোতামগুলোর সাথে Scene ও Snow জুড়ে দেওয়া
   ========================================================= */
function init() {
  const scene = new Scene(document.getElementById('scene')).build();
  const snow = new Snow(document.getElementById('snow'));

  // সিস্টেমে "কম নড়াচড়া" চালু থাকলে আগে থেকেই থামানো
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce) snow.enabled = false;

  const toggle = (btn, onLabel, offLabel, handler, initial) => {
    let on = initial;
    const render = () => {
      btn.setAttribute('aria-pressed', String(on));
      btn.textContent = on ? onLabel : offLabel;
    };
    btn.addEventListener('click', () => { on = !on; handler(on); render(); });
    render();
  };

  toggle(document.getElementById('btn-pause'),
    'অ্যানিমেশন চালু করুন', 'অ্যানিমেশন থামান',
    on => { scene.setPaused(on); snow.paused = on; }, false);
  // নোট: এখানে on = "থামানো অবস্থা", তাই লেবেল উল্টো
  const pauseBtn = document.getElementById('btn-pause');
  pauseBtn.textContent = 'অ্যানিমেশন থামান';

  toggle(document.getElementById('btn-snow'),
    'বরফ পড়া বন্ধ করুন', 'বরফ চালু করুন',
    on => { snow.enabled = on; }, !reduce);

  toggle(document.getElementById('btn-lights'),
    'আলো বন্ধ করুন', 'আলো চালু করুন',
    on => scene.setLights(on), true);
}

document.addEventListener('DOMContentLoaded', init);