/* @part particle-glyph */
function mountParticleGlyph(canvas) {
  const ctx = canvas.getContext('2d');
  const moon = [], shade = [], sun = [];
  for (let y = -6; y <= 6; y++) {
    for (let x = -6; x <= 6; x++) {
      if (Math.hypot(x + 1, y - .5) < 5.25) {
        if (Math.hypot(x - 1.4, y + 2) > 4.6) moon.push([x, y]);
        else if ((x + y) % 2 === 0) shade.push([x, y]);
      }
      const a = Math.abs(x), b = Math.abs(y);
      if (Math.hypot(x, y) < 2.65 || (a === b && a >= 3 && a <= 4) ||
          (a + b >= 4 && a + b <= 5 && a * b === 0)) sun.push([x, y]);
    }
  }
  // 先按极角配对，点数较少的一侧允许重合。重合的副本只在途中出现。
  const angle = ([x, y]) => Math.atan2(y, x);
  for (const points of [sun, moon]) points.sort((a, b) => angle(a) - angle(b));
  const count = Math.max(sun.length, moon.length);
  const slot = (points, i) => Math.floor(i * points.length / count);
  const pairs = Array.from({length: count}, (_, i) => ({
    start: moon[slot(moon, i)], end: sun[slot(sun, i)],
    duplicateStart: slot(moon, i) === slot(moon, i - 1),
    duplicateEnd: slot(sun, i) === slot(sun, i - 1),
    phase: 2.4 * i, radius: 1.55 + (i * 37 % 11) * .34
  }));
  let progress = 0, sparkle = 0;
  function draw(p, glint = 0) {
    progress = Math.max(0, Math.min(1, p));
    sparkle = glint;
    const size = canvas.width, pitch = size / 17, mid = (size - pitch) / 2;
    ctx.clearRect(0, 0, size, size);
    const t = progress, spread = Math.sin(t * Math.PI);
    const fade = Math.max(0, 1 - 4 * t);
    function pixel(x, y, side, opacity, round = 0) {
      ctx.globalAlpha = opacity;
      const cx = mid + pitch * x + pitch / 2, cy = mid + pitch * y + pitch / 2;
      if (round > .12) {
        const r = side * .52;
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.fill();
      } else {
        const inset = Math.round((pitch - side) / 2);
        ctx.fillRect(mid + pitch * x + inset, mid + pitch * y + inset, side, side);
      }
    }
    if (fade) {
      ctx.fillStyle = '#fff';
      for (const [x, y] of shade) pixel(x, y, pitch * .92, fade * .068);
      const star = .72 + glint * .28;
      pixel(3.8, -3.8, pitch * .68, fade * star, 1);
      for (const [dx, dy] of [[0, .85], [.85, 0], [-.85, 0], [0, -.85]]) {
        pixel(3.8 + dx, -3.8 + dy, pitch * .38, fade * star * .45, 1);
      }
      pixel(1.6, -2.5, pitch * .42, fade * (.42 - glint * .18), 1);
    }
    for (const {start, end, phase, radius, duplicateStart, duplicateEnd} of pairs) {
      const k = Math.min(1, Math.max(0, (t - .44 + .045 * Math.sin(phase)) / .14));
      const color = [34, 36, 41].map(v => Math.round(255 + (v - 255) * k));
      ctx.fillStyle = 'rgb(' + color.join(',') + ')';
      const arc = phase + 3.2 * t;
      const x = Math.max(-7.4, Math.min(7.4, start[0] * (1 - t) + end[0] * t + Math.cos(arc) * spread * radius));
      const y = Math.max(-7.4, Math.min(7.4, start[1] * (1 - t) + end[1] * t + Math.sin(arc) * spread * radius));
      const side = Math.max(1, Math.round(pitch * (.9 - .08 * t) * (1 - spread * (.26 + .16 * Math.sin(phase)))));
      const alpha = (duplicateStart ? Math.min(1, 5 * t) : duplicateEnd ? Math.min(1, 5 * (1 - t)) : 1);
      const opacity = alpha * (1 - .28 * spread * Math.abs(Math.cos(phase)));
      if (spread > .14 && k < .45) pixel(x, y, side * 1.9, opacity * .22 * (1 - k * 2), 1);
      pixel(x, y, side, opacity, spread);
    }
    ctx.globalAlpha = 1;
  }
  function resize() {
    // 每格占整数个设备像素，端点的四边不落在半像素上。
    const step = Math.max(1, Math.round(canvas.clientWidth * devicePixelRatio / 17)) * 4;
    canvas.width = canvas.height = step * 17;
    draw(progress, sparkle);
  }
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  resize();
  return { draw, destroy() { observer.disconnect(); } };
}
/* @end */

/* @part squircle-track */
function mountSquircleTrack(button) {
  const thumb = button.querySelector('.pp-thumb');
  function draw(value, pressure = 0) {
    const t = Math.max(0, Math.min(1, value));
    const angle = 180 + 164 * t;
    const style = thumb.style;
    style.setProperty('--pp-offset', t * 49 / 46 * 100 + '%');
    style.setProperty('--pp-stretch', 1 + pressure);
    style.setProperty('--pp-press', 1 - pressure);
    style.setProperty('--pp-angle', angle + 'deg');
    style.setProperty('--pp-x', -Math.sin(angle * Math.PI / 180) + 'cqw');
    style.setProperty('--pp-y', Math.cos(angle * Math.PI / 180) + 'cqw');
    style.setProperty('--pp-cold', Math.max(0, .95 - t * 2.1));
    style.setProperty('--pp-warm', Math.max(0, (t - .48) * .72));
    const edge = t < .5 ? 'var(--pp-ice, #6ee7ff)' : 'var(--pp-gold, #ffca66)';
    style.setProperty('--pp-rim', 'color-mix(in srgb, white, ' + edge + ' ' + Math.abs(2 * t - 1) * 100 + '%)');
    button.style.setProperty('--pp-light', t * 100 + '%');
  }
  draw(Number(button.getAttribute('aria-checked') === 'true'));
  return { draw };
}
/* @end */

