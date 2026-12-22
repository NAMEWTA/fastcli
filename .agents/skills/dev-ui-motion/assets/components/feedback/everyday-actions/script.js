/* @part moment-core */
// 每个片段只登记自己的画法与输入方式。只在挂载时建图，运动中复用节点。
const momentTypes = Object.create(null);
const mxClamp = x => Math.min(1, Math.max(0, x));
const mxEase = x => x * x * (3 - 2 * x);
const mxPulse = x => 4 * x * (1 - x);
const mxTau = Math.PI * 2;
const mxInk = 'currentColor';
function mxSet(node, attrs) {
  for (const key in attrs) {
    const value = String(attrs[key]);
    if (node.getAttribute(key) !== value) node.setAttribute(key, value);
  }
}
function mxScene(host) {
  const svg = host.querySelector('svg');
  mxSet(svg,{viewBox:'-72 -45 144 90', stroke:mxInk, fill:'none',
    'stroke-linecap':'round', 'stroke-linejoin':'round', 'stroke-width':2.2});
  function add(tag, attrs, parent = svg) {
    const node = document.createElementNS(svg.namespaceURI, tag);
    mxSet(node, attrs);
    parent.append(node);
    return node;
  }
  function word(label, x = 0, y = 0, size = 16, parent) {
    const node = add('text',{x,y,fill:mxInk,stroke:'none','font-size':size,
      'text-anchor':'middle','dy':'.35em'},parent);
    node.textContent = label;
    return node;
  }
  return {
    add, word, group: () => add('g',{}),
    path: (d, attrs, parent) => add('path',{d,...attrs},parent),
    dot: (cx,cy,r,attrs,parent) => add('circle',{cx,cy,r,fill:mxInk,stroke:'none',...attrs},parent),
    ring: (r,attrs,parent) => add('circle',{r,...attrs},parent),
    box: (w,h,rx,attrs,parent) => add('rect',{x:-w/2,y:-h/2,width:w,height:h,rx,...attrs},parent)
  };
}

function mountMoment(host, options = {}) {
  const spec = momentTypes[host.dataset.mx];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const lifetime = new AbortController();
  const listen = (node,type,fn) => node.addEventListener(type,fn,{signal:lifetime.signal});
  const scene = mxScene(host);
  const paint = spec.draw(scene,options);
  let show = !!options.show, frame, current = 0, target = 0, pending = false;
  const status = document.createElement('span');
  status.className = 'mx-status';
  status.setAttribute('role','status');
  host.append(status);
  function stop() { cancelAnimationFrame(frame); }
  // x 是当前画面值。第二个参数只为等待中的图形提供时间，不参与提交。
  function present(next, {instant = false, busy = false} = {}) {
    stop();
    target = next;
    pending = busy;
    const from = current;
    const start = performance.now();
    const duration = reduced.matches || instant ? 0 : show ? (spec.duration || 480) : (spec.fast || 180);
    function tick(now) {
      const elapsed = Math.max(0,now-start);
      const p = duration && from !== next ? mxClamp(elapsed/duration) : 1;
      current = p === 1 ? next : from + (next-from)*mxEase(p);
      paint(current,busy ? elapsed/1000 : -1,next > from);
      const active = spec.continuous || elapsed < 640;
      if (p < 1 || (busy && active && !reduced.matches)) frame = requestAnimationFrame(tick);
    }
    tick(start);
  }
  function announce(message) {
    if (status.textContent !== message) status.textContent = message;
  }
  const api = spec.bind({host,listen,present,announce,options,spec,signal:lifetime.signal});
  const restore = () => present(target,{instant:true,busy:pending});
  listen(reduced,'change',restore);
  return {
    ...api,
    setTempo(value) { show = value; },
    preview(x,clock = -1,rising = true) { stop(); paint(x,clock,rising); },
    restore,
    destroy() {
      if (lifetime.signal.aborted) return;
      stop();
      lifetime.abort();
      api?.dispose?.();
      host.querySelector('svg').replaceChildren();
      status.remove();
    }
  };
}
/* @end */

/* @part moment-toggle */
function mxToggle({host,listen,present,options,announce,spec}) {
  const control = host.querySelector('button,input');
  const prop = control.hasAttribute('role') ? 'aria-checked' : 'aria-pressed';
  let active;
  function set(value, instant = false) {
    active = !!value;
    if (control.type === 'checkbox') control.checked = active;
    else control.setAttribute(prop, String(active));
    if (spec.describe) announce(spec.describe(active,options));
    present(Number(active),{instant});
  }
  set(options.value ?? false,true);
  listen(control,control.type === 'checkbox' ? 'change' : 'click', () => {
    set(control.type === 'checkbox' ? control.checked : !active);
    options.onChange?.(active);
  });
  return {set};
}
/* @end */

/* @part moment-loop */
function mxLoop({host,listen,present}) {
  function play() {
    present(0,{instant:true});
    present(1);
  }
  present(0,{instant:true});
  listen(host.querySelector('button'),'click',play);
  return {play};
}
/* @end */

