/* @part rolling-digits */
// 传入已格式化字符串和整项变化方向，冒号、小数点与未变的位保持静止。
function rollDigits(root, text, direction = 1, ms = 220) {
  text = String(text);
  const canRoll = direction && ms > 0 && !matchMedia('(prefers-reduced-motion: reduce)').matches;
  const cells = [...root.children];
  if (cells.length !== text.length) {
    root.replaceChildren(...Array.from(text, value => {
      const cell = document.createElement('span');
      cell.textContent = value;
      return cell;
    }));
    return;
  }
  cells.forEach((cell, i) => {
    const previous = cell.firstChild.nodeValue;
    if (previous === text[i]) return;
    const carry = cell.getBoundingClientRect().top - root.getBoundingClientRect().top;
    cell.getAnimations().forEach(animation => animation.cancel());
    cell.textContent = text[i];
    if (!canRoll || !/^[0-9]$/.test(text[i])) return;
    const old = document.createElement('i');
    old.setAttribute('aria-hidden', 'true');
    old.textContent = previous;
    const distance = Math.sign(direction) * cell.offsetHeight;
    old.style.transform = 'translateY(' + -distance + 'px)';
    cell.append(old);
    const start = Math.sign(distance) * Math.min(Math.abs(distance), Math.max(0, Math.abs(distance) + Math.sign(distance) * carry));
    const motion = cell.animate([{ transform: 'translateY(' + start + 'px)' }, { transform: 'translateY(0)' }],
      { duration: ms, easing: 'cubic-bezier(.22,.65,.22,1)' });
    motion.onfinish = () => old.remove();
  });
}
/* @end */

/* @part linked-values */
function wakeTime(minutes) {
  const hour = Math.floor(minutes / 60);
  return (hour % 12 || 12) + ':' + String(minutes % 60).padStart(2, '0') + (hour < 12 ? ' AM' : ' PM');
}
function linkWakeValues(root, minutes, enabled) {
  for (const label of root.querySelectorAll('[data-offset]')) {
    const display = enabled ? wakeTime(minutes - Number(label.dataset.offset)) :
      label.closest('.wake-early') ? 'Paused' : 'Off';
    if (label.textContent !== display) label.textContent = display;
  }
}
/* @end */

/* @part arc-slider */
// 使用线性的小时刻度。曲线高度由横坐标决定，避免沿弧长移动导致中点附近的时间偏移。
function mountArc(arc, onValue) {
  const input = arc.querySelector('input');
  const svg = arc.querySelector('svg');
  const min = +input.min, max = +input.max, step = +input.step;
  const uid = 'dawn-' + Math.random().toString(36).slice(2);
  const curve = t => 148 - 88 * Math.sin(Math.PI * t);
  const line = (x, y, length, opacity) => `<path d="M${x} ${y}v${length}" stroke="#fff" opacity="${opacity}"/>`;
  const ticks = Array.from({length: 97}, (_, i) => {
    const t = i/96, x = 16 + 568*t, height = i%24 ? (i%6 ? 5 : 10) : 18;
    const label = i%24 ? '' : `<text x="${x}" y="197" fill="#bcbec0" font-size="15" text-anchor="middle">${String((min+t*(max-min))/60).padStart(2,'0')}</text>`;
    return line(x,165,-height,i%24 ? .25 : .72) + label;
  }).join('');
  const d = Array.from({length: 161}, (_,i) => (i ? 'L' : 'M') + (16+568*i/160) + ' ' + curve(i/160)).join('');
  const rays = Array.from({length: 241}, (_,i) =>
    line(16+568*i/240, curve(i/240), (i%10 === 0 ? 22 : 12) * (.32+.68*Math.sin(Math.PI*i/240)), i%10 ? .15 : .33)).join('');
  svg.innerHTML = `<defs><linearGradient id="${uid}">
    <stop stop-color="#bc83fb" stop-opacity=".18"/><stop offset=".16" stop-color="#ef9ac1"/>
    <stop offset=".43" stop-color="#ffddbb"/><stop offset=".55" stop-color="#fff9d9"/>
    <stop offset=".82" stop-color="#d9a0ff"/><stop offset="1" stop-color="#aa81ff" stop-opacity=".15"/>
    </linearGradient></defs>${ticks}
    <g>${rays}
      <path d="${d}" stroke="url(#${uid})" stroke-width="6" style="filter:blur(6px)"/>
      <path d="${d}" stroke="url(#${uid})" stroke-width="2"/>
    </g>`;
  const track = svg.querySelector('g');
  let pointer = null, current = +input.value;
  const events = new AbortController();
  function draw(raw, lift = 1) {
    const t = Math.min(1, Math.max(0, (raw-min)/(max-min)));
    const value = Math.round(t*(max-min)/step)*step + min;
    const x = 16+568*t, y = 148 + (curve(t)-148)*lift;
    arc.style.setProperty('--slope', (-26 * Math.cos(Math.PI*t)) + 'deg');
    arc.style.setProperty('--x', x/6+'%');
    arc.style.setProperty('--y', y/2+'%');
    track.setAttribute('transform', `translate(0 ${148*(1-lift)}) scale(1 ${lift})`);
    if (value !== current) {
      input.value = value;
      current = value;
      onValue(value);
    }
  }
  function move(e) {
    if (pointer !== e.pointerId) return;
    const rect = arc.getBoundingClientRect();
    const fraction = ((e.clientX-rect.left)/rect.width*600 - 16)/568;
    const before = current;
    draw(min+fraction*(max-min));
    if (before !== current) input.dispatchEvent(new Event('input', { bubbles: true }));
  }
  function release(e) {
    if (pointer === null || (e && e.pointerId !== pointer)) return;
    if (arc.hasPointerCapture(pointer)) arc.releasePointerCapture(pointer);
    pointer = null;
    draw(current);
    if (e?.type === 'pointerup') input.dispatchEvent(new Event('change', { bubbles: true }));
  }
  const listen = (node, type, fn) => node.addEventListener(type, fn, { signal: events.signal });
  listen(arc,'pointerdown', e => {
    if (input.disabled || pointer !== null || e.button !== 0) return;
    input.focus({ preventScroll: true });
    pointer = e.pointerId;
    arc.setPointerCapture(pointer);
    move(e);
  });
  listen(arc,'pointermove',move);
  for (const type of ['pointerup','pointercancel','lostpointercapture']) listen(arc,type,release);
  listen(input,'input',() => { if (pointer === null) draw(+input.value); });
  draw(current);
  return {
    draw, release, get value() { return current; },
    destroy() { release(); events.abort(); }
  };
}
/* @end */