/* @part pixel-theme-switch */
function mountPixelThemeSwitch(button) {
  const scene = button.closest('.pp-scene');
  const track = mountSquircleTrack(button);
  const glyph = mountParticleGlyph(button.querySelector('.pp-glyph'));
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const events = new AbortController();
  const listen = (target, name, fn) => target.addEventListener(name, fn, {signal: events.signal});
  let value = Number(button.getAttribute('aria-checked') === 'true');
  let progress = value, frame = 0, drag = null, replaying = false, show = false;
  function draw(p, glint = 0, pressure = 0) {
    progress = Math.min(1, Math.max(0, p));
    scene.style.setProperty('--pp-light', progress * 100 + '%');
    track.draw(progress, pressure);
    glyph.draw(progress, glint);
  }
  function stop() {
    cancelAnimationFrame(frame);
    replaying = false;
    button.removeAttribute('data-playing');
  }
  function commit(next, notify) {
    if (value === next) return;
    value = next;
    button.setAttribute('aria-checked', String(Boolean(value)));
    if (notify) button.dispatchEvent(new Event('change', {bubbles:true}));
  }
  function release() {
    if (!drag) return;
    const {id} = drag;
    drag = null;
    if (button.hasPointerCapture(id)) button.releasePointerCapture(id);
  }
  function ease(t) {
    const q = 1 - t;
    return 1 - q * q * (1 + 2 * t) * Math.cos(t * 1.68);
  }
  function select(next, notify = false) {
    stop();
    release();
    const start = progress, time = performance.now();
    const duration = (show ? 660 : 480) * Math.sqrt(Math.abs(next - start));
    function tick(now) {
      const t = Math.min(1, Math.max(0, (now - time) / duration));
      const pressure = .036 * Math.sin(t * 3 * Math.PI) * (1 - t) * Math.abs(next-start);
      draw(start + (next - start) * ease(t), Math.sin(Math.PI * t), pressure);
      if (t < 1) frame = requestAnimationFrame(tick);
    }
    if (reduced.matches || !duration) draw(next);
    else frame = requestAnimationFrame(tick);
    commit(next, notify);
  }
  function begin(e) {
    if (drag || !e.isPrimary || e.button !== 0) return;
    stop();
    button.setPointerCapture(e.pointerId);
    drag = { id:e.pointerId, x:e.clientX, start:progress, moved:false,
      travel:Math.max(1, button.clientWidth * .49) };
  }
  function move(e) {
    if (drag?.id !== e.pointerId) return;
    const distance = e.clientX - drag.x;
    if (Math.abs(distance) >= 4) drag.moved = true;
    if (!drag.moved) return;
    drag.position = Math.min(1, Math.max(0, drag.start + distance / drag.travel));
    draw(reduced.matches ? Math.round(drag.position) : drag.position);
  }
  function end(e) {
    if (drag?.id !== e.pointerId) return;
    move(e);
    const next = drag.moved ? (drag.position === .5 ? Number(e.clientX > drag.x) : Math.round(drag.position)) : 1 - value;
    select(next, true);
  }
  function cancel(e) {
    if (drag?.id === e.pointerId) select(value);
  }
  listen(button, 'pointerdown', begin);
  listen(button, 'pointermove', move);
  listen(button, 'pointerup', end);
  listen(button, 'pointercancel', cancel);
  listen(button, 'lostpointercapture', cancel);
  // 有指针的点击已在 pointerup 结算。键盘和辅助技术走按钮的原生激活。
  listen(button, 'click', e => { if (e.detail === 0) select(1 - value, true); });
  listen(button, 'keydown', e => {
    if (e.isComposing) return;
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault();
      select(Number(e.key === 'ArrowRight'), true);
    } else if (e.key === ' ' || e.key === 'Enter') {
      if (replaying) select(value);
      if (e.repeat) e.preventDefault();
    }
  });
  listen(button.ownerDocument, 'keydown', e => {
    if (e.key === 'Escape' && !e.isComposing && (replaying || drag)) {
      e.preventDefault();
      stop();
      release();
      draw(value);
    }
  });
  listen(reduced, 'change', () => { stop(); release(); draw(value); });

  function replay() {
    stop();
    release();
    commit(0, false);
    draw(0);
    if (reduced.matches) return;
    const start = performance.now();
    replaying = true;
    button.setAttribute('data-playing', '');
    function tick(now) {
      const ms = now - start;
      const segment = (from, duration) => Math.max(0, Math.min(1, (ms - from) / duration));
      const glide = t => t * t * (3 - 2 * t);
      const p = glide(segment(1040, 430)) - glide(segment(2540, 420))
        + glide(segment(3520, 1080)) - glide(segment(5700, 1100));
      draw(p, Math.sin(ms / 180) ** 2);
      commit(Math.round(p), false);
      if (ms < 8433) frame = requestAnimationFrame(tick);
      else { stop(); draw(0); }
    }
    frame = requestAnimationFrame(tick);
  }
  draw(value);
  return {
    replay, setTempo(enabled) { show = enabled; },
    set(checked) { select(Number(Boolean(checked))); },
    destroy() { stop(); release(); events.abort(); glyph.destroy(); }
  };
}
/* @end */

function mountDemo(root, params) {
  const instance = mountPixelThemeSwitch(root.querySelector('.pp-track'));
  const tools = root.querySelector('.pp-tools');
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
