/* @part icon-ripple-bg */
function mountIconRippleBg(canvas) {
  const ctx = canvas.getContext('2d');
  const ring = (x, y, r) => 'M' + (x-r) + ' ' + y + 'a' + r + ' ' + r + ' 0 1 1 ' + (r*2) + ' 0a' + r + ' ' + r + ' 0 1 1 ' + (-r*2) + ' 0';
  const box = (x, y, w, h) => 'M' + (x+2) + ' ' + y + 'h' + (w-4) + 'q2 0 2 2v' + (h-4) + 'q0 2-2 2h' + (4-w) + 'q-2 0-2-2v' + (4-h) + 'q0-2 2-2Z';
  const square = box(3,3,18,18), dot = (x,y) => ring(x,y,.65);
  const glyphs = [
    // 相机、日历、邮件、购物车、锁、位置、公文包、礼物、火箭
    'M2 9Q2 7 4 7H7L9 4H15L17 7H20Q22 7 22 9V18Q22 20 20 20H4Q2 20 2 18Z'+ring(12,13,4),
    box(3,5,18,16)+'M3 10H21M8 3V7M16 3V7',
    box(2,5,20,14)+'M3 7L12 13 21 7',
    'M2 4H5L8 15H19L22 7H6'+dot(9,20)+dot(18,20),
    box(4,10,16,11)+'M7 10V8A5 5 0 1 1 17 8V10M12 15V16',
    'M12 22Q4 14 4 10A8 8 0 1 1 20 10Q20 14 12 22Z'+ring(12,10,3),
    box(2,7,20,14)+'M8 7V4H16V7M2 12Q12 15 22 12M10 13V15H14V13',
    box(3,10,18,11)+box(2,7,20,4)+'M12 7V21M12 7Q3 8 6 3Q9 0 12 7Q21 8 18 3Q15 0 12 7',
    'M6 14Q10 3 22 2Q21 14 10 18ZM8 10H4L2 14H6M14 16V20L10 22V18M6 18Q2 18 2 22Q6 22 6 18Z'+ring(15,9,2),
    // 耳机、钱包、书、相册、文件夹、星、齿轮、搜索、星芒
    'M3 16V12A9 9 0 0 1 21 12V16'+box(3,11,4,10)+box(17,11,4,10),
    box(3,7,18,14)+'M3 11V5Q3 3 5 3H15L18 7M21 12H17Q14 14 17 16H21',
    'M12 7Q12 4 9 4H2V17H8Q11 17 12 20Q13 17 16 17H22V4H15Q12 4 12 7V20',
    square+'M3 17L9 12 13 16 16 13 21 17'+dot(8,8),
    'M3 6Q3 4 5 4H10L13 7H19Q21 7 21 9V18Q21 20 19 20H5Q3 20 3 18Z',
    'M12 2L15 9 22 10 17 15 18 22 12 18 6 22 7 15 2 10 9 9Z',
    'M10 2H14L15 6 19 5 22 9 18 12 22 15 19 19 15 18 14 22H10L9 18 5 19 2 15 6 12 2 9 5 5 9 6Z'+ring(12,12,3),
    ring(10,10,7)+'M15 15L21 21',
    'M14 8L16 13 21 15 16 17 14 22 12 17 7 15 12 13ZM6 2L7 5 10 6 7 7 6 10 5 7 2 6 5 5Z',
    // 通信与日常
    'M3 21V6Q3 4 5 4H19Q21 4 21 6V16Q21 18 19 18H7Z',
    'M3 3H8L10 9 8 11Q9 15 13 16L15 14 21 16V21Q4 22 3 3Z',
    'M12 2L20 6V13Q20 19 12 22Q4 19 4 13V6Z',
    'M4 22V3Q9 5 13 3T20 3V14Q15 13 12 15T4 15',
    ring(6,12,4)+'M10 12H22M16 12V16M20 12V15',
    box(2,8,20,13)+'M8 3L12 8 16 3',
    'M6 10V2H15L18 5V10M6 18H2V10H22V18H18'+box(6,15,12,7),
    'M2 12A10 10 0 0 1 22 12Q19 10 17 12Q14 10 12 12Q10 10 7 12Q5 10 2 12M12 12V19Q15 24 18 19',
    'M3 11H17V18Q17 22 13 22H7Q3 22 3 18ZM17 12Q24 12 21 17H17M7 7L9 3M12 7L14 3',
    // 交通与天气
    'M3 7L11 8Q16 2 22 2Q21 8 16 13L17 21 14 22 11 16 8 19V22L2 16H5L8 13 2 10Z',
    'M2 16V11L5 6H13L17 11 22 13V17H20M15 17H9M3 11H17M9 6V11'+ring(6,17,2.5)+ring(17,17,2.5),
    'M3 17H1V4H16L23 12V17H21M15 17H9M1 10H14L16 12H23M8 4V10M14 4V10'+ring(6,17,2.5)+ring(18,17,2.5),
    ring(5,18,4)+ring(19,18,4)+ring(16,4,1)+'M12 7L8 10 12 13V17M12 7H15L17 11H20',
    ring(12,12,9)+'M3 12H21M12 3Q3 12 12 21Q21 12 12 3',
    ring(12,12,5)+'M12 2V3M12 21V22M2 12H3M21 12H22M5 5L6 6M18 18L19 19M5 19L6 18M18 6L19 5',
    'M21 12A9 9 0 1 1 12 3Q9 15 21 12Z',
    'M6 19A4 4 0 1 1 6 11A6 6 0 1 1 18 11A4 4 0 1 1 18 19Z',
    'M14 2L3 14H11L10 22 21 10H13Z',
    // 火焰、雨滴、叶片、树、锚、奖杯、王冠、钻石、菱形
    'M11 2Q22 7 21 15A9 8 0 0 1 4 10Q10 17 11 2Z',
    'M12 2Q4 11 4 15A8 7 0 0 0 20 15Q20 11 12 2Z',
    'M21 2C16 8 3 4 5 16Q6 22 15 19Q22 16 21 2ZM2 22L12 12',
    'M12 2L6 9H9L4 15H8L3 20H21L16 15H20L15 9H18ZM12 20V23',
    ring(12,5,3)+'M12 8V22M3 14Q4 21 12 22Q20 21 21 14M3 14H7M17 14H21',
    'M7 3H17V11A5 5 0 1 1 7 11ZM7 6H2Q2 13 7 12M17 6H22Q22 13 17 12M12 16V21M7 21H17',
    'M2 7L7 11 12 4 17 11 22 7 20 20H4ZM4 15H20',
    'M2 10L7 4H17L22 10 12 21ZM2 10H22M7 4L12 10 17 4',
    'M12 2L22 12 12 22 2 12Z',
    // 游戏与音视频
    'M3 6H7A3 3 0 1 1 13 6H18V10A3 3 0 1 1 18 16V21H3V16A3 3 0 1 0 3 10Z',
    'M5 5H19Q22 5 23 18Q21 22 17 17L15 15H9L7 17Q3 22 1 18Q2 5 5 5ZM6 10H10M8 8V12'+dot(17,9)+dot(15,12),
    square+[7,17].flatMap(x=>[7,17].map(y=>dot(x,y))).join('')+dot(12,12),
    ring(5,18,3)+ring(18,15,3)+'M8 18V5L21 3V15',
    box(9,2,6,13)+'M4 12A8 7 0 0 0 20 12M12 19V22M8 22H16',
    box(2,11,14,10)+'M16 14L22 11V21L16 18'+ring(6,5,2.5)+ring(15,5,2.5),
    square+'M8 3V21M16 3V21M3 9H8M3 15H8M16 9H21M16 15H21M8 12H16',
    box(2,8,20,12)+ring(8,14,2)+'M5 8L17 3M14 12H19M14 16H19',
    box(5,2,14,20)+ring(12,15,3)+dot(12,7),
    // 玻璃下的两行
    'M20 14Q12 11 14 19Q14 22 10 22A10 10 0 1 1 22 11Q22 13 20 14Z'+dot(6,13)+dot(8,8)+dot(13,6)+dot(17,9),
    'M4 5L20 5V19H4ZM12 5V19M4 11H20',
    'M7 3L17 3 15 21H9ZM8 8H16',
    ring(12,7,5)+ring(12,17,5)+dot(12,7)+dot(12,17),
    'M9 2H15V9H21V15H15V22H9V15H3V9H9Z',
    'M4 3H20V22L16 19 12 22 8 19 4 22ZM9 7V14M15 7V14',
    'M4 21Q0 13 6 10Q9 6 12 9Q15 6 18 10Q24 13 20 21ZM12 8Q10 3 15 2',
    ring(12,14,7)+'M7 9L5 4H10L12 7 14 4H19L17 9',
    'M2 22V3Q21 3 21 22ZM2 7Q17 7 17 22'+dot(7,14)+dot(12,17)+dot(7,19),
    box(3,11,18,10)+'M2 21H22M6 11V6M12 11V4M18 11V6M3 16H21',
    box(3,5,18,15)+'M8 5V2H16V5M3 10H21',
    'M12 2Q22 12 12 22Q2 12 12 2ZM12 2V22',
    box(5,5,14,16)+'M9 5V2H15V5M5 15H19',
    'M2 6L12 2 22 6 12 10ZM5 7V18L12 22 19 18V7M12 10V22',
    'M2 3H8L11 8 9 11 14 16 17 14 22 18V22Q3 21 2 3Z',
    ring(12,13,8)+'M4 5L9 2 11 5M20 5L15 2 13 5M12 9V14H16',
    'M5 3V21M19 3V21M3 8H21M3 16H21M12 3V21',
    box(3,7,18,13)+'M12 7V3M8 12V14M16 12V14M1 13H3M21 13H23',
    // 设备与网络
    box(3,4,18,13)+box(1,17,22,4), box(5,1,14,22)+'M10 5H14',
    box(1,5,22,14)+dot(12,8), box(5,5,14,14)+'M8 5V1H16V5M8 19V23H16V19',
    box(1,5,18,14)+'M23 9V15',
    'M4 9H20Q20 17 12 17Q4 17 4 9ZM8 9V3M16 9V3M12 17V22',
    'M2 9Q12 0 22 9M5 13Q12 6 19 13M9 16Q12 13 15 16'+dot(12,20),
    box(4,4,16,16)+box(8,8,8,8)+'M8 1V4M16 1V4M8 20V23M16 20V23M1 8H4M1 16H4M20 8H23M20 16H23',
    'M3 6C3 1 21 1 21 6S3 11 3 6V18C3 23 21 23 21 18V6M3 12C3 17 21 17 21 12',
    // 开发与物流
    box(3,2,18,8)+box(3,14,18,8)+dot(8,6)+dot(8,18)+dot(12,6)+dot(12,18),
    'M3 4L11 12 3 20M13 20H21','M8 4L1 12 8 20M16 4L23 12 16 20',
    box(6,7,12,15)+ring(12,5,3)+'M3 3L6 7M21 3L18 7M2 12H6M18 12H22M2 21L6 17M18 17L22 21M12 12V16',
    ring(6,5,3)+ring(18,17,3)+'M6 8V22M6 8Q7 17 15 17',
    'M12 2L22 7V17L12 22 2 17V7ZM2 7L12 12 22 7M12 12V22M7 5L17 10',
    'M3 18H2V5H14V18H8M14 9H19L22 13V18H21'+ring(6,18,2.5)+ring(18,18,2.5),
    'M3 11V21H21V11M9 21V15H15V21M4 3H20L22 9Q20 14 17 9Q12 14 8 9Q4 14 2 9Z',
    box(2,5,20,14)+'M2 10H22',
    // 账单、标签、指标和收藏
    'M3 22V3H21V22L16 20 12 22 8 20ZM7 9H12M7 14H17',
    'M2 2H12L22 12 12 22 2 12Z'+dot(7,7),
    'M4 20L20 4'+ring(6,6,3)+ring(18,18,3),
    'M4 22V10M12 22V2M20 22V15',
    'M2 18L9 11 13 15 22 6M16 6H22V12','M2 12H6L10 3 16 21 20 12H22',
    ring(12,12,10)+ring(12,12,6)+dot(12,12),ring(12,9,7)+'M8 15L6 22 12 19 18 22 16 15',
    'M5 22V5Q5 3 7 3H17Q19 3 19 5V22L12 17Z'
  ].map(path => new Path2D(path));
  const mask = document.createElement('canvas');
  const ink = mask.getContext('2d');
  let width, height, scale, last;
  function stencil() {
    mask.width = canvas.width;
    mask.height = canvas.height;
    ink.lineWidth = 1.95;
    ink.lineCap = ink.lineJoin = 'round';
    if (!width || !height) return;
    const columns = Math.ceil(width / 240), rows = Math.ceil(height / 120);
    for (let j = -rows; j <= rows; j++) {
      const y = height * 19/30 + j * 120 + 60;
      if (y < -30 || y > height + 30) continue;
      for (let i = -columns; i <= columns; i++) {
        const x = width / 2 + i * 120;
        if (x < -30 || x > width + 30) continue;
        const size = 2.28 * scale;
        ink.setTransform(size, 0, 0, size, x * scale - 12 * size, y * scale - 12 * size);
        const n = (j + 7) * 9 + i + 4;
        ink.stroke(glyphs[(n % glyphs.length + glyphs.length) % glyphs.length]);
      }
    }
  }
  function draw(wave) {
    last = wave;
    ctx.globalCompositeOperation = 'copy';
    ctx.drawImage(mask, 0, 0);
    ctx.globalCompositeOperation = 'source-in';
    const dim = '#a3a3bd24';
    if (wave) {
      const x = (width / 2 + wave.x) * scale, y = height * scale * 19/30;
      const r = wave.radius, outer = r + 255;
      const band = ctx.createRadialGradient(x, y, 0, x, y, outer * scale);
      if (r > 255) band.addColorStop((r-255) / outer, dim);
      band.addColorStop(r / outer, wave.color + 'e6');
      band.addColorStop(1, dim);
      ctx.fillStyle = band;
    } else ctx.fillStyle = dim;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }
  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    const unit = Math.max(80, Math.min(w, h * 1.18, 1080));
    scale = unit / 1080 * Math.min(2, devicePixelRatio);
    width = w * 1080 / unit;
    height = h * 1080 / unit;
    canvas.width = Math.max(1, Math.round(width * scale));
    canvas.height = Math.max(1, Math.round(height * scale));
    stencil();
    draw(last);
  }
  // 柱面透镜只采样被胶囊覆盖的窄带，越靠外沿，采样跨度越大。
  function refract(lens) {
    const glass = lens.getContext('2d');
    const targetWidth = Math.max(1, Math.round(940 * scale));
    if (lens.width !== targetWidth || lens.height !== Math.round(208 * scale)) {
      lens.width = targetWidth;
      lens.height = Math.max(1, Math.round(208 * scale));
    }
    glass.clearRect(0, 0, lens.width, lens.height);
    const slice = t => (height * 19/30 + t * (70 + t * t * 17)) * scale;
    for (let i = 0; i < 20; i++) {
      const start = slice(i / 10 - 1), end = slice((i + 1) / 10 - 1);
      const top = Math.round(i * lens.height / 20);
      glass.drawImage(canvas, (width / 2 - 467) * scale, start, 934 * scale, end - start,
        0, top, lens.width, Math.round((i + 1) * lens.height / 20) - top);
    }
  }
  resize();
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  return { draw, refract, destroy() { observer.disconnect(); } };
}
/* @end */

