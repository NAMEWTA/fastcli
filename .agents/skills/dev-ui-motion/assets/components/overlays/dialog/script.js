/* @part dialog */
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
function mountDialog(node, {show = false} = {}) {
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

  const launch = one('.launch'), panel = one('[role=dialog]');
  const close = one('.close');
  function setOpen(open,focus = true) {
    node.classList.toggle('open',open);
    launch.setAttribute('aria-expanded',String(open));
    launch.inert = open;
    panel.inert = !open;
    if (focus) (open ? close : launch).focus({preventScroll:true});
  }
  on(launch,'click',()=>setOpen(true));
  on(close,'click',()=>setOpen(false));
  on(node,'click',e=>{
    if (e.target===node && !panel.inert) setOpen(false);
  });
  on(node,'keydown',e=>{
    if (panel.inert) return;
    if (e.key==='Escape') {
      e.preventDefault();
      e.stopPropagation();
      setOpen(false);
    }
    if (e.key==='Tab') {
      const actions = all('[role=dialog] button');
      const index = actions.indexOf(e.target);
      const delta = e.shiftKey ? -1 : 1;
      e.preventDefault();
      actions[(index+delta+actions.length)%actions.length].focus();
    }
  });
  function play() { setOpen(panel.inert,false); }
  setOpen(false,false);
  cleanup(()=>setOpen(false,false));
  let saved = false;
  on(one('.accept'),'click',()=>{
    saved = !saved;
    one('.launch span').textContent = saved ? '移出书单' : '加入书单';
    one('strong').textContent = saved ? '移出周末书单？' : '加入周末书单？';
    one('p').textContent = saved ? '原书和你的笔记会保留。' : '下次可以在书单中找到《荒野之声》。';
    one('.accept').textContent = saved ? '移出' : '加入';
    setOpen(false);
  });

  setTempo(show);
  on(reduce, 'change', motionChanged);
  return {
    setOpen, setTempo, replay() { play(); },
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
  const demo = mountDialog(root.querySelector('.mp-dialog'), {show:params.has('show')});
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
