/* @part liquid-pill */
function mountLiquidPill(canvas) {
  const ctx = canvas.getContext('2d');
  // 892 × 208 的内轨。每行依次为进度、主体左右端、半高、尾滴圆心和半径。
  const adjacent = [
    [0,0,456,104,104,0], [.07,0,477,99,102,98], [.14,8,535,96,104,96],
    [.22,16,606,97,112,95], [.30,63,658,99,121,92], [.37,109,684,101,140,89],
    [.45,143,696,103,160,81], [.58,199,693,104,193,68], [.72,224,680,104,239,53],
    [.85,225,674,104,278,42], [1,218,674,104,322,0]
  ];
  const across = [
    [0,0,456,104,104,0], [.06,0,506,99,102,97], [.12,6,652,95,102,94],
    [.18,45,766,94,111,92], [.24,125,856,95,137,89], [.30,223,935,96,179,85],
    [.36,310,978,99,198,83], [.43,381,982,101,236,77], [.49,421,955,103,281,71],
    [.56,446,910,104,337,66], [.62,458,890,104,391,59], [.68,454,876,104,428,51],
    [.75,445,877,104,426,42], [.88,432,894,104,475,30], [1,436,892,104,540,0]
  ];
  function shape(from, to, t) {
    const step = Math.abs(to-from);
    if (!step || t>=1) return [218*to,218*to+456,104,218*to+104,0];
    const keys = step===1 ? adjacent : across;
    const end = keys.findIndex(k => k[0]>t);
    const a = keys[end-1], b = keys[end], u = (t-a[0])/(b[0]-a[0]);
    const [l,r,h,c,s] = a.slice(1).map((v,i) => v+(b[i+1]-v)*u);
    if (from < to) return [218*from+l,218*from+r,h,218*from+c,s];
    const origin = 218*from+456;
    return [origin-r,origin-l,h,origin-c,s];
  }
  let last = shape(0,0,1), start = last;
  // 对圆和圆角矩形的半高平方做平滑并集。间距增大时自然断开为两条轮廓。
  function half(x) {
    const [l,r,h,c,s] = last;
    const body = h*h - Math.max(0,l+h-x,x-r+h)**2;
    if (!s) return body;
    const tail = s*s - (x-c)**2, k = Math.min(6000,s*s*1.6);
    return Math.max(body,tail) + Math.max(0,k-Math.abs(body-tail))**2/(4*k);
  }
  function paint() {
    const scale = canvas.width/922;
    ctx.setTransform(scale,0,0,scale,0,0);
    ctx.clearRect(0,0,922,238);
    ctx.save();
    ctx.translate(15,119);
    ctx.beginPath();
    ctx.roundRect(-5,-109,902,218,109);
    ctx.clip();
    const [l,r] = last;
    const fill = ctx.createLinearGradient(l,0,r,0);
    fill.addColorStop(0,'#f5ffac');
    fill.addColorStop(.56,'#ceff58');
    fill.addColorStop(1,'#dbff99');
    const shine = ctx.createLinearGradient(0,-104,0,104);
    shine.addColorStop(0,'#fffef5d9');
    shine.addColorStop(.26,'#ffffee00');
    shine.addColorStop(.72,'#fcffce00');
    shine.addColorStop(1,'#83c4087d');
    ctx.beginPath();
    let edge = [];
    function close() {
      ctx.lineTo(edge.at(-1)[0]+.85,0);
      for (let i=edge.length-1;i>=0;i--) ctx.lineTo(edge[i][0],edge[i][1]);
      ctx.closePath();
      edge = [];
    }
    for (let x=-6;x<=898;x++) {
      const y = half(x);
      if (y>0) {
        const height = Math.sqrt(y);
        if (!edge.length) ctx.moveTo(x-.85,0);
        ctx.lineTo(x,-height);
        edge.push([x,height]);
      } else if (edge.length) close();
    }
    if (edge.length) close();
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.fillStyle = shine;
    ctx.fill();
    ctx.restore();
  }
  function resize() {
    canvas.width = Math.max(1,Math.round(canvas.clientWidth*devicePixelRatio));
    canvas.height = Math.ceil(canvas.width*238/922);
    paint();
  }
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  resize();
  return {
    begin() { start = last; },
    draw(from,to,progress) {
      const t = Math.max(0,Math.min(1,progress)), target = shape(from,to,t);
      const blend = 1-(1-Math.min(1,t/.36))**3;
      const origin = shape(from,to,0);
      last = target.map((v,i) => v+(start[i]-origin[i])*(1-blend));
      paint();
    },
    covers(x) { return half(x)>0; },
    destroy() { observer.disconnect(); }
  };
}
/* @end */