/* @part moment-task */
// 0 就绪，1 等待，2 成功。只有当前调用的结果能进入成功态。
function mxTask({host,listen,present,announce,options,spec,signal}) {
  const button = host.querySelector('button');
  const name = button.getAttribute('aria-label');
  let request;
  function state(next, message = '') {
    host.dataset.state = next;
    button.setAttribute('aria-busy',String(next === 'pending'));
    button.setAttribute('aria-label',next === 'error' ? '重试' + name : name);
    announce(message);
  }
  function cancel() {
    const previous = request;
    request = null;
    previous?.abort();
    state('idle');
    present(0,{instant:true});
  }
  async function start() {
    if (request || signal.aborted) return;
    const task = request = new AbortController();
    state('pending',name + '中');
    present(0,{instant:true});
    present(1,{busy:true});
    try {
      if (typeof options.run !== 'function') throw Error('缺少 run');
      await options.run(task.signal);
      if (request !== task) return;
      state('done',spec.done);
      present(2);
    } catch {
      if (request !== task) return;
      state('error',name + '失败，可重试');
      present(0,{instant:true});
    } finally {
      if (request === task) request = null;
    }
  }
  cancel();
  listen(button,'click',start);
  return {start,cancel,dispose:cancel};
}
/* @end */

/* @part moment-choice */
function mxChoice({host,listen,present,options}) {
  const choices = [...host.querySelectorAll('button')];
  let selected;
  function set(value, instant = false) {
    if (!Number.isInteger(value) || !choices[value]) throw RangeError('选项下标越界');
    selected = value;
    choices.forEach((node,i) => node.setAttribute('aria-pressed',String(i === value)));
    present(value,{instant});
  }
  set(options.value ?? 0,true);
  choices.forEach((node,i) => listen(node,'click',() => {
    if (i === selected) return;
    set(i);
    options.onChange?.(i);
  }));
  return {set};
}
/* @end */

/* @part number-roll */
function mxNumber({word}, x, size) {
  const a = word('',x,0,size), b = word('',x,0,size);
  return value => {
    const n = Math.floor(value), p = value-n;
    if (a.textContent !== String(n)) a.textContent = n;
    if (b.textContent !== String(n+1)) b.textContent = n+1;
    mxSet(a,{y:-size*p,opacity:1-p});
    mxSet(b,{y:size*(1-p),opacity:p});
  };
}
/* @end */

/* @part label-roll */
function mxLabel({box,group,word,path}, before, after, width = 98) {
  const frame = box(width,36,18,{'stroke-width':1.8});
  const first = group(), last = group();
  word(before,before === 'Send' ? -10 : 11,0,15,first);
  word(after,after === 'Sent' ? -10 : 10,0,15,last);
  const cx = after === 'Sent' ? 22 : -width/2+16;
  path('M-7 0l5 5 9-10',{transform:'translate('+cx+' 0)'},last);
  return {first,render(p) {
    const w = width-10*(1-p);
    mxSet(frame,{x:-w/2,width:w,opacity:.66+.34*p});
    mxSet(first,{opacity:1-p,transform:'translate(0 '+(-19*p)+')'});
    mxSet(last,{opacity:p,transform:'translate(0 '+(19*(1-p))+')'});
  }};
}
/* @end */

/* @part count-stepper */
function mxStep({host,listen,present,options,announce}) {
  const [minus,plus] = host.querySelectorAll('button');
  let counter;
  function set(n, instant = false) {
    if (!Number.isInteger(n) || n < 0 || n > 99) throw RangeError('数量应为 0 至 99 的整数');
    counter = n;
    minus.setAttribute('aria-disabled',String(n === 0));
    plus.setAttribute('aria-disabled',String(n === 99));
    announce('数量 ' + n);
    present(n,{instant});
  }
  set(options.value ?? 3,true);
  for (const [button,step] of [[minus,-1],[plus,1]]) listen(button,'click',()=>{
    if (button.getAttribute('aria-disabled') === 'true') return;
    set(counter+step);
    options.onChange?.(counter);
  });
  return {set};
}
/* @end */

/* @part track-slider */
function mxRange({host,listen,present,options}) {
  const input = host.querySelector('input');
  function set(n) {
    input.value = n;
    present(input.valueAsNumber/100,{instant:true});
  }
  set(options.value ?? 68);
  listen(input,'input',()=>{
    set(input.valueAsNumber);
    options.onChange?.(input.valueAsNumber);
  });
  return {set};
}
/* @end */

/* @part search-expand */
function mxSearch({host,listen,present,options}) {
  const button = host.querySelector('button'), field = host.querySelector('input');
  function set(open, instant = false) {
    button.setAttribute('aria-expanded',String(open));
    field.hidden = !open;
    present(Number(open),{instant});
  }
  set(false,true);
  listen(button,'click',()=>{
    set(field.hidden);
    if (!field.hidden) field.focus();
  });
  listen(field,'keydown',event=>{
    if (event.key === 'Escape' && !event.isComposing) {
      event.preventDefault();
      event.stopPropagation();
      set(false);
      button.focus();
    }
  });
  listen(field,'input',()=>options.onChange?.(field.value));
  return {set};
}
/* @end */

