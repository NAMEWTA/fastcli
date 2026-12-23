/* @part rolling-digits */
// 旧字放在格外，不改变读数。反向时从上一段已经走过的距离接手，不排队。
function rollDigits(root, text, direction = 1, ms = 155) {
  text = String(text);
  if (root.children.length !== text.length) {
    root.replaceChildren(...Array.from(text, value => {
      const cell = document.createElement('span');
      cell.textContent = value;
      return cell;
    }));
    return;
  }
  const animate = direction && ms > 0 && !matchMedia('(prefers-reduced-motion: reduce)').matches;
  [...root.children].forEach((cell, i) => {
    const old = cell.textContent;
    if (old === text[i] && animate) return;
    const previous = cell.getAnimations()[0];
    const progress = previous?.effect.getComputedTiming().progress ?? 1;
    previous?.cancel();
    delete cell.dataset.old;
    if (old === text[i]) return;
    cell.textContent = text[i];
    if (!animate || !/\d/.test(text[i])) return;
    const distance = Math.sign(direction) * 100;
    cell.dataset.old = old;
    cell.style.setProperty('--offset', -distance + '%');
    const motion = cell.animate([
      { transform: `translateY(${distance * Math.max(.25, progress)}%)` },
      { transform: 'translateY(0)' }
    ], { duration: ms, easing: 'cubic-bezier(.22,.65,.22,1)' });
    motion.onfinish = () => { delete cell.dataset.old; };
  });
}
/* @end */

/* @part snap-switch */
function mountSnap(label) {
  const input = label.querySelector('input');
  const step = () => input.checked ? 5 : 1;
  const update = () => { label.querySelector('span').textContent = step() + ' 分钟'; };
  update();
  input.addEventListener('change', update);
  return { step, destroy() { input.removeEventListener('change', update); } };
}
/* @end */

/* @part linked-values */
/* @part arc-slider */
function wakeTime(minutes) {
  return [Math.floor(minutes / 60), minutes % 60].map(n => String(n).padStart(2, '0')).join(':');
}
/* @end */

function linkWakeValues(root, minutes) {
  for (const button of root.querySelectorAll('button[data-by]')) {
    const by = button.dataset.by;
    const target = by === 'hour' ? minutes - minutes % 60 : minutes + Number(by);
    button.disabled = target < 0 || target >= 1440;
    button.dataset.target = target;
    const preview = button.querySelector('strong');
    if (!preview) continue;
    preview.textContent = button.disabled ? '—' : wakeTime(target);
    const action = by === 'hour' ? '整点' : `${target < minutes ? '提前' : '推后'} ${Math.abs(by)} 分`;
    button.setAttribute('aria-label', action + ' ' + (button.disabled ? '超出当天' : preview.textContent));
  }
}
/* @end */

/* @part arc-slider */
const wakePhases = [
  [0, 'night', '夜间'], [360, 'morning', '上午'], [720, 'day', '下午'],
  [1020, 'evening', '傍晚'], [1140, 'night', '夜间']
];
const wakeX = t => 30 + 540 * t;
const wakeY = t => 146 - 90 * Math.sin(Math.PI * t);

// 弧线、光束和尺各画一次。每小时等宽，24 只是右边界，不产生次日时间。
function drawWakeRuler(svg) {
  const id = 'wake-' + Math.random().toString(36).slice(2);
  let curve = '', rays = '', hours = '', quarters = '';
  for (let i = 0; i <= 216; i++) {
    const t = i / 216;
    const point = `${wakeX(t).toFixed(2)} ${wakeY(t).toFixed(2)}`;
    curve += (i ? 'L' : 'M') + point;
    const length = (i % 9 ? 13 : 24) * (.3 + .7 * Math.sin(Math.PI * t));
    rays += `M${point}v${length.toFixed(2)}`;
  }
  for (let i = 0; i <= 96; i++) {
    const tick = `M${wakeX(i / 96)} 168v-${i % 24 === 0 ? 21 : i % 4 === 0 ? 12 : 6}`;
    if (i % 4) quarters += tick;
    else hours += tick;
  }
  svg.innerHTML = `<defs><linearGradient id="${id}">
    <stop stop-color="#9882ff" stop-opacity=".38"/><stop offset=".16" stop-color="#de9aff"/>
    <stop offset=".32" stop-color="#ffa9ab"/><stop offset=".5" stop-color="#fff5c5"/>
    <stop offset=".65" stop-color="#ffc297"/><stop offset=".82" stop-color="#c6a4ff"/>
    <stop offset="1" stop-color="#879cff" stop-opacity=".32"/>
    </linearGradient></defs>
    <path d="${rays}" stroke="url(#${id})" opacity=".28"/>
    <path d="${curve}" stroke="url(#${id})" stroke-width="8" opacity=".55" style="filter:blur(6px)"/>
    <path d="${curve}" stroke="url(#${id})" stroke-width="2.3"/>
    <path d="${quarters}" stroke="currentColor" stroke-width="1.5" opacity=".32"/>
    <path d="${hours}" stroke="currentColor" stroke-width="1.9" opacity=".72"/>`;
}

