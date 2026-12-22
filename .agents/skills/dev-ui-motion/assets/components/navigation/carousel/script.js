/* @part carousel */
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
function mountCarousel(node, {show = false, initialIndex = 0, disableDrag = false} = {}) {
  const life = new AbortController();
  const on = (el, type, fn) => el.addEventListener(type, fn, {signal:life.signal});
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const one = selector => node.querySelector(selector);
  const all = selector => Array.from(node.querySelectorAll(selector));
  const cleanup = fn => life.signal.addEventListener('abort', fn, {once:true});
  function setTempo(value) {
    show = !!value;
    node.style.setProperty('--mp-rate', show ? '1.55' : '1');
  }
  function motionChanged() {
    if (reduce.matches) {
      for (const effect of node.getAnimations({subtree:true})) effect.cancel();
    }
  }

  const view = one('.viewport'), strip = one('.strip');
  const pages = all('figure'), dots = all('.dot');
  const prev = one('button:first-child'), next = one('button:last-child');
  let index = 0, pointer, start;
  function select(i) {
    index = Math.max(0,Math.min(pages.length-1,i));
    strip.style.transition = '';
    strip.style.transform = 'translateX('+(-100*index)+'%)';
    prev.disabled = index===0;
    next.disabled = index===pages.length-1;
    dots.forEach((el,k)=>el.setAttribute('aria-current',String(k===index)));
    pages.forEach((el,k)=>el.inert = k!==index);
  }
  on(prev,'click',()=>select(index-1));
  on(next,'click',()=>select(index+1));
  dots.forEach((el,i)=>on(el,'click',()=>select(i)));
  on(node,'keydown',e=>{
    if (e.key!=='ArrowLeft' && e.key!=='ArrowRight') return;
    e.preventDefault();
    select(index+(e.key==='ArrowLeft' ? -1 : 1));
  });
  on(view,'pointerdown',e=>{
    if (disableDrag || pointer!=null || e.button!==0) return;
    pointer = e.pointerId;
    start = e.clientX;
    view.setPointerCapture(pointer);
    strip.style.transition = 'none';
  });
  on(view,'pointermove',e=>{
    if (pointer!==e.pointerId) return;
    strip.style.transform = 'translateX(calc('+(-100*index)+'% + '+((e.clientX-start)*.28)+'px))';
  });
  function finish(e) {
    if (pointer!==e.pointerId) return;
    pointer = null;
    const delta = e.type==='pointerup' ? e.clientX-start : 0;
    select(index-(Math.abs(delta)>=10 ? Math.sign(delta) : 0));
  }
  for (const type of ['pointerup','lostpointercapture','pointercancel']) on(view,type,finish);
  cleanup(()=>{
    if (pointer!=null && view.hasPointerCapture(pointer)) view.releasePointerCapture(pointer);
    strip.style.transition = '';
  });
  select(initialIndex);
  function play() { select((index+1)%pages.length); }

  setTempo(show);
  on(reduce, 'change', motionChanged);
  return {
    select, setTempo, replay() { play(); },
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
  const demo = mountCarousel(root.querySelector('.mp-carousel'), {show:params.has('show')});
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