/* @part resting-transition */
function mountWake(root) {
  const toggle = root.querySelector('button[role="switch"]');
  const digits = root.querySelector('.roll-digits');
  const input = root.querySelector('input[type=range]');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let enabled = toggle.getAttribute('aria-checked') === 'true';
  let last = +input.value, lift = 1, settling, idle, playback, pulse;
  const arc = mountArc(root.querySelector('.wake-arc'), update);
  function active() {
    clearTimeout(idle);
    root.classList.toggle('is-active', enabled);
    idle = setTimeout(() => root.classList.remove('is-active'), 850);
  }
  function update(minutes, animate = true) {
    const formatted = wakeTime(minutes);
    input.setAttribute('aria-valuetext', formatted);
    rollDigits(digits, formatted.split(' ')[0], animate ? minutes-last : 0, root.dataset.tempo === 'show' ? 260 : 155);
    last = minutes;
    linkWakeValues(root, minutes, enabled);
    active();
  }
  function setEnabled(next, animate = true) {
    enabled = next;
    arc.release();
    input.disabled = !enabled;
    toggle.setAttribute('aria-checked', String(enabled));
    root.classList.toggle('is-resting', !enabled);
    root.querySelectorAll('.wake-mode span').forEach((node,i) => node.setAttribute('aria-hidden', String(i === Number(enabled))));
    update(last);
    pulse?.cancel();
    if (animate && !reduced.matches) {
      pulse = toggle.animate([{ boxShadow: '0 0 0 0 #ffd1a488' }, { boxShadow: '0 0 0 2cqw #ffd1a400' }], { duration: 440 });
    }
    cancelAnimationFrame(settling);
    const start = performance.now(), from = lift, target = enabled ? 1 : .45;
    const duration = root.dataset.tempo === 'show' ? 490 : 240;
    function settle(now) {
      const t = animate && !reduced.matches ? Math.min(1,Math.max(0,now-start)/duration) : 1;
      lift = from + (target-from)*t*t*(3-2*t);
      arc.draw(last,lift);
      if (t < 1) settling = requestAnimationFrame(settle);
    }
    settle(start);
  }
  function interrupt() {
    cancelAnimationFrame(playback);
    if (enabled && lift !== 1) {
      cancelAnimationFrame(settling);
      lift = 1;
      arc.draw(last);
    }
  }
  function toggleWake() {
    cancelAnimationFrame(playback);
    setEnabled(!enabled);
    toggle.dispatchEvent(new Event('change', { bubbles: true }));
  }
  function reduce() {
    if (reduced.matches) {
      interrupt();
      digits.querySelectorAll('i').forEach(i => i.remove());
      digits.getAnimations({subtree:true}).forEach(a => a.cancel());
      setEnabled(enabled,false);
    }
  }
  root.addEventListener('pointerdown', interrupt, true);
  root.addEventListener('keydown', interrupt, true);
  toggle.addEventListener('click', toggleWake);
  reduced.addEventListener('change', reduce);
  setEnabled(enabled,false);
  root.classList.remove('is-active');
  // 原片只提供操作轨迹。所有演示值仍经过实际控件和设备联动逻辑。
  function replay() {
    interrupt();
    arc.release();
    arc.draw(435);
    setEnabled(true,false);
    if (reduced.matches) return;
    const sequence = [[0,435],[1000,435],[2850,375],[3260,375],[6150,420],
      [7800,420],[9480,470],[9980,470],[11300,425],[11750,425],[12300,435],[13200,435],[15150,375]];
    const start = performance.now();
    function play(now) {
      const time = Math.max(0,now-start);
      const i = sequence.findIndex(([ms]) => ms>time);
      const running = time < 6240 || time >= 7310;
      if (running !== enabled) setEnabled(running);
      if (i === -1) { arc.draw(375); return; }
      const [t,a] = sequence[i-1], [end,b] = sequence[i];
      if (running && a !== b) arc.draw(a+(b-a)*(time-t)/(end-t),lift);
      playback = requestAnimationFrame(play);
    }
    playback = requestAnimationFrame(play);
  }
  return {
    replay,
    destroy() {
      interrupt(); clearTimeout(idle); cancelAnimationFrame(settling);
      arc.destroy();
      pulse?.cancel();
      root.classList.remove('is-active');
      digits.getAnimations({subtree:true}).forEach(a => a.cancel());
      digits.querySelectorAll('i').forEach(i => i.remove());
      root.removeEventListener('pointerdown', interrupt, true);
      root.removeEventListener('keydown', interrupt, true);
      toggle.removeEventListener('click', toggleWake);
      reduced.removeEventListener('change', reduce);
    }
  };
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
  controls.querySelector('[data-replay]').onclick = demo.replay;
  tempo.onclick = () => setTempo(card.dataset.tempo !== 'show');
  if (params.has('replay')) demo.replay();
  return { ...demo, setTempo };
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
