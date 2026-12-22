/* @part matrix-check */
function drawMatrixCheck(ctx, seconds) {
  // 原点是 64×20 点阵中心。两段共 19 步，亮白笔尖后面留下青色。
  ctx.save();
  const head = (seconds - .42) * 32;
  const radius = (seconds - 1.13) * 48;
  if (radius > 0 && radius < 39) {
    for (let x = -31.5; x < 32; x++) {
      for (let y = -9.5; y < 10; y++) {
        const d = Math.hypot(x, y * 1.7);
        const fade = Math.max(0, 1 - Math.abs(d - radius) / 3);
        if (!fade) continue;
        ctx.globalAlpha = fade * .56 * (1 - radius / 42);
        ctx.fillStyle = '#38f4d9';
        ctx.fillRect(x - .3,y - .3,.6,.6);
      }
    }
  }
  ctx.globalAlpha = 1;
  for (let j = 0; j <= 19 && j <= head; j++) {
    const x = -8.5 + j, y = 6.5 - Math.abs(j - 6);
    ctx.fillStyle = head - j < 5 ? '#f9ffff' : '#53efd9';
    ctx.fillRect(x - .34, y - .34, .68, .68);
    if (j >= 6 && j < 19) ctx.fillRect(x - .34, y - 1.34, .68, .68);
  }
  ctx.restore();
}
/* @end */

/* @part dot-progress */
function mountDotProgress(grid) {
  const canvas = grid.querySelector('canvas');
  const ctx = canvas.getContext('2d');
  const clamp = n => Math.min(1, Math.max(0, n));
  // 固定种子使同一粒子在相邻帧里沿同一条轨迹运动。
  let seed = 721;
  const rand = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const sparks = Array.from({length: 390}, () => ({
    x: rand(), y: rand(), speed: rand(), angle: rand() * Math.PI * 2, size: .19 + rand() * .43
  }));
  let value = 0, time = 0, success = -1, still = true, rows = 8;
  function glow(x,y,r,color) {
    const gradient = ctx.createRadialGradient(x,y,0,x,y,r);
    gradient.addColorStop(0, color);
    gradient.addColorStop(.4, color.slice(0,7)+'48');
    gradient.addColorStop(1, color.slice(0,7)+'00');
    ctx.fillStyle = gradient;
    ctx.fillRect(x-r,y-r,r*2,r*2);
  }
  function paint() {
    const edge = 64 * value;
    const done = success >= 0;
    const energy = still ? 0 : clamp((value - .22) * 4);
    ctx.setTransform(canvas.width / 92,0,0,canvas.height / 52,canvas.width / 2,canvas.height / 2);
    ctx.clearRect(-46,-26,92,52);
    if (done && success >= .9) {
      ctx.globalAlpha = .53 + .35 * Math.sin(clamp((success - 1.15) / 1.2) * Math.PI);
      glow(0, 0, 18, '#3dfbe795');
    } else if (!still) {
      ctx.globalAlpha = done ? clamp(1 - success) : 1;
      glow(edge - 32, 0, 7 + energy * 7, '#588affa8');
    }
    ctx.globalAlpha = 1;
    const fill = ctx.createLinearGradient(-32,0,edge - 32,0);
    fill.addColorStop(0,'#2780fa');
    fill.addColorStop(.8,'#4bafff');
    fill.addColorStop(1,'#d8f8ff');
    for (let y = -rows / 2; y < rows / 2; y++) {
      for (let col = 0; col < 64; col++) {
        const dist = edge - col;
        const lit = done ? success < .27 : dist > 0;
        ctx.fillStyle = !lit ? '#202127' : done || dist < energy * 5 ? '#f6fcff' : fill;
        ctx.globalAlpha = lit && done ? clamp(1.35 - success * 5) : 1;
        ctx.fillRect(col - 31.8, y + .2, .6, .6);
      }
    }
    if (!still && (!done || success < 1.4)) {
      for (const p of sparks) {
        const age = (p.x + time * (1 + p.speed)) % 1;
        let x = edge - 32 - age * age * (3 + energy * 20);
        let y = (p.y - .5) * (8 + age * age * 22);
        if (done) {
          const spread = Math.sqrt(success) * (5 + 17 * p.speed);
          x = (p.x - .5) * 64 + spread * Math.cos(p.angle);
          y = (p.y - .5) * 8 + spread * Math.sin(p.angle);
        }
        ctx.globalAlpha = done ? clamp(1 - success / 1.4) * p.speed : (.045 + .94 * energy) * (1 - age);
        ctx.fillStyle = '#ecf7ff';
        ctx.fillRect(x, y, p.size, p.size);
      }
    }
    ctx.globalAlpha = 1;
    if (done) drawMatrixCheck(ctx,success);
  }
  function resize() {
    const w = Math.max(92, Math.round(canvas.getBoundingClientRect().width * Math.min(devicePixelRatio, 2)));
    if (canvas.width !== w) {
      canvas.width = w;
      canvas.height = Math.round(w * 52 / 92);
    }
    paint();
  }
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  resize();
  return {
    draw(fraction, elapsed = 0, completed = -1, quiet = false, collapse = 0) {
      success = completed;
      value = success >= 0 ? 1 : clamp(fraction);
      time = elapsed;
      still = quiet;
      const percent = String(Math.floor(value * 100));
      if (grid.getAttribute('aria-valuenow') !== percent) grid.setAttribute('aria-valuenow', percent);
      const height = 8 + 2 * Math.round(6 * (collapse || (1 - (1 - clamp((success - .2) / .36)) ** 3)));
      if (height !== rows) {
        rows = height;
        grid.style.aspectRatio = '64 / '+rows;
      }
      paint();
    },
    destroy() { observer.disconnect(); }
  };
}
/* @end */