function mountArc(arc, onValue, step = () => 5) {
  const input = arc.querySelector('input');
  const forced = matchMedia('(forced-colors: active)');
  const events = new AbortController();
  const listen = (node, type, fn) => node.addEventListener(type, fn, { signal: events.signal });
  const last = Number(input.max);
  const fractionOfDay = minutes => minutes === last ? 1 : minutes / 1440;
  let pointer = null, beforeDrag, current;
  drawWakeRuler(arc.querySelector('.wake-orbit'));

  function place(t) {
    arc.style.setProperty('--x', wakeX(t) / 6 + '%');
    arc.style.setProperty('--y', wakeY(t) / 2 + '%');
    arc.style.setProperty('--slope', Math.atan(-Math.PI / 6 * Math.cos(Math.PI * t)) + 'rad');
  }
  function draw(minutes, animate = true, fraction) {
    const next = Math.min(last, Math.max(0, Math.round(minutes)));
    place(fraction ?? fractionOfDay(next));
    if (next === current && fraction !== undefined) return;
    const previous = current;
    current = next;
    input.value = next;
    const [, phase, label] = wakePhases.findLast(([start]) => next >= start);
    if (arc.dataset.phase !== phase) arc.dataset.phase = phase;
    input.setAttribute('aria-valuetext', label + ' ' + wakeTime(next));
    onValue(next, animate ? next - previous : 0, phase, label);
  }
  function notify(type) {
    input.dispatchEvent(new Event(type, { bubbles: true }));
  }
  function commit(minutes) {
    const previous = current;
    draw(minutes);
    if (current !== previous) { notify('input'); notify('change'); }
  }
  function move(e) {
    if (pointer !== e.pointerId) return;
    const rect = arc.getBoundingClientRect();
    const t = Math.max(0, Math.min(1, ((e.clientX - rect.left) / rect.width - .05) / .9));
    const previous = current, unit = step();
    const minutes = Math.round(t * 1440 / unit) * unit;
    draw(minutes, true, t);
    if (current !== previous) notify('input');
  }
  function release(e) {
    if (pointer === null || (e && pointer !== e.pointerId)) return;
    const accepted = e?.type === 'pointerup';
    if (accepted) move(e);
    const id = pointer;
    pointer = null;
    if (arc.hasPointerCapture(id)) arc.releasePointerCapture(id);
    if (accepted) {
      place(fractionOfDay(current));
      if (current !== beforeDrag) notify('change');
    } else {
      const changed = current !== beforeDrag;
      draw(beforeDrag, false);
      if (changed && e) notify('input');
    }
  }
  listen(arc, 'pointerdown', e => {
    if (pointer !== null || e.button !== 0 || !e.isPrimary || input.disabled || forced.matches) return;
    e.preventDefault();
    arc.dataset.pointer = '';
    input.focus({ preventScroll: true });
    beforeDrag = current;
    pointer = e.pointerId;
    arc.setPointerCapture(pointer);
    move(e);
  });
  listen(arc, 'pointermove', move);
  for (const type of ['pointerup','pointercancel','lostpointercapture']) listen(arc, type, release);
  listen(input, 'input', () => {
    if (input.valueAsNumber === current) return;
    const unit = forced.matches && input.matches(':active') ? step() : 1;
    draw(Math.round(input.valueAsNumber / unit) * unit);
  });
  listen(input, 'blur', () => { delete arc.dataset.pointer; });
  listen(input, 'keydown', e => {
    delete arc.dataset.pointer;
    if (e.key !== 'PageUp' && e.key !== 'PageDown') return;
    e.preventDefault();
    commit(current + (e.key === 'PageUp' ? 60 : -60));
  });
  draw(input.valueAsNumber, false);
  return {
    draw, commit, release, get value() { return current; }, get dragging() { return pointer !== null; },
    destroy() { release(); events.abort(); delete arc.dataset.pointer; }
  };
}
/* @end */