/* @part orbit-pair */
momentTypes['orbit-pair'] = {
  bind: mxLoop, fast: 1000, duration: 2000,
  draw({ring,dot}) {
    ring(25,{opacity:.16,'stroke-width':1.3});
    const a = dot(0,0,4.8), b = dot(0,0,3.2,{opacity:.45});
    return x => {
      const a1 = mxTau*x+.35, cx = 25*Math.cos(a1), cy = 25*Math.sin(a1);
      mxSet(a,{cx,cy});
      mxSet(b,{cx:-cx,cy:-cy});
    };
  }
};
/* @end */

/* @part stretch-switch */
momentTypes['stretch-switch'] = {
  bind: mxToggle,
  draw({box}) {
    const track = box(82,36,18,{'stroke-width':1.8});
    const knob = box(23,23,12,{fill:mxInk,stroke:'none'});
    return x => {
      const w = 23 + 21*mxPulse(x);
      mxSet(knob,{x:(x-.5)*(78-w)-w/2,width:w,opacity:.4+.6*x});
      mxSet(track,{opacity:.34+.66*x});
    };
  }
};
/* @end */

/* @part like-burst */
momentTypes['like-burst'] = {
  bind: mxToggle,
  describe: (active,{base = 128}) => (base + Number(active)) + ' 人赞过',
  draw(scene,{base = 128}) {
    const {path,dot} = scene;
    const heart = 'M0 14C-33 -8 -10 -25 0 -11C10 -25 33 -8 0 14Z';
    const outline = path(heart), fill = path(heart,{fill:mxInk,stroke:'none'});
    const motes = Array.from({length:8},()=>dot(0,0,2));
    const roll = mxNumber(scene,18,19);
    return (x,clock,rising) => {
      const pulse = mxPulse(x);
      mxSet(outline,{transform:`translate(-25 0) scale(${1+.16*pulse})`});
      mxSet(fill,{transform:`translate(-25 0) scale(${x})`});
      motes.forEach((node,i)=>{
        const a = mxTau*i/8, r = 18+16*x;
        mxSet(node,{cx:-25+r*Math.cos(a),cy:r*Math.sin(a),opacity:rising ? pulse : 0,r:2.5-1.6*x});
      });
      roll(base+x);
    };
  }
};
/* @end */

/* @part play-pause */
momentTypes['play-pause'] = {
  bind: mxToggle,
  draw({ring,path}) {
    const halo = ring(22,{'stroke-width':1});
    const left = path('',{fill:mxInk}), right = path('',{fill:mxInk});
    return x => {
      const h = 1+15*x, gap = x*3, mid = 11+5*x;
      mxSet(left,{d:`M-13 -16L${-gap} ${-mid}V${mid}L-13 16Z`});
      mxSet(right,{d:`M${gap} ${-mid}L14 ${-h}V${h}L${gap} ${mid}Z`});
      mxSet(halo,{r:24+16*x,opacity:mxPulse(x)*.46});
    };
  }
};
/* @end */

/* @part check-mark */
momentTypes['check-mark'] = {
  bind: mxToggle,
  draw({box,path,word}) {
    const mark = box(21,21,5,{fill:mxInk});
    const tick = path('M-5 0l4 4 7-8',{stroke:'var(--mx-surface, #171719)',pathLength:1});
    word('Remember',21,0,14);
    return x => {
      const transform = `translate(-41 0) rotate(${-10*mxPulse(x)}) scale(${1+.13*mxPulse(x)})`;
      mxSet(mark,{transform,'fill-opacity':x});
      mxSet(tick,{transform,'stroke-dasharray':`${x} 1`});
    };
  }
};
/* @end */

/* @part dash-ring */
momentTypes['dash-ring'] = {
  bind: mxLoop, fast: 1000, duration: 3000,
  draw({ring}) {
    ring(25,{opacity:.16,'stroke-dasharray':'1 10','stroke-width':4});
    const arc = ring(25,{pathLength:100,'stroke-width':4});
    return x => mxSet(arc,{transform:`rotate(${360*x+80})`,'stroke-dasharray':`${32+17*Math.cos(2*mxTau*x)} 100`});
  }
};
/* @end */

/* @part send-arrow */
momentTypes['send-arrow'] = {
  bind: mxTask, done: '已发送',
  draw(scene) {
    const {first,render} = mxLabel(scene,'Send','Sent');
    const arrow = scene.path('M-6 0L0 -6L6 0M0 -6V7',{},first);
    return (x,clock) => {
      const lift = clock < 0 ? 0 : mxClamp(clock/.6);
      mxSet(arrow,{opacity:1-lift**3,transform:`translate(${22+lift*14} ${-31*lift**3}) rotate(${30-lift*30})`});
      render(mxClamp(x-1));
    };
  }
};
/* @end */

/* @part segment-glide */
momentTypes['segment-glide'] = {
  bind: mxChoice,
  draw({box,word}) {
    box(108,34,9,{opacity:.3,'stroke-width':1.5});
    const frame = box(48,28,7,{'stroke-width':1.6});
    const a = word('List',-26,0,14), b = word('Grid',26,0,14);
    return x => {
      const width = 48+23*mxPulse(x);
      mxSet(frame,{x:52*x-26-width/2,width});
      mxSet(a,{opacity:1-.55*x});
      mxSet(b,{opacity:.45+.55*x});
    };
  }
};
/* @end */

