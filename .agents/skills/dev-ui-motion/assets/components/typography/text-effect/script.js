/* @part text-effect */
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
function mountTextEffect(node, {show = false, speedReveal = 1, speedSegment = 1} = {}) {
  const life = new AbortController();
  const on = (el, type, fn) => el.addEventListener(type, fn, {signal:life.signal});
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const one = selector => node.querySelector(selector);
  const all = selector => Array.from(node.querySelectorAll(selector));
  const speed = () => show ? 1.55 : 1;
  function tween(el, frames, ms, delay = 0, easing = 'cubic-bezier(.22,.85,.28,1)') {
    if (reduce.matches) return;
    return el.animate(frames, {duration:ms*speed(), delay:delay*speed(), easing, fill:'backwards'});
  }
  const chars = text => Array.from(new Intl.Segmenter(undefined, {granularity:'grapheme'}).segment(text), p => p.segment);
  function setTempo(value) {
    show = !!value;
    node.style.setProperty('--mp-rate', show ? '1.55' : '1');
  }
  function motionChanged() {
    if (reduce.matches) {
      for (const effect of node.getAnimations({subtree:true})) effect.cancel();
    }
  }

  const text = one('.text');
  const lines = (text.getAttribute('aria-label') || text.textContent).split('\n');
  text.setAttribute('aria-label',lines.join('\n'));
  let by = 'word';
  function reveal(mode) {
    by = mode;
    all('[data-by]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.by===mode)));
    const nodes = [];
    for (const line of lines) {
      if (nodes.length) nodes.push(document.createElement('br'));
      const units = mode==='line' ? [line] : mode==='char' ? chars(line) :
        Array.from(new Intl.Segmenter('zh',{granularity:'word'}).segment(line),s=>s.segment);
      for (const unit of units) {
        const span = document.createElement('span');
        span.textContent = unit;
        nodes.push(span);
      }
    }
    text.replaceChildren(...nodes);
    const initial = {char:{transform:'scale(.3)'},word:{filter:'blur(12px)',transform:'translateY(20px)'},line:{}}[mode];
    const stagger = {char:30,word:50,line:100}[mode];
    all('span').forEach((el,i)=>tween(el,[{...initial,opacity:0},{opacity:1,transform:'none',filter:'blur(0px)'}],
      300/speedSegment,stagger*i/speedReveal));
  }
  function play() { reveal(by); }
  all('[data-by]').forEach(b=>on(b,'click',()=>reveal(b.dataset.by)));
  on(text,'click',play);
  play();

  setTempo(show);
  on(reduce, 'change', motionChanged);
  return {
    reveal, setTempo, replay() { play(); },
    destroy() {
      life.abort();
      for (const effect of node.getAnimations({subtree:true})) effect.cancel();
    }
  };
}
/* @end */

function mountDemo(root, params) {
  const tools = root.querySelector('.mp-tools');
  tools.hidden = params.has('embed');
  const demo = mountTextEffect(root.querySelector('.mp-text-effect'), {show:params.has('show')});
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
