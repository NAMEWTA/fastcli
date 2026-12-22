/* @part infinite-slider */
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
function mountInfiniteSlider(node, {show = false, pixelsPerSecond = 100, speedOnHover = 24, reverse = false} = {}) {
  const life = new AbortController();
  const on = (el, type, fn) => el.addEventListener(type, fn, {signal:life.signal});
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const one = selector => node.querySelector(selector);
  const cleanup = fn => life.signal.addEventListener('abort', fn, {once:true});
  const speed = () => show ? 1.55 : 1;
  function setTempo(value) {
    show = !!value;
    node.style.setProperty('--mp-rate', show ? '1.55' : '1');
    changeTempo();
  }
  function motionChanged() {
    if (reduce.matches) {
      for (const effect of node.getAnimations({subtree:true})) effect.cancel();
    }
    changeMotion();
  }

  const track = one('.track'), view = one('.window'), group = one('.set');
  const copy = group.cloneNode(true);
  copy.setAttribute('aria-hidden','true');
  copy.inert = true;
  track.append(copy);
  const control = one('button');
  let loop, width, hover = false, paused = false;
  function sync() {
    control.setAttribute('aria-pressed',String(paused));
    if (!loop) return;
    loop.updatePlaybackRate((hover ? speedOnHover : pixelsPerSecond)/pixelsPerSecond/speed());
    if (paused) loop.pause();
    else loop.play();
  }
  function start(reset = false) {
    const progress = reset ? 0 : loop?.effect.getComputedTiming().progress || 0;
    loop?.cancel();
    loop = null;
    width = group.getBoundingClientRect().width;
    if (reduce.matches || !width) return;
    view.scrollLeft = 0;
    const duration = width*1000/pixelsPerSecond;
    const frames = [{transform:'translateX(0)'},{transform:'translateX(-50%)'}];
    loop = track.animate(reverse ? frames.reverse() : frames,{duration,iterations:Infinity});
    loop.currentTime = progress*duration;
    sync();
  }
  const resize = new ResizeObserver(()=>{
    if (group.getBoundingClientRect().width!==width) start();
  });
  resize.observe(group);
  cleanup(()=>{ resize.disconnect(); loop?.cancel(); copy.remove(); });
  on(view,'pointerenter',()=>{ hover = true; sync(); });
  on(view,'pointerleave',()=>{ hover = false; sync(); });
  on(control,'click',()=>{ paused = !paused; sync(); });
  function changeTempo() { sync(); }
  function changeMotion() { start(true); }
  function play() { paused = false; start(true); }
  start();

  setTempo(show);
  on(reduce, 'change', motionChanged);
  return {
    setTempo, replay() { play(); },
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
  const demo = mountInfiniteSlider(root.querySelector('.mp-infinite-slider'), {show:params.has('show')});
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