/* @part bookmark-fill */
momentTypes['bookmark-fill'] = {
  bind: mxToggle,
  draw({path,box}) {
    const line = path('M-11 -19H11V20L0 13L-11 20Z');
    const fill = box(22,30,0,{stroke:'none',fill:mxInk,y:-19});
    const tip = path('M-11 12H11V20L0 13L-11 20Z',{fill:mxInk,stroke:'none'});
    const base = path('M-11 26H11',{opacity:.42,'stroke-width':1});
    return x => {
      const transform = `translate(0 ${-14*(1-x)})`;
      mxSet(line,{transform});
      mxSet(fill,{height:32*x,transform});
      mxSet(tip,{opacity:mxClamp((x-.8)*5),transform});
      mxSet(base,{opacity:.1+.32*x});
    };
  }
};
/* @end */

/* @part search-expand */
momentTypes['search-expand'] = {
  bind: mxSearch,
  draw({box,ring,path,word}) {
    const frame = box(109,36,18,{'stroke-width':1.8});
    ring(6.5,{cx:-37,cy:-2});
    path('M-32 3l6 6');
    const sample = word('',11,0,14);
    return (x,clock) => {
      mxSet(frame,{x:-54,width:36+73*x});
      const label = clock < 0 || x < .24 ? '' : 'Search'.slice(0,Math.floor(clock*9))+'│';
      if (label !== sample.textContent) sample.textContent = label;
    };
  }
};
/* @end */

/* @part submit-ring */
momentTypes['submit-ring'] = {
  bind: mxTask, done: '提交成功', continuous: true,
  draw({box,word,ring,path}) {
    const frame = box(104,36,18,{'stroke-width':1.9});
    const idle = word('Continue'), done = word('Done',10);
    const arc = ring(10,{pathLength:1});
    const tick = path('M-7 0l5 5 9-10',{pathLength:1});
    return (x,clock) => {
      const reveal = mxClamp((x-1.36)/.64);
      const w = 104-68*mxClamp(x)+68*reveal;
      mxSet(frame,{width:w,x:-w/2});
      mxSet(idle,{opacity:mxClamp(1-x*3)});
      mxSet(arc,{opacity:mxClamp(1-Math.abs(1-x)*4),transform:`rotate(${clock*450})`,
        'stroke-dasharray':`${.49+.24*Math.sin(clock*mxTau)} 1`});
      mxSet(tick,{transform:`translate(${-22*reveal} 0)`,'stroke-dasharray':`${mxClamp((x-1)*3)} 1`,opacity:x>1?1:0});
      mxSet(done,{opacity:reveal});
    };
  }
};
/* @end */

/* @part menu-cross */
momentTypes['menu-cross'] = {
  bind: mxToggle,
  draw({path}) {
    const lines = [-1,0,1].map(()=>path('M-15 0H15'));
    return x => lines.forEach((node,i) => {
      const angle = (i-1)*45*x+mxPulse(x)*30;
      mxSet(node,{transform:`translate(0 ${(i-1)*9*(1-x)}) rotate(${angle})`,opacity:i===1?1-x:1});
    });
  }
};
/* @end */

/* @part copy-roll */
momentTypes['copy-roll'] = {
  bind: mxTask, done: '已复制',
  draw(scene) {
    const {first,render} = mxLabel(scene,'Copy','Copied',104);
    const paper = scene.box(13,15,3,{x:-33,y:-9},first);
    scene.box(13,15,3,{x:-37,y:-5},first);
    return (x,clock) => {
      const p = mxClamp(clock/.52);
      mxSet(paper,{transform:`translate(0 ${-14*p})`,opacity:1-p*.8});
      render(mxClamp(x-1));
    };
  }
};
/* @end */

/* @part track-slider */
momentTypes['track-slider'] = {
  bind: mxRange,
  draw({path,dot}) {
    path('M-44 0H44',{opacity:.3,'stroke-width':3});
    const bar = path('',{'stroke-width':3}), knob = dot(0,0,8);
    return x => {
      const cx = -44+88*x;
      mxSet(bar,{d:`M-44 0H${cx}`});
      mxSet(knob,{cx,r:8+3*mxPulse(x)});
    };
  }
};
/* @end */

/* @part sun-moon */
momentTypes['sun-moon'] = {
  bind: mxToggle,
  draw({dot,path}) {
    const disc = dot(0,0,13);
    const cut = dot(8,-8,14,{fill:'var(--mx-surface, #171719)'});
    const rays = Array.from({length:8},(_,i)=>path('M0 -19V-25',{transform:`rotate(${45*i})`}));
    return x => {
      mxSet(disc,{r:11+5*x});
      mxSet(cut,{r:14*x});
      rays.forEach((node,i)=>mxSet(node,{opacity:1-x,transform:`rotate(${45*i+45*x}) scale(${1-.4*x})`}));
    };
  }
};
/* @end */