/* @part upload-card */
function mountMatrixUpload(node, {run, sizeMB = 2400} = {}) {
  if (!Number.isFinite(sizeMB) || sizeMB <= 0) throw new RangeError('sizeMB');
  const progress = mountDotProgress(node.querySelector('.mu-grid'));
  const [amount, rate] = node.querySelectorAll('.mu-stats span');
  const status = node.querySelector('.mu-result');
  const button = node.querySelector('button');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const events = new AbortController();
  const size = (sizeMB / 1000).toFixed(2);
  node.querySelector('.mu-head span').textContent = size + ' GB · 4K master';
  let frame, request, start, fraction, speed, elapsed, slow, dead = false;
  const sample = [[0,0],[.4,.012],[1.2,.073],[2.2,.183],[3.2,.248],[3.7,.303],
    [4.2,.396],[5.2,.684],[6.2,1]];

  function state(key, text, action = text) {
    node.dataset.state = key;
    if (key !== 'loading') node.style.removeProperty('--mu-energy');
    button.textContent = text;
    button.title = action;
    button.setAttribute('aria-label', action);
    status.textContent = key === 'loading' ? 'Uploading' : key === 'error' ? 'Upload failed' : text;
  }
  function stop() {
    cancelAnimationFrame(frame);
    node.removeAttribute('data-playing');
    const active = request;
    request = null;
    active?.abort();
  }
  function reset(message = 'Ready') {
    stop();
    fraction = speed = elapsed = 0;
    state('idle','Upload');
    amount.textContent = '0.00 / ' + size + ' GB';
    rate.textContent = status.textContent = message;
    progress.draw(0,0,-1,true);
  }
  function cancel() {
    if (!dead) reset('Canceled');
  }
  function paint() {
    progress.draw(fraction,elapsed,-1,reduced.matches);
    node.style.setProperty('--mu-edge', (fraction * 92.76).toFixed(2)+'%');
    node.style.setProperty('--mu-energy', reduced.matches ? '0' : String(.23 + fraction * .77));
    const percent = Math.floor(fraction * 100) + '%';
    if (button.textContent !== percent) button.textContent = percent;
    const loaded = (fraction * sizeMB / 1000).toFixed(2) + ' / ' + size + ' GB';
    if (amount.textContent !== loaded) amount.textContent = loaded;
    const left = speed ? Math.ceil((1-fraction) * sizeMB / speed) : 0;
    const detail = fraction === 1 ? 'Finalizing' : Math.round(speed) + ' MB/s' +
      (left ? ' · ' + left + 's left' : '');
    if (rate.textContent !== detail) rate.textContent = detail;
  }
  function succeed() {
    request = null;
    state('done','Uploaded','Upload again');
    amount.textContent = size + ' GB in ' + elapsed.toFixed(1) + ' s';
    rate.textContent = 'avg ' + Math.round(sizeMB / Math.max(.01,elapsed)) + ' MB/s';
    const finished = performance.now();
    function burst(now) {
      const t = reduced.matches ? 3 : (now - finished) / (slow ? 1000 : 460);
      node.style.setProperty('--mu-energy', String(Math.max(0,1 - t / 2)));
      if (t > 2.16 && node.hasAttribute('data-playing')) {
        // 仅回放淡出并折回待机。手动上传保留成功结果。
        const collapse = Math.max(0, 1 - (t - 2.25) / .55);
        progress.draw(0,0,-1,true,collapse);
        if (t >= 2.96) { reset(); return; }
      } else {
        progress.draw(1,elapsed,t,reduced.matches);
        if (t >= 2.2) return;
      }
      frame = requestAnimationFrame(burst);
    }
    burst(finished);
  }
  function simulate(now) {
    const t = (now - start) / (slow ? 1000 : 380);
    if (t < 0) { frame = requestAnimationFrame(simulate); return; }
    if (node.dataset.state !== 'loading') state('loading','0%','Cancel upload');
    elapsed = Math.min(t,6.2) * (slow ? 1 : .38);
    if (t >= 6.2) { succeed(); return; }
    const next = sample.findIndex(point => point[0] > t);
    const [a,from] = sample[next-1], [b,to] = sample[next];
    const slope = (to-from)/(b-a);
    fraction = from + slope * (t-a);
    speed = sizeMB * slope / (slow ? 1 : .38);
    paint();
    frame = requestAnimationFrame(simulate);
  }
  function animate(now) {
    elapsed = Math.max(0,(now-start)/1000);
    paint();
    if (!reduced.matches) frame = requestAnimationFrame(animate);
  }
  async function upload() {
    const job = new AbortController();
    request = job;
    state('loading','0%','Cancel upload');
    animate(start);
    try {
      await run(job.signal, (loadedMB, mbps) => {
        if (request !== job || !Number.isFinite(loadedMB)) return;
        fraction = Math.max(fraction, Math.min(1,loadedMB / sizeMB));
        speed = Number.isFinite(mbps) ? Math.max(0,mbps) : 0;
        if (reduced.matches) paint();
      });
    } catch {
      if (request !== job) return;
      cancelAnimationFrame(frame);
      request = null;
      state('error','Retry');
      rate.textContent = 'Failed';
      progress.draw(fraction,0,-1,true);
      return;
    }
    if (request !== job) return;
    cancelAnimationFrame(frame);
    elapsed = (performance.now()-start)/1000;
    succeed();
  }
  function begin(replaying = false) {
    if (dead || (replaying && request)) return;
    reset();
    slow = replaying || node.dataset.tempo === 'show';
    start = performance.now() + (replaying ? 800 : 0);
    if (!replaying && run) { upload(); return; }
    if (reduced.matches) { elapsed = 6.2; succeed(); return; }
    if (replaying) node.setAttribute('data-playing','');
    simulate(performance.now());
  }
  button.addEventListener('click', () => {
    if (node.dataset.state === 'loading' && !node.hasAttribute('data-playing')) cancel();
    else begin();
  }, {signal:events.signal});
  node.addEventListener('keydown', e => {
    if (e.key === 'Escape' && (node.dataset.state === 'loading' || node.hasAttribute('data-playing'))) {
      e.preventDefault();
      cancel();
    }
  }, {signal:events.signal});
  reduced.addEventListener('change', () => {
    if (request && !reduced.matches) frame = requestAnimationFrame(animate);
    if (!reduced.matches) return;
    cancelAnimationFrame(frame);
    if (request) paint();
    else if (node.dataset.state === 'done' || node.dataset.state === 'loading' || node.hasAttribute('data-playing')) {
      node.removeAttribute('data-playing');
      elapsed = elapsed || 6.2;
      succeed();
    }
  }, {signal:events.signal});
  reset();
  return {
    replay() { begin(true); }, cancel,
    destroy() { dead = true; stop(); events.abort(); progress.destroy(); }
  };
}
/* @end */

function mountDemo(root, params) {
  const tools = root.querySelector('.mu-tools');
  const speed = tools.querySelector('[data-speed]');
  const play = tools.querySelector('[data-replay]');
  tools.hidden = params.has('embed');
  const node = root.querySelector('.mu-card');
  const demo = mountMatrixUpload(node);
  function setTempo(show) {
    node.dataset.tempo = show ? 'show' : 'fast';
    speed.textContent = show ? '演示节奏' : '实用节奏';
    speed.setAttribute('aria-pressed', String(show));
  }
  setTempo(params.has('show'));
  speed.onclick = () => setTempo(node.dataset.tempo !== 'show');
  play.onclick = demo.replay;
  if (params.has('replay')) demo.replay();
  return {
    replay: demo.replay, setTempo,
    destroy() { speed.onclick = play.onclick = null; demo.destroy(); }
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
