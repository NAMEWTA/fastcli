/* @part sliding-number */
/*
MIT License

Copyright (c) 2024 ibelick

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
*/
function mountSlidingNumber(node, {show = false} = {}) {
  const life = new AbortController();
  const on = (el, type, fn) => el.addEventListener(type, fn, {signal:life.signal});
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const one = selector => node.querySelector(selector);
  const speed = () => show ? 1.55 : 1;
  function tween(el, frames, ms, delay = 0, easing = 'cubic-bezier(.22,.85,.28,1)') {
    if (reduce.matches) return;
    return el.animate(frames, {duration:ms*speed(), delay:delay*speed(), easing, fill:'backwards'});
  }
  const timers = new Set();
  function stopReplay() {
    for (const timer of timers) clearTimeout(timer);
    timers.clear();
  }
  function later(ms, fn) {
    const timer = setTimeout(() => { timers.delete(timer); fn(); }, ms * speed());
    timers.add(timer);
  }
  on(node, 'pointerdown', stopReplay);
  on(node, 'keydown', stopReplay);
  on(node, 'click', stopReplay);
  function setTempo(value) {
    show = !!value;
    node.style.setProperty('--mp-rate', show ? '1.55' : '1');
  }
  function motionChanged() {
    if (reduce.matches) {
      for (const effect of node.getAnimations({subtree:true})) effect.cancel();
      stopReplay();
    }
  }

  const out = one('output'), slider = one('input');
  const reels = new Map();
  function set(n) {
    if (!Number.isFinite(n)) return;
    const [whole, frac] = Math.abs(n).toFixed(1).split('.');
    const text = (n<0?'−':'')+whole.padStart(2,'0')+'.'+frac;
    slider.value = n;
    out.setAttribute('aria-label',text);
    const row = Array.from(text,(ch,i) => {
      if (!/\d/.test(ch)) return document.createTextNode(ch);
      const place = text.length-i;
      const reel = reels.get(place) ?? document.createElement('i');
      const before = Number(reel.dataset.digit ?? ch);
      if (!reels.has(place)) {
        for (let d=0;d<10;d++) {
          const digit = document.createElement('b');
          digit.textContent = d;
          reel.append(digit);
        }
        reel.setAttribute('aria-hidden','true');
        reels.set(place,reel);
      }
      let delta = (+ch-before+10)%10;
      if (delta>5) delta -= 10;
      [...reel.children].forEach((digit,d) => {
        let offset = (d-ch+10)%10;
        if (offset>5) offset -= 10;
        const pos = n => 'translateY('+n*100+'%)';
        digit.getAnimations().forEach(a=>a.cancel());
        digit.style.transform = pos(offset);
        const from = offset+delta;
        if (delta && Math.abs(from)<=5) tween(digit,[{transform:pos(from)},{transform:pos(offset)}],380,0,'cubic-bezier(.2,1.25,.4,1)');
      });
      reel.dataset.digit = ch;
      return reel;
    });
    out.replaceChildren(...row);
  }
  function play() { if (reduce.matches) { set(107.2); return; } set(9.9); later(410,()=>set(10)); later(1130,()=>set(107.2)); }
  on(slider,'input',()=>set(Number(slider.value)));
  set(Number(slider.value));

  setTempo(show);
  on(reduce, 'change', motionChanged);
  return {
    set, setTempo, replay() { stopReplay(); play(); },
    destroy() {
      life.abort();
      stopReplay();
      for (const effect of node.getAnimations({subtree:true})) effect.cancel();
    }
  };
}
/* @end */

function mountDemo(root, params) {
  const tools = root.querySelector('.mp-tools');
  tools.hidden = params.has('embed');
  const demo = mountSlidingNumber(root.querySelector('.mp-sliding-number'), {show:params.has('show')});
  const [replay, tempo] = tools.querySelectorAll('button');
  replay.onclick = () => demo.replay();
  tempo.setAttribute('aria-pressed', String(params.has('show')));
  tempo.onclick = () => {
    const slow = tempo.getAttribute('aria-pressed') !== 'true';
    tempo.setAttribute('aria-pressed', String(slow));
    demo.setTempo(slow);
  };
  if (params.has('replay')) demo.replay();
  return { ...demo, destroy() { replay.onclick = tempo.onclick = null; demo.destroy(); } };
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