/* @part wire-cube */
momentTypes['wire-cube'] = {
  bind: mxLoop, fast: 1000, duration: 4000,
  draw({path}) {
    const edges = path('',{'stroke-width':1,opacity:.8});
    return x => {
      const a = (x+.08)*mxTau, b = Math.sin(x*mxTau*2+.9)*.56;
      const points = Array.from({length:8},(_,i)=>{
        const u = i&1 ? 16 : -16, v = i&2 ? 16 : -16, z = i&4 ? 16 : -16;
        const dx = u*Math.cos(a)-z*Math.sin(a), dz = z*Math.cos(a)+u*Math.sin(a);
        const dy = v*Math.cos(b)-dz*Math.sin(b);
        const k = 165/(165+v*Math.sin(b)+dz*Math.cos(b));
        return [dx*k,dy*k];
      });
      const d = points.map((pt,i)=>[1,2,4].map(bit=>i&bit?'':`M${pt}L${points[i+bit]}`).join('')).join('');
      mxSet(edges,{d,transform:`rotate(${30*Math.cos(a)})`});
    };
  }
};
/* @end */

/* @part cart-drop */
momentTypes['cart-drop'] = {
  bind: mxTask, done: '已加入购物车',
  draw({path,box,dot,word}) {
    path('M-8 -8a8 8 0 0 1 16 0');
    const parcel = box(10,10,2,{fill:mxInk,stroke:'none'});
    const bag = path('M-15 -8H15L12 16H-12Z',{fill:'var(--mx-surface, #171719)'});
    const badge = dot(18,-13,9), count = word('1',18,-13,12);
    count.setAttribute('fill','var(--mx-surface, #171719)');
    return x => {
      const p = mxClamp(x), done = mxClamp(x-1);
      mxSet(parcel,{opacity:mxClamp(5*x),transform:`translate(0 ${-36+38*p}) rotate(${90*p})`});
      mxSet(bag,{transform:`translate(0 ${mxPulse(done)*3})`});
      mxSet(badge,{r:9*done});
      mxSet(count,{opacity:done});
    };
  }
};
/* @end */

/* @part follow-tick */
momentTypes['follow-tick'] = {
  bind: mxToggle,
  draw(scene) {
    const {first,render} = mxLabel(scene,'Follow','Following',113);
    const plus = scene.path('M-5 0H5M0 -5V5',{},first);
    return x => {
      render(x);
      mxSet(plus,{transform:`translate(-26 0) rotate(${90*x})`});
    };
  }
};
/* @end */

/* @part pendulum */
momentTypes['pendulum'] = {
  bind: mxLoop, fast: 1000, duration: 2000,
  draw({dot,path}) {
    dot(0,-23,1.7);
    const rod = path('M0 -23V26',{'stroke-width':1});
    const bob = dot(0,26,3.2);
    return x => {
      const transform = `rotate(${-33*Math.cos(mxTau*x)} 0 -23)`;
      mxSet(rod,{transform});
      mxSet(bob,{transform});
    };
  }
};
/* @end */

/* @part download-ring */
momentTypes['download-ring'] = {
  bind: mxTask, done: '下载完成', continuous: true,
  draw({ring,path}) {
    ring(21,{opacity:.24});
    const arc = ring(21,{pathLength:1,transform:'rotate(-90)'});
    const arrow = path('M0 -12V4M-7 -3L0 4L7 -3M-9 11H9');
    const tick = path('M-9 0l6 6 12-12',{pathLength:1});
    return (x,clock) => {
      const done = mxClamp(x-1);
      const amount = clock >= 0 ? .62-.32*Math.cos(mxTau*clock) : mxClamp(x);
      mxSet(arc,{'stroke-dasharray':`${amount} 1`,opacity:mxClamp(x*3),
        transform:`rotate(${clock>=0 ? 320*clock-90 : -90})`});
      mxSet(arrow,{opacity:1-done});
      mxSet(tick,{opacity:done,'stroke-dasharray':`${done} 1`});
    };
  }
};
/* @end */

/* @part twist-lines */
momentTypes['twist-lines'] = {
  bind: mxLoop, fast: 750, duration: 1500,
  draw({path}) {
    const lines = Array.from({length:11},()=>path('',{'stroke-width':.9,opacity:.68}));
    return x => lines.forEach((node,i)=>{
      const u = 3*(i-5), a = mxTau*x;
      mxSet(node,{d:`M${u*Math.cos(a)} -24L${-u*Math.cos(a-.5)} 24`});
    });
  }
};
/* @end */

/* @part favorite-star */
momentTypes['favorite-star'] = {
  bind: mxToggle,
  draw({path}) {
    const star = path('M0 -19L5 -6L19 -6L8 3L12 16L0 9L-12 16L-8 3L-19 -6L-5 -6Z',{fill:mxInk});
    const rays = Array.from({length:5},()=>path('M0 -24V-30'));
    return x => {
      mxSet(star,{'fill-opacity':x,transform:`rotate(${66*x}) scale(${1+.14*mxPulse(x)})`});
      rays.forEach((node,i)=>mxSet(node,{transform:`rotate(${72*i}) scale(${.7+.55*x})`,opacity:mxPulse(x)}));
    };
  }
};
/* @end */