/* @part halftone-glow */
function mountHalftoneGlow(canvas) {
  const ctx = canvas.getContext('2d');
  function draw(index, color, strength = 1) {
    ctx.clearRect(0, 0, 940, 208);
    if (strength <= 0) return;
    ctx.fillStyle = color;
    const pitch = 13.8 * (.52 + .48 * strength);
    for (let y = -9; y <= 9; y++) {
      for (let x = -9; x <= 9; x++) {
        const distance = Math.hypot(x, y);
        if (distance > 8.4 || distance < 2.65) continue;
        const intensity = Math.min(1, Math.max(0, (8.6 - distance) / 6));
        ctx.globalAlpha = strength * (.22 + .72 * intensity * intensity);
        ctx.beginPath();
        ctx.arc(126 + index * 172 + x * pitch, 104 + y * pitch,
          (1 + 3.6 * intensity) * strength, 0, 2 * Math.PI);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  }
  return { draw };
}
/* @end */

/* @part droplet-arc */
function mountDropletArc(canvas) {
  const ctx = canvas.getContext('2d');
  const blend = (a, b, t) => '#' + [1,3,5].map(i => {
    const channel = hex => parseInt(hex.slice(i,i+2),16);
    return Math.round(channel(a) * (1-t) + channel(b) * t).toString(16).padStart(2,'0');
  }).join('');
  function clear() { ctx.clearRect(0, 0, 1080, 680); }
  function bead(x, y, r) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  function emerge(origin, t) {
    clear();
    ctx.fillStyle = origin.color;
    bead(origin.x, origin.y + 16 * (1-t), 17 * t);
  }
  function draw(from, to, progress) {
    clear();
    const t = Math.max(0, Math.min(1, progress)), dx = to.x - from.x;
    const height = Math.min(192 + .29 * Math.abs(dx), Math.max(0, (from.y - 65) * .7));
    const x = from.x + dx * t, y = from.y + (to.y - from.y) * t - 4 * height * t * (1 - t);
    const vy = to.y - from.y - 4 * height * (1 - 2 * t);
    const stretch = Math.min(1, Math.abs(vy) / 850);
    const mix = Math.min(1, t * 1.35);
    const color = blend(from.color, to.color, mix * mix * (3 - 2 * mix));
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(Math.atan2(vy, dx) - Math.PI / 2);
    ctx.fillStyle = color;
    const radius = 19 - stretch * 3.5, tail = radius + 42 * stretch;
    const trail = Math.max(0, (stretch - .22) / .78);
    if (trail > 0) {
      for (let i = 1; i <= 5; i++) {
        bead(0, -(tail + 4 + (i * 11 + i * i * 1.4) * trail), Math.max(1.1, (5.2 - i * .85) * trail));
      }
    }
    ctx.beginPath();
    ctx.moveTo(0, -tail);
    ctx.bezierCurveTo(-radius * .22, -tail * .55, -radius, -radius * .6, -radius, 0);
    ctx.arc(0, 0, radius, Math.PI, 0, true);
    ctx.bezierCurveTo(radius, -radius * .6, radius * .22, -tail * .55, 0, -tail);
    ctx.fill();
    ctx.restore();
    return { x, y, color };
  }
  function splash(target, t) {
    clear();
    if (t >= 1) return;
    ctx.fillStyle = target.color;
    for (let i = 0; i < 7; i++) {
      const u = Math.min(1, t * (1 + (i % 3) * .17));
      bead(target.x + (i - 3) * u * 16, target.y - (71 + i % 4 * 9) * 4 * u * (1-u),
        (1-u) * (6 + i % 4 * 2));
    }
  }
  return { draw, emerge, splash, clear };
}
/* @end */

/* @part droplet-dock */
function mountDropletDock(scene, {index = 0, onChange} = {}) {
  const deck = scene.querySelector('.dr-deck');
  const buttons = [...deck.querySelectorAll('button')];
  const icons = buttons.map(button => button.querySelector('svg'));
  const grid = mountIconRippleBg(scene.querySelector('.dr-grid'));
  const lens = scene.querySelector('.dr-lens');
  const dots = mountHalftoneGlow(scene.querySelector('.dr-dots'));
  const arc = mountDropletArc(scene.querySelector('.dr-arc'));
  const colors = ['#9b87f5','#38bdf8','#fb7185','#fbbf24','#34d399'];
  const position = i => ({ x:196 + i * 172, y:576, color:colors[i] });
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const forced = matchMedia('(forced-colors: active)');
  const still = () => reduced.matches || forced.matches;
  const events = new AbortController();
  const listen = (node, event, handler) => node.addEventListener(event, handler, {signal:events.signal});
  const clamp = t => Math.max(0, Math.min(1, t));
  let active = 0, flight, drop, impact, frame, show = false, playback;
  function current(i) {
    active = i;
    buttons.forEach((button, n) => {
      if (i === n) button.setAttribute('aria-current', 'page');
      else button.removeAttribute('aria-current');
    });
  }
  function fill(i, amount) {
    const v = clamp(amount);
    icons[i].style.setProperty('--dr-wet', 136 * v + '%');
    icons[i].style.setProperty('--dr-outline', String(1 - clamp((v - .75) / .25)));
  }
  function resetIcons() {
    for (const icon of icons) {
      icon.style.transform = '';
      icon.style.removeProperty('--dr-turn');
      icon.style.removeProperty('--dr-nod');
      icon.style.removeProperty('--dr-lift');
    }
    deck.style.transform = '';
  }
  function field(wave) {
    grid.draw(wave);
    grid.refract(lens);
  }
  function rest() {
    resetIcons();
    buttons.forEach((button, i) => fill(i, i === active ? 1 : 0));
    dots.draw(active, colors[active], still() ? 0 : .84);
    arc.clear();
    field();
  }
  function stop() {
    cancelAnimationFrame(frame);
    playback = flight = drop = impact = null;
    scene.removeAttribute('data-playing');
    scene.removeAttribute('data-phase');
    rest();
  }
  function launch(next, now, demo = false) {
    const origin = active;
    const from = drop || position(origin), to = position(next);
    const speed = demo || show ? 1 : .62;
    const delay = drop ? 0 : 86 * speed;
    const duration = (448 + Math.abs(to.x - from.x) * .42) * speed;
    flight = {origin, from, to, start:now, delay, duration, speed};
    if (impact) {
      field();
      resetIcons();
      impact = null;
    }
    current(next);
    scene.dataset.phase = delay ? 'launch' : 'flight';
  }
  function hit(ms, target) {
    const t = ms / 1000;
    field({x:target.x - 540, radius:t * 1350, color:target.color});
    if (impact.settled) return;
    if (ms >= 520) {
      resetIcons();
      fill(active, 1);
      dots.draw(active, target.color, .84);
      arc.clear();
      impact.settled = true;
      return;
    }
    const impulse = (s, hz, decay) => Math.sin(s * hz) * Math.exp(-s * decay);
    const pressure = impulse(t, 28, 10);
    const arm = (active - 2) / 2;
    deck.style.transform = 'translateY(' + (6 * pressure) + '%) rotate(' + (2.4 * arm * pressure) + 'deg)';
    const icon = icons[active];
    const kick = impulse(t, 31, 9);
    const bounce = impulse(Math.max(0,t - .052), 29, 10);
    icon.style.transform = 'translateY(' + (kick * 12) + '%)';
    if (active === 0) icon.style.transform += ' scale(' + (1 - kick * .22) + ')';
    if (active === 1) icon.style.setProperty('--dr-turn', (155 * impulse(t, 21, 6)) + 'deg');
    if (active === 2) icon.style.transform += ' scale(' + (1 + .31 * kick + .13 * bounce) + ')';
    if (active === 3) icon.style.transform += ' rotate(' + (-31 * impulse(t, 29, 6)) + 'deg)';
    if (active === 4) {
      icon.style.setProperty('--dr-nod', -20 * kick + '%');
      icon.style.setProperty('--dr-lift', -16 * bounce + '%');
    }
    const wet = clamp(ms / 96);
    fill(active, 1 - (1-wet) ** 2);
    dots.draw(active, target.color, Math.min(1.08, clamp(ms / 106) * (.84 + .24 * Math.exp(-((ms-165) ** 2) / 22000))));
    arc.splash(target, ms / 315);
  }
  function paint(now) {
    if (flight) {
      const {origin, from, to, start, delay, duration, speed} = flight;
      const elapsed = now - start;
      if (elapsed < delay && delay) {
        const f = 1 - clamp(elapsed / delay);
        fill(origin, f);
        dots.draw(origin, from.color, .84 * f);
        arc.emerge(from, 1 - f);
        icons[origin].style.transform = 'scale(' + (1 - .14 * Math.sin(Math.PI*f)) + ')';
        return;
      }
      if (scene.dataset.phase !== 'flight') {
        scene.dataset.phase = 'flight';
        resetIcons();
        fill(origin, 0);
        dots.draw(origin, from.color, 0);
      }
      const u = clamp((elapsed - delay) / duration);
      drop = arc.draw(from, to, u);
      if (u < 1) return;
      impact = {target:to, time:start + delay + duration, speed};
      drop = flight = null;
      scene.dataset.phase = 'impact';
    }
    if (impact) {
      const elapsed = (now - impact.time) / impact.speed;
      if (elapsed < 1000) hit(elapsed, impact.target);
      else {
        impact = null;
        scene.removeAttribute('data-phase');
        rest();
      }
    }
  }
  function tick(now) {
    if (playback) {
      const elapsed = now - playback.start;
      if (elapsed >= 6517) return stop();
      while (playback.next < 5 && elapsed >= 1070 + 1250 * (playback.next - 1)) {
        const i = playback.next++;
        const start = playback.start + 1070 + 1250 * (i - 1);
        paint(start);
        launch(i, start, true);
      }
    }
    paint(now);
    if (flight || impact || playback) frame = requestAnimationFrame(tick);
  }
  function takeOver() {
    if (!playback) return;
    playback = null;
    scene.removeAttribute('data-playing');
  }
  function select(i) {
    if (!Number.isInteger(i) || !buttons[i]) return;
    takeOver();
    if (active === i) return;
    cancelAnimationFrame(frame);
    if (still() || (flight && !drop && flight.origin === i)) {
      current(i);
      stop();
    } else {
      // 没有离开图标时沿用挤压的起点。已经飞出时保留上一帧的坐标和颜色。
      if (flight && !drop) active = flight.origin;
      launch(i, performance.now());
      frame = requestAnimationFrame(tick);
    }
    onChange?.(i);
  }
  function replay() {
    if (onChange) return;
    current(4);
    stop();
    if (still()) { current(0); rest(); return; }
    scene.setAttribute('data-playing', '');
    const start = performance.now();
    playback = {start, next:1};
    launch(0, start - 435, true);
    tick(start);
  }
  buttons.forEach((button, i) => {
    button.style.setProperty('--dr-color', colors[i]);
    listen(button, 'pointerdown', takeOver);
    listen(button, 'click', () => select(i));
    listen(button, 'keydown', e => {
      if (e.isComposing || e.altKey || e.ctrlKey || e.metaKey) return;
      if (e.key === ' ' || e.key === 'Enter') takeOver();
      const next = {ArrowRight:(i+1)%5, ArrowLeft:(i+4)%5, Home:0, End:4}[e.key];
      if (next === undefined) return;
      e.preventDefault();
      buttons[next].focus();
      select(next);
    });
  });
  listen(scene.ownerDocument, 'keydown', e => {
    if (e.key === 'Escape' && !e.isComposing && (flight || playback || impact)) {
      e.preventDefault();
      stop();
    }
  });
  listen(reduced, 'change', stop);
  listen(forced, 'change', stop);
  const resize = new ResizeObserver(() => grid.refract(lens));
  resize.observe(scene);
  current(Number.isInteger(index) && buttons[index] ? index : 0);
  rest();
  return {
    select, replay, setTempo(enabled) { show = enabled; },
    destroy() { stop(); events.abort(); resize.disconnect(); grid.destroy(); }
  };
}
/* @end */

function mountDemo(root, params) {
  const instance = mountDropletDock(root.querySelector('.dr-scene'));
  const tools = root.querySelector('.dr-tools');
  const tempo = tools.querySelector('[data-show]');
  const again = tools.querySelector('[data-replay]');
  function setTempo(show) {
    tempo.setAttribute('aria-pressed', String(show));
    instance.setTempo(show);
  }
  function toggle() { setTempo(tempo.getAttribute('aria-pressed') !== 'true'); }
  tools.hidden = params.has('embed');
  setTempo(params.has('show'));
  again.addEventListener('click', instance.replay);
  tempo.addEventListener('click', toggle);
  if (params.has('replay')) instance.replay();
  return {
    replay: instance.replay, setTempo,
    destroy() {
      again.removeEventListener('click', instance.replay);
      tempo.removeEventListener('click', toggle);
      instance.destroy();
    }
  };
}

{
  const demo = mountDemo(document, new URLSearchParams(location.search));
  if (parent !== window) {
    addEventListener('message', e => {
      if (e.source !== parent || !e.data || typeof e.data !== 'object') return;
      if (e.data.motion === 'replay') demo.replay?.();
      else if (e.data.motion === 'tempo') demo.setTempo?.(!!e.data.show);
      else if (e.data.motion === 'dismiss') demo.dismiss?.();
    });
    addEventListener('pointerdown', () => parent.postMessage({ motion: 'focus' }, '*'), true);
    addEventListener('keydown', e => {
      if (e.key === 'Escape' && !e.defaultPrevented && !e.isComposing) parent.postMessage({ motion: 'escape' }, '*');
    });
    parent.postMessage({ motion: 'ready' }, '*');
  }
}