/* @part fluid-tabs */
function mountFluidTabs(node,{index=0,onChange}={}) {
  const buttons = Array.from(node.querySelectorAll('button'));
  const labels = buttons.map(b=>b.querySelector('span'));
  const icons = buttons.map(b=>b.querySelector('svg'));
  const pill = mountLiquidPill(node.querySelector('.ft-ink'));
  const events = new AbortController(), reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const listen = (el,name,fn) => el.addEventListener(name,fn,{signal:events.signal});
  const valid = i => Number.isInteger(i) && i>=0 && i<3;
  let current = valid(index) ? index : 0;
  let weights = buttons.map((_,i)=>Number(i===current)), words = weights.slice();
  let widths, frame, timer, motion;
  function measure() {
    const unit = node.getBoundingClientRect().width/922;
    if (!unit) return;
    widths = labels.map(span=>span.getBoundingClientRect().width/unit);
    layout();
  }
  function layout() {
    if (!widths) return;
    let left = 0;
    for (const [i,button] of buttons.entries()) {
      const w = 208+248*weights[i], text = Math.min(338,widths[i]), visible = words[i];
      const x = (w-(text+32)*visible)/2;
      button.style.left = (left+15)/9.22+'%';
      button.style.width = w/9.22+'%';
      button.style.color = pill.covers(left+x) ? '#000' : '';
      button.style.setProperty('--rim',1-weights[i]);
      icons[i].style.left = (x-21)/9.22+'cqw';
      const label = labels[i];
      label.style.left = (x+53)/9.22+'cqw';
      label.style.opacity = visible;
      label.style.clipPath = 'inset(0 '+(100*(1-visible))+'% 0 0)';
      label.style.filter = visible>0 && visible<1 ? 'blur('+(1-visible)*.75+'cqw)' : '';
      left += w+10;
    }
  }
  function semantics() {
    buttons.forEach((button,i) => {
      if (i===current) button.setAttribute('aria-current','page');
      else button.removeAttribute('aria-current');
    });
  }
  function settle(i) {
    cancelAnimationFrame(frame);
    motion = null;
    current = i;
    weights = buttons.map((_,j)=>Number(j===i));
    words = weights.slice();
    semantics();
    pill.draw(i,i,1);
    layout();
  }
  function animate(now) {
    if (reduced.matches) { stop(); settle(current); return; }
    const {start,duration,from,initial,captions} = motion;
    const t = Math.min(1,Math.max(0,(now-start)/duration));
    if (t===1) return settle(current);
    const ease = x => {
      const v = Math.max(0,Math.min(1,x));
      return v*v*(3-2*v);
    };
    const p = ease(t/.63);
    weights = initial.map((w,i)=>w+(Number(i===current)-w)*p);
    words = captions.map((w,i)=>i===current ? w+(1-w)*ease((t-.27)/.41) : w*(1-ease(t/.31)));
    pill.draw(from,current,t);
    layout();
    frame = requestAnimationFrame(animate);
  }
  function stop() {
    clearTimeout(timer);
    node.removeAttribute('data-playing');
  }
  function select(i,auto=false) {
    if (!valid(i)) return;
    if (!auto) stop();
    if (i===current) return;
    const from = current, across = Math.abs(i-from)===2;
    const slow = auto || node.dataset.tempo==='show';
    cancelAnimationFrame(frame);
    current = i;
    semantics();
    if (reduced.matches) settle(i);
    else {
      pill.begin();
      motion = {from,start:performance.now(),duration:(across?540:460)*(slow?1:.62),initial:weights,captions:words};
      frame = requestAnimationFrame(animate);
    }
    if (!auto) onChange?.(i);
  }
  buttons.forEach((button,i) => {
    listen(button,'click',()=>select(i));
    listen(button,'keydown',e => {
      if (e.key==='Escape' && (node.hasAttribute('data-playing') || motion)) {
        e.preventDefault();
        stop();
        settle(current);
        return;
      }
      const next = {ArrowLeft:(i+2)%3,ArrowRight:(i+1)%3,Home:0,End:2}[e.key];
      if (!valid(next)) return;
      e.preventDefault();
      buttons[next].focus();
      select(next);
    });
  });
  listen(reduced,'change',()=>{ stop(); settle(current); });
  const observer = new ResizeObserver(measure);
  observer.observe(node);
  settle(current);
  measure();
  return {
    select(i) { select(i); },
    replay() {
      if (onChange) return;
      stop();
      if (reduced.matches) return settle(2);
      settle(0);
      node.setAttribute('data-playing','');
      const track = [[835,1],[2570,2],[4400,0],[6235,2],[8000,1],[9590,0],[11200,1],[12440,2]];
      const start = performance.now();
      function queue(n) {
        const entry = track[n];
        timer = setTimeout(()=>{
          if (!entry) return stop();
          select(entry[1],true);
          queue(n+1);
        },(entry?.[0] ?? 14233)+start-performance.now());
      }
      queue(0);
    },
    destroy() {
      stop();
      cancelAnimationFrame(frame);
      events.abort();
      observer.disconnect();
      pill.destroy();
    }
  };
}
/* @end */

function mountDemo(root, params) {
  const tools = root.querySelector('.ft-tools');
  const speed = tools.querySelector('[data-speed]');
  const play = tools.querySelector('[data-replay]');
  tools.hidden = params.has('embed');
  const node = root.querySelector('.ft-tabs');
  const demo = mountFluidTabs(node);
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