/* @part dot-ring */
momentTypes['dot-ring'] = {
  bind: mxLoop, fast: 750, duration: 1500,
  draw({dot}) {
    const dots = Array.from({length:16},(_,i)=>dot(22*Math.cos(mxTau*i/16),22*Math.sin(mxTau*i/16),2));
    return x => dots.forEach((node,i)=>{
      const light = (1-(x-i/16+1)%1)**4;
      mxSet(node,{r:1.5+1.6*light,opacity:.28+.72*light});
    });
  }
};
/* @end */

/* @part mute-wave */
momentTypes['mute-wave'] = {
  bind: mxToggle,
  draw({path}) {
    path('M-26 -6h8l12-9v30L-18 6h-8Z');
    const waves = [10,18,26].map(r=>path(`M3 ${-r}a${r} ${r} 0 0 1 0 ${2*r}`));
    const cross = path('M5 -7L19 7M5 7L19 -7');
    return x => {
      waves.forEach((node,i)=>mxSet(node,{opacity:mxClamp((1-x)*2-i*.5)}));
      mxSet(cross,{opacity:x,transform:`translate(12 0) scale(${x}) translate(-12 0)`});
    };
  }
};
/* @end */

/* @part count-stepper */
momentTypes['count-stepper'] = {
  bind: mxStep,
  draw(scene) {
    const {box,ring,path} = scene;
    box(108,38,19,{opacity:.38,'stroke-width':1.6});
    ring(13,{cx:-32,opacity:.74,'stroke-width':1.5});
    ring(13,{cx:32,opacity:.74,'stroke-width':1.5});
    path('M-38 0h12M26 0h12M32 -6V6');
    return mxNumber(scene,0,18);
  }
};
/* @end */

/* @part page-dots */
momentTypes['page-dots'] = {
  bind: mxChoice,
  draw({dot,box}) {
    for (let i = 0; i < 4; i++) dot(26*i-39,0,5,{opacity:.23});
    const bar = box(22,10,5,{fill:mxInk,stroke:'none'});
    return x => {
      const width = 22+10*mxPulse(x%1);
      mxSet(bar,{width,x:26*x-39-width/2});
    };
  }
};
/* @end */

/* @part star-trace */
momentTypes['star-trace'] = {
  bind: mxLoop, fast: 1000, duration: 3000,
  draw({path}) {
    const d = 'M0 -25L7 -9L24 -8L11 4L15 20L0 11L-15 20L-11 4L-24 -8L-7 -9Z';
    const star = path(d,{opacity:.4,'stroke-width':1.2});
    const trail = path(d,{pathLength:100,'stroke-dasharray':'1 2 1 2 1 2 1 2 1 2 1 2 1 83','stroke-width':1.4});
    return x => {
      const transform = `rotate(${18+360*x})`;
      mxSet(star,{transform});
      mxSet(trail,{transform,'stroke-dashoffset':-100*x});
    };
  }
};
/* @end */

/* @part bell-notify */
momentTypes['bell-notify'] = {
  bind: mxToggle,
  draw({path,dot,word}) {
    const bell = path('M-14 11Q-11 9 -11 4V-5a11 11 0 0 1 22 0V4Q11 9 14 11Z');
    const clapper = dot(0,15,2.8);
    const echo = path('M-19 -13q-7 10 0 20M19 -13q7 10 0 20',{'stroke-width':1.4});
    const badge = dot(12,-13,8), count = word('1',12,-13,11);
    count.setAttribute('fill','var(--mx-surface, #171719)');
    return x => {
      const angle = 16*mxPulse(x)*Math.sin(mxTau*x*2);
      mxSet(bell,{transform:`rotate(${angle} 0 -11)`});
      mxSet(clapper,{cx:-angle*.55});
      mxSet(echo,{opacity:mxPulse(x)});
      const p = mxClamp((x-.4)*1.7);
      mxSet(badge,{r:8*p});
      mxSet(count,{opacity:p});
    };
  }
};
/* @end */

/* @part refresh-turn */
momentTypes['refresh-turn'] = {
  bind: mxTask, done: '已刷新', continuous: true,
  draw({path}) {
    const arrow = path('M18 0A18 18 0 1 1 12 -13M12 -23V-13H2');
    const tick = path('M-8 0l5 5 10-10');
    return (x,clock) => {
      const p = Math.max(0,clock)%1, done = mxClamp(x-1);
      mxSet(arrow,{transform:`rotate(${360*p}) scale(${1-.2*mxPulse(p)})`});
      mxSet(tick,{opacity:done});
    };
  }
};
/* @end */

/* @part hinge-lock */
momentTypes['hinge-lock'] = {
  bind: mxToggle,
  draw({path,box}) {
    const shackle = path('M-10 0V-11a10 10 0 0 1 20 0v11');
    box(29,23,5,{y:0});
    path('M0 9v5');
    return x => mxSet(shackle,{transform:`rotate(${-48*x} -10 0)`});
  }
};
/* @end */