/* @part shell */
function mountWake(root) {
  const events = new AbortController();
  const { signal } = events;
  const field = root.querySelector('.wake-time input');
  const digits = root.querySelector('.roll-digits');
  const period = root.querySelector('.wake-period');
  const track = root.querySelector('.wake-arc');
  const snap = mountSnap(root.querySelector('.wake-snap'));
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const show = () => root.dataset.tempo === 'show';
  let idle, playback;
  digits.setAttribute('aria-hidden', 'true');

  function active() {
    clearTimeout(idle);
    if (reduced.matches) return;
    root.classList.add('is-active');
    if (!arc.dragging) idle = setTimeout(() => root.classList.remove('is-active'), show() ? 1450 : 850);
  }
  function update(minutes, direction, phase, label) {
    if (period.textContent !== label) {
      root.dataset.phase = phase;
      period.textContent = label;
    }
    const text = wakeTime(minutes);
    if (field.value !== text) field.value = text;
    rollDigits(digits, text, direction, show() ? 260 : 155);
    linkWakeValues(root, minutes);
    if (direction) active();
  }
  const arc = mountArc(track, update, snap.step);
  track.addEventListener('pointerdown', () => {
    if (!arc.dragging) return;
    if (!field.validity.valid) field.value = wakeTime(arc.value);
    active();
  }, { signal });
  for (const type of ['pointerup','pointercancel','lostpointercapture']) {
    track.addEventListener(type, active, { signal });
  }
  root.addEventListener('click', e => {
    const button = e.target.closest('button[data-by]');
    if (button && !button.disabled) arc.commit(Number(button.dataset.target));
  }, { signal });
  field.addEventListener('focus', () => field.select(), { signal });
  field.addEventListener('input', () => {
    if (!field.validity.valid) return;
    const [h,m] = field.value.split(':').map(Number);
    arc.draw(h * 60 + m, false);
    active();
  }, { signal });
  field.addEventListener('keydown', e => {
    if (e.key !== 'Enter' || e.isComposing) return;
    e.preventDefault();
    if (field.reportValidity()) track.querySelector('input').focus();
  }, { signal });

  function interrupt() {
    if (!root.hasAttribute('data-playing')) return;
    cancelAnimationFrame(playback);
    root.removeAttribute('data-playing');
    arc.draw(arc.value, false);
  }
  function stop() {
    interrupt();
    clearTimeout(idle);
    root.classList.remove('is-active');
    root.getAnimations({ subtree: true }).forEach(a => a.cancel());
  }
  for (const type of ['pointerdown','keydown','click','focusin']) {
    root.addEventListener(type, interrupt, { capture: true, signal });
  }
  reduced.addEventListener('change', () => { if (reduced.matches) stop(); }, { signal });

  // 回放只画图，不发用户输入事件。真实操作从当前读数接管。
  function replay() {
    stop();
    arc.release();
    arc.draw(140, false);
    if (reduced.matches) return;
    root.setAttribute('data-playing', '');
    const stops = [[0,140],[500,140],[1900,435],[2350,435],[4100,810],[4650,810],
      [6000,1100],[6600,1100],[7600,1215],[8250,1215],[10900,140]];
    const start = performance.now();
    let segment = 0;
    function play(now) {
      const time = Math.max(0, now - start);
      const index = stops.findIndex(([ms]) => ms > time);
      if (index < 0) {
        arc.draw(140);
        root.removeAttribute('data-playing');
        return;
      }
      const [a,from] = stops[index-1], [b,to] = stops[index];
      if (from !== to) {
        const raw = from + (to - from) * (time - a) / (b - a);
        arc.draw(Math.round(raw / snap.step()) * snap.step(), true, raw / 1440);
      } else if (index !== segment) arc.draw(to);
      segment = index;
      playback = requestAnimationFrame(play);
    }
    playback = requestAnimationFrame(play);
  }
  return { replay, destroy() { events.abort(); arc.destroy(); snap.destroy(); stop(); } };
}
/* @end */

function mountDemo(root, params) {
  const card = root.querySelector('.wake');
  const controls = root.querySelector('.wake-controls');
  controls.hidden = params.has('embed');
  const tempo = controls.querySelector('[data-speed]');
  function setTempo(show) {
    card.dataset.tempo = show ? 'show' : 'fast';
    tempo.textContent = show ? '演示节奏' : '实用节奏';
    tempo.setAttribute('aria-pressed', String(show));
  }
  setTempo(params.has('show'));
  const demo = mountWake(card);
  const replay = controls.querySelector('[data-replay]');
  replay.onclick = demo.replay;
  tempo.onclick = () => setTempo(card.dataset.tempo !== 'show');
  if (params.has('replay')) demo.replay();
  return { replay: demo.replay, setTempo, destroy() { replay.onclick = tempo.onclick = null; demo.destroy(); } };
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
