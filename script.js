/*/* ছোট ছোট তারার অবস্থান তৈরি করে */
function createStars() {
  const field = document.getElementById('star-field');
  if (!field) return;

  const count = Math.min(90, Math.floor((window.innerWidth * window.innerHeight) / 11000));
  const fragment = document.createDocumentFragment();

  for (let i = 0; i < count; i++) {
    const star = document.createElement('span');
    star.className = 'twinkle';
    star.style.left = `${Math.random() * 100}%`;
    star.style.top = `${Math.random() * 100}%`;
    star.style.animationDelay = `${Math.random() * 4}s`;
    star.style.animationDuration = `${2.5 + Math.random() * 3}s`;
    fragment.appendChild(star);
  }

  field.replaceChildren(fragment);
}

/* Canvas-এ নরম গতিতে তুষারপাত */
class Snow {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.flakes = [];
    this.width = 0;
    this.height = 0;
    this.motionAllowed = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    this.resize();
    window.addEventListener('resize', () => this.resize());
    this.frame = this.frame.bind(this);

    if (this.motionAllowed) requestAnimationFrame(this.frame);
  }

  resize() {
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.canvas.width = Math.floor(this.width * ratio);
    this.canvas.height = Math.floor(this.height * ratio);
    this.ctx.setTransform(ratio, 0, 0, ratio, 0, 0);

    const amount = Math.min(150, Math.floor((this.width * this.height) / 8500));
    this.flakes = Array.from({ length: amount }, () => this.makeFlake(true));
  }

  makeFlake(randomY = false) {
    return {
      x: Math.random() * this.width,
      y: randomY ? Math.random() * this.height : -8,
      radius: 0.7 + Math.random() * 2,
      speed: 0.45 + Math.random() * 1.1,
      drift: Math.random() * Math.PI * 2,
      opacity: 0.35 + Math.random() * 0.55
    };
  }

  frame() {
    this.ctx.clearRect(0, 0, this.width, this.height);

    for (const flake of this.flakes) {
      flake.y += flake.speed;
      flake.drift += 0.012;
      flake.x += Math.sin(flake.drift) * 0.35;

      if (flake.y > this.height + 8) Object.assign(flake, this.makeFlake());

      this.ctx.beginPath();
      this.ctx.arc(flake.x, flake.y, flake.radius, 0, Math.PI * 2);
      this.ctx.fillStyle = `rgba(255, 255, 255, ${flake.opacity})`;
      this.ctx.fill();
    }

    requestAnimationFrame(this.frame);
  }
}