/* @part dot-grid */
momentTypes['dot-grid'] = {
  bind: mxLoop, fast: 750, duration: 1500,
  draw({dot}) {
    const grid = Array.from({length:9},(_,i)=>dot((i%3-1)*19,(Math.floor(i/3)-1)*19,5));
    return x => grid.forEach((node,i)=>{
      const wave = Math.cos(mxTau*x-(i%3+Math.floor(i/3))*1.18);
      mxSet(node,{opacity:.59+.41*wave,r:5.7+wave});
    });
  }
};
/* @end */

/* @part add-check */
momentTypes['add-check'] = {
  bind: mxToggle,
  draw({path,ring}) {
    const a = path(''), b = path(''), halo = ring(20,{'stroke-width':1});
    return x => {
      const transform = `rotate(${180*(1-x)})`;
      mxSet(a,{d:`M${-14+2*x} 0L${14-17*x} ${8*x}`,transform});
      mxSet(b,{d:`M${12*x} ${-14+4*x}L${-3*x} ${14-6*x}`,transform});
      mxSet(halo,{r:18+18*x,opacity:.5*mxPulse(x)});
    };
  }
};
/* @end */

/* @part constellation */
momentTypes['constellation'] = {
  bind: mxLoop, fast: 1000, duration: 6000,
  draw({path,dot}) {
    const edges = path('',{opacity:.6,'stroke-width':1});
    const points = [[-18,-17],[14,-17],[17,15],[-13,18],[-4,0]];
    const dots = points.map(()=>dot(0,0,2));
    return x => {
      const pts = points.map(([u,v],i)=>{
        const cx = u+8*Math.sin(mxTau*x*(1+i%2)+i), cy = v+7*Math.cos(mxTau*x+i*2);
        mxSet(dots[i],{cx,cy});
        return [cx,cy];
      });
      mxSet(edges,{d:`M${pts.slice(0,4).join('L')}ZM${pts[0]}L${pts[4]}L${pts[2]}`});
    };
  }
};
/* @end */

/* @part pin-lift */
momentTypes['pin-lift'] = {
  bind: mxToggle,
  draw({path}) {
    const pin = path('M-7 -18H7V-5L11 1H-11L-7 -5ZM0 1V17');
    const line = path('M-13 19H13',{'stroke-width':1.4});
    return x => {
      mxSet(pin,{transform:`translate(0 ${-18*(1-x)-10*mxPulse(x)}) rotate(${-26*(1-x)})`});
      mxSet(line,{opacity:.25+.75*x,transform:`scale(${.5+.5*x} 1)`});
    };
  }
};
/* @end */

/* @part thumb-plus */
momentTypes['thumb-plus'] = {
  bind: mxToggle,
  draw({path,word}) {
    const hand = path('M-16 -3H-9L0 -17Q8 -20 4 -6H13Q19 -6 16 2L12 14H-16ZM-9 -3V14',{fill:mxInk});
    const plus = word('+1',24,0,12);
    return (x,clock,rising) => {
      mxSet(hand,{'fill-opacity':x,transform:`rotate(${-16*mxPulse(x)})`});
      mxSet(plus,{y:-7-21*x,opacity:rising ? mxPulse(x) : 0});
    };
  }
};
/* @end */

/* @part square-trace */
momentTypes['square-trace'] = {
  bind: mxLoop, fast: 750, duration: 1500,
  draw({box}) {
    box(50,50,13,{opacity:.15,'stroke-width':4});
    const trail = box(50,50,13,{pathLength:100,'stroke-width':4,'stroke-dasharray':'20 80'});
    return x => mxSet(trail,{'stroke-dashoffset':-20-100*x});
  }
};
/* @end */

const mxTracks = {
  'orbit-pair': ['loop', 2],
  'stretch-switch': ['toggle', 1.333333, 0.04, 0.7, 0.57],
  'like-burst': ['toggle', 1.714286, 0.14, 0.87, 0.42],
  'play-pause': ['toggle', 1.2, 0.08, 0.68, 0.46],
  'check-mark': ['toggle', 1.5, 0.16, 0.89, 0.39],
  'dash-ring': ['loop', 3],
  'send-arrow': ['task', 2.4, 0.22, 0.65, 1.39, 0.32],
  'segment-glide': ['choice', 1.333333, 0.09, 0.72, 0.49],
  'bookmark-fill': ['toggle', 1.333333, 0.14, 0.81, 0.48],
  'search-expand': ['search', 3, 0.28, 1.18, 0.5],
  'submit-ring': ['task', 2.4, 0.12, 0.55, 1.43, 0.49],
  'menu-cross': ['toggle', 1.333333, 0.1, 0.75, 0.51],
  'copy-roll': ['task', 1.714286, 0.22, 0.58, 1.05, 0.38],
  'track-slider': ['range', 1.714286],
  'sun-moon': ['toggle', 1.2, 0.16, 0.76, 0.36],
  'wire-cube': ['loop', 4],
  'cart-drop': ['task', 1.333333, 0.17, 0.41, 0.77, 0.32],
  'follow-tick': ['toggle', 1.714286, 0.23, 1, 0.32],
  'pendulum': ['loop', 2],
  'download-ring': ['task', 2, 0.13, 0.61, 1.64, 0.26],
  'twist-lines': ['loop', 1.5],
  'favorite-star': ['toggle', 1.5, 0.12, 0.83, 0.45],
  'dot-ring': ['loop', 1.5],
  'mute-wave': ['toggle', 1.2, 0.16, 0.81, 0.4],
  'count-stepper': ['step', 2],
  'page-dots': ['choice', 3],
  'star-trace': ['loop', 3],
  'bell-notify': ['toggle', 1.333333, 0.19, 0.55, 0.42],
  'refresh-turn': ['task', 1, 0.02, 0.09, 0.84, 0.12],
  'hinge-lock': ['toggle', 1.5, 0.05, 0.82, 0.5],
  'dot-grid': ['loop', 1.5],
  'add-check': ['toggle', 1.2, 0.05, 0.68, 0.47],
  'constellation': ['loop', 6],
  'pin-lift': ['toggle', 1.333333, 0.1, 0.75, 0.5],
  'thumb-plus': ['toggle', 1.2, 0.2, 0.69, 0.42],
  'square-trace': ['loop', 1.5]
};

// 展示时钟只写图形，不调用业务函数。每格从各自的相位开始。
function mxSample([kind,period,a,b,d,duration],time) {
  const t = time%period;
  const ramp = (start,duration) => mxEase(mxClamp((t-start)/duration));
  if (kind === 'loop') return [t/period];
  if (kind === 'range') return [.5+.5*Math.cos(mxTau*t/period)];
  if (kind === 'step') return [3+ramp(.21,.23)+ramp(.71,.23)-ramp(1.21,.23)-ramp(1.71,.23)];
  if (kind === 'choice' && !a) return [1.5+1.5*Math.cos(mxTau*(t-.57)/period)];
  if (kind === 'task') {
    if (t < b) return [2*(1-ramp(a,.22))];
    if (t < d) return [ramp(b,Math.min(.6,d-b)),t-b];
    return [1+ramp(d,duration)];
  }
  const x = 1-ramp(a,d)+ramp(b,d);
  return kind === 'search' ? [x,t<a ? 1 : Math.max(0,t-b-.18)] : [x,-1,t>=b];
}

function mountDemo(root,params) {
  const board = root.querySelector('.mx-board');
  const speed = root.querySelector('[data-speed]');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const lifetime = new AbortController();
  const {signal} = lifetime;
  let show = params.has('show'), frame;
  root.querySelector('.mx-tools').hidden = params.has('embed');
  // 模拟结果只在独立演示和画廊中提供。可在请求中按 Esc 取消。
  function simulate(signal) {
    return new Promise((resolve,reject)=>{
      const timer = setTimeout(resolve,show ? 850 : 390);
      signal.addEventListener('abort',()=>{clearTimeout(timer); reject(signal.reason);},{once:true});
    });
  }
  const controls = [...board.querySelectorAll('[data-mx]')].map(el=>{
    const ui = mountMoment(el,{show,run:simulate});
    el.addEventListener('keydown',event=>{
      if (event.key === 'Escape' && el.dataset.state === 'pending') {
        event.preventDefault();
        ui.cancel();
      }
    },{signal});
    return {ui,track:mxTracks[el.dataset.mx]};
  });
  const match = [...board.querySelectorAll('[data-mx]')].find(el=>el.dataset.mx===params.get('part'));
  if (match) {
    const cell = match.closest('.mx-cell');
    cell.setAttribute('data-match','');
    const viewport = root.querySelector('.mx-demo');
    viewport.scrollTop = cell.getBoundingClientRect().top - viewport.getBoundingClientRect().top
      + (cell.clientHeight - viewport.clientHeight)/2;
  }
  function setTempo(next) {
    show = next;
    speed.textContent = next ? '演示节奏' : '实用节奏';
    speed.setAttribute('aria-pressed',String(next));
    controls.forEach(({ui})=>ui.setTempo(next));
  }
  function stop() {
    cancelAnimationFrame(frame);
    if (!board.hasAttribute('data-playing')) return;
    board.removeAttribute('data-playing');
    controls.forEach(({ui})=>ui.restore());
  }
  function replay() {
    stop();
    if (reduced.matches) return;
    board.setAttribute('data-playing','');
    const start = performance.now();
    function render(now) {
      const t = Math.max(0,now-start)/1000;
      if (t >= 12) return stop();
      for (const {ui,track} of controls) ui.preview(...mxSample(track,t));
      frame = requestAnimationFrame(render);
    }
    render(start);
  }
  setTempo(show);
  for (const type of ['pointerdown','keydown','click','focusin','input']) board.addEventListener(type,stop,{capture:true,signal});
  reduced.addEventListener('change',stop,{signal});
  speed.addEventListener('click',()=>setTempo(!show),{signal});
  root.querySelector('[data-replay]').addEventListener('click',replay,{signal});
  if (params.has('replay')) replay();
  return {setTempo,replay,destroy(){
    stop();
    lifetime.abort();
    controls.forEach(({ui})=>ui.destroy());
  }};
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
