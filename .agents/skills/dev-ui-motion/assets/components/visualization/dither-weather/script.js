/* @part weather-scene */
function mountWeatherScene(canvas) {
  const ctx = canvas.getContext('2d');
  const cols = 88, rows = 47, size = cols*rows;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  // 保存当前点阵。切换途中再次操作时，直接从屏幕上的颜色和点径转向新天气。
  const strength = new Float32Array(size), tone = new Uint8Array(size);
  const target = new Float32Array(size), colors = new Uint8Array(size);
  const before = new Float32Array(size), oldColors = new Uint8Array(size);
  const bayer = [0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5];
  const palette = [
    ['#323d51','#4b586b','#788394','#acb6c3','#d2d9e3','#f0f3ff','#fff'],
    ['#683905','#93510a','#c77c11','#ef991a','#ffb02a','#ffd15d','#fff9a9'],
    ['#172c4e','#254267','#305488','#3f6ba8','#5384c6','#75aaf0','#98caff']
  ];
  const clamp = v => Math.max(0,Math.min(1,v));
  const noise = n => { const f = Math.sin(n*46.28+3)*4153.83; return f-Math.floor(f); };
  const grain = Float32Array.from({length:size},(_,i)=>
    (bayer[(i%4)+4*(Math.floor(i/cols)%4)]-7.5)/83 + (noise(i)-.5)*.11);
  function dot(x,y,v,hue=0) {
    const i = y*cols+x;
    if (x<0 || x>=cols || y<0 || y>=rows) return;
    target[i] = clamp(v);
    colors[i] = hue;
  }
  function sun(cx,cy,r,t) {
    for (let y=Math.floor(cy-r);y<=cy+r;y++) {
      for (let x=Math.floor(cx-r);x<=cx+r;x++) {
        const dx = (x-cx)/r, dy = (y-cy)/r;
        const d = dx*dx+dy*dy;
        if (d>1) continue;
        const light = Math.exp(-10*((dx-.23-.05*Math.sin(t*2))**2+(dy+.27)**2));
        dot(x,y,.2+.59*(1-d)+.38*light+.035*Math.sin(x*.8+t*3+y*.5),1);
      }
    }
  }
  function cloud(cx,base,scale,t,shade) {
    const lobes = [[-11,-4.7,6,5.7],[-5.5,-8.2,8.6,8.3],[3.7,-9,9.6,9.6],[10,-5,7.2,6]];
    const drift = .75*Math.sin(2.1*t);
    for (let y=Math.floor(base-20*scale);y<=base;y++) {
      for (let x=Math.floor(cx-19*scale);x<=cx+19*scale;x++) {
        const dx = (x-cx-drift)/scale, dy = (y-base)/scale;
        let edge = -1;
        for (const [u,v,rx,ry] of lobes) edge = Math.max(edge,1-((dx-u)/rx)**2-((dy-v)/ry)**2);
        if (edge<0 && !(Math.abs(dx)<12 && dy>-10)) continue;
        const glow = clamp((-dy-1.4)/13) + Math.abs(dx)*.009 + .07*Math.sin(t*2+dx*.32);
        dot(x,y,.1+shade*glow);
      }
    }
  }
  function rain(t,storm) {
    const count = storm ? 88 : 35;
    const phase = (t+.08)%2.12;
    const flash = storm && ((phase>.61 && phase<.78) || (phase>.84 && phase<1.06));
    for (let i=0;i<count;i++) {
      const x = Math.floor(17+54*noise(i+100));
      const y = Math.floor((noise(i)*27+t*(16+noise(i+10)*17))%27)+21;
      const v = .48+noise(i+39)*.28;
      for (let j=0;j<3;j++) dot(x,y+j,v-.1*j,flash && Math.abs(x-44)<8 ? 1 : 2);
    }
    if (flash) {
      for (let y=9;y<=24;y++) for (let x=34;x<=53;x++) {
        const d = ((x-43.5)/9.7)**2 + ((y-16.5)/8.2)**2;
        if (d<1) dot(x,y,1-.22*d,1);
      }
      for (let y=23;y<46;y++) {
        const x = 44+Math.round(Math.sin(y*.52)+noise(y)*1.4-1);
        dot(x,y,.98,1);
        dot(x-1,y,.81,1);
      }
    }
  }
  function stars(t,n) {
    for (let i=0;i<n;i++) {
      const x = Math.floor(noise(i+50)*88), y = Math.floor(noise(i+11)*39);
      if (target[y*cols+x]<.48) dot(x,y,.6+.21*Math.cos(i+2.5*t));
    }
  }
  function sunset(t) {
    stars(t,5);
    for (let y=11;y<=26;y++) for (let x=20;x<68;x++) {
      const dx = x-43.5;
      if (dx*dx+(y-27)**2<131) dot(x,y,y>21 ? 1 : .72,1);
      else if (y>=23 && Math.abs(dx)<20+(y-23)*1.25) dot(x,y,.21+(y-23)*.075,1);
      else if (((dx+10-Math.sin(t))/8.7)**2+((y-12.5)/1.55)**2<1 ||
               ((dx-13+Math.sin(t))/7.2)**2+((y-17.5)/1.6)**2<1) dot(x,y,.5);
    }
    for (let i=0;i<5;i++) {
      const width = 11-i*1.95, center = 44+1.4*Math.sin(i+t*2);
      for (let x=Math.ceil(center-width);x<center+width;x++) {
        const v = clamp(1-Math.abs(x-center)/width);
        for (let j=0;j<2;j++) dot(x,29+3*i+j,.4+.68*v-.07*i,1);
      }
    }
  }
  function night(t) {
    for (let y=9;y<=36;y++) for (let x=30;x<=57;x++) {
      const r = Math.hypot(x-43.5,y-22.5);
      if (r>13.1) continue;
      const cutout = Math.hypot(x-47,y-21.4);
      if (cutout<8.2) continue;
      dot(x,y,r<10 ? .84+.1*Math.cos(y*.3) : .36-(r-10)*.07);
    }
    stars(t,40);
    const meteor = (t+1.4)%2.65;
    if (meteor<.95) for (let i=0;i<5;i++) {
      dot(Math.round(70-meteor*53)+i,Math.round(9+meteor*19-i*.36),.92-.13*i,1);
    }
  }
  function model(scene,t) {
    target.fill(0);
    switch (scene) {
      case 'cloudy':
        sun(51,18,12.5,t);
        cloud(43,31,1,t,.89);
        break;
      case 'sunny':
        sun(43.5,22.5,16.3+.3*Math.sin(t*3),t);
        break;
      case 'shower':
        sun(33,17,8.4,t);
        for (let x=20;x<65;x++) for (let y=13;y<33;y++) {
          const r = Math.hypot(x-42,y-34);
          if (r>=16.8 && r<22.6) dot(x,y,.68+.16*Math.cos(r*3),r<19 ? 2 : 1);
        }
        cloud(50,23,.89,t,.86);
        rain(t,false);
        break;
      case 'sunset': sunset(t); break;
      case 'storm':
        cloud(44,24,1.09,t,.74);
        rain(t,true);
        break;
      case 'night': night(t); break;
    }
  }
  function paint() {
    const scale = canvas.width/cols;
    ctx.setTransform(scale,0,0,scale,0,0);
    ctx.clearRect(0,0,cols,rows+1);
    const paths = Array.from({length:21},()=>new Path2D());
    for (let i=0;i<size;i++) {
      if (!strength[i]) continue;
      const v = clamp(strength[i]+grain[i]), radius = .08+.33*v;
      if (v<.06) continue;
      const path = paths[tone[i]*7+Math.min(6,Math.floor(v*6.6))];
      const x = i%cols+.5, y = Math.floor(i/cols)+.5;
      path.moveTo(x+radius,y);
      path.arc(x,y,radius,0,Math.PI*2);
    }
    paths.forEach((path,i)=>{
      ctx.fillStyle = palette[Math.floor(i/7)][i%7];
      ctx.fill(path);
    });
  }
  let scene, start, duration, frame, last;
  function render(now) {
    const elapsed = Math.max(0,now-start);
    model(scene,reduced.matches ? 0 : elapsed/1000);
    const progress = duration ? clamp(elapsed/duration) : 1;
    for (let i=0;i<size;i++) {
      const u = clamp((progress-.18-grain[i]*.75)*1.5);
      const p = u*u*(3-2*u);
      const a = before[i]*(1-p), b = target[i]*p;
      tone[i] = a>b ? oldColors[i] : colors[i];
      strength[i] = a+b;
    }
    paint();
    last = now;
  }
  function tick(now) {
    if (reduced.matches) return show(scene,0);
    if (now-last>=32 || now-start<=duration) render(now);
    frame = requestAnimationFrame(tick);
  }
  function show(name,ms=340) {
    if (!['cloudy','sunny','shower','sunset','storm','night'].includes(name)) return;
    cancelAnimationFrame(frame);
    duration = reduced.matches || !scene ? 0 : Math.max(0,ms);
    before.set(strength);
    oldColors.set(tone);
    canvas.dataset.scene = scene = name;
    start = performance.now();
    render(start);
    if (!reduced.matches) frame = requestAnimationFrame(tick);
  }
  function resize() {
    canvas.width = Math.max(1,Math.round(canvas.clientWidth*devicePixelRatio));
    canvas.height = Math.ceil(canvas.width*rows/cols);
    paint();
  }
  const reset = () => show(scene,0);
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  reduced.addEventListener('change',reset);
  resize();
  show('cloudy',0);
  return {
    show,
    destroy() {
      cancelAnimationFrame(frame);
      observer.disconnect();
      reduced.removeEventListener('change',reset);
    }
  };
}
/* @end */

/* @part dot-temperature */
function mountDotTemperature(canvas) {
  // 5 列 × 7 行，每行的五位分别表示五个圆点。
  const glyphs = [
    [14,17,19,21,25,17,14],[4,12,4,4,4,4,14],[14,17,1,2,4,8,31],
    [30,1,1,14,1,1,30],[2,6,10,18,31,2,2],[31,16,16,30,1,1,30],
    [6,8,16,30,17,17,14],[31,1,2,4,8,8,8],[14,17,17,14,17,17,14],
    [14,17,17,15,1,2,12],[6,9,6]
  ];
  const ctx = canvas.getContext('2d'), reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let frame, start, duration, next, previous = new Set();
  const visible = new Set();
  function paint(now) {
    const t = duration ? Math.min(1,(now-start)/duration) : 1;
    const scale = canvas.width/17;
    ctx.setTransform(scale,0,0,scale,0,0);
    ctx.clearRect(0,0,17,9);
    visible.clear();
    for (let i=0;i<119;i++) {
      const lag = (i*37%101)/101;
      if (!(t>=lag*.66 ? next : previous).has(i)) continue;
      visible.add(i);
      const spark = t<1 && Math.abs(t-lag*.66)<.24;
      ctx.fillStyle = spark ? '#ffb135' : '#f6f6f6';
      ctx.beginPath();
      ctx.arc(i%17+.5,Math.floor(i/17)+1,spark ? .32 : .37,0,Math.PI*2);
      ctx.fill();
    }
  }
  function tick(now) {
    if (reduced.matches) duration = 0;
    paint(now);
    if (duration && now-start<duration) frame = requestAnimationFrame(tick);
  }
  function show(value,ms=110) {
    if (!Number.isInteger(value) || value<0 || value>99) return;
    cancelAnimationFrame(frame);
    duration = !next || reduced.matches ? 0 : Math.max(0,ms);
    previous = new Set(visible);
    next = new Set();
    [Math.floor(value/10),value%10,10].forEach((digit,k)=>{
      glyphs[digit].forEach((line,y)=>{
        for (let x=0;x<5;x++) if (line & (16>>x)) next.add(17*y+k*6+x);
      });
    });
    canvas.dataset.value = value;
    start = performance.now();
    tick(start);
  }
  function resize() {
    canvas.width = Math.max(1,Math.round(canvas.clientWidth*devicePixelRatio));
    canvas.height = Math.ceil(canvas.width*8/17);
    if (next) paint(performance.now());
  }
  function settle() {
    if (next) show(Number(canvas.dataset.value),0);
  }
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  reduced.addEventListener('change',settle);
  resize();
  return {
    show,
    destroy() {
      cancelAnimationFrame(frame);
      observer.disconnect();
      reduced.removeEventListener('change',settle);
    }
  };
}
/* @end */

/* @part hourly-weather */
function mountDitherWeather(node,{index=0,unit='C',onChange}={}) {
  const forecast = [
    ['09h','Partly cloudy','cloudy',19,10],
    ['12h','Clear sky','sunny',24,5],
    ['15h','Sun shower','shower',21,30],
    ['18h','Golden sunset','sunset',18,15],
    ['21h','Thunderstorm','storm',15,85],
    ['00h','Clear night','night',12,10]
  ];
  const find = cls => node.querySelector('.dw-'+cls);
  const sky = mountWeatherScene(find('sky'));
  const digits = mountDotTemperature(find('digits'));
  const toggle = find('unit'), hours = find('hours');
  const events = new AbortController(), reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const listen = (el,name,fn) => el.addEventListener(name,fn,{signal:events.signal});
  const valid = i => Number.isInteger(i) && i>=0 && i<forecast.length;
  let selected = valid(index) ? index : 0, fahrenheit = unit==='F', timer;
  const temp = c => fahrenheit ? Math.round(c*1.8+32) : c;
  function stop() {
    clearTimeout(timer);
    node.removeAttribute('data-playing');
  }
  function update(changeScene,reset=false) {
    const [time,name,scene,c,rain] = forecast[selected];
    const unit = fahrenheit ? 'F' : 'C';
    const slow = node.hasAttribute('data-playing') || node.dataset.tempo==='show';
    find('condition').textContent = name+' · '+time;
    find('range').textContent = 'H '+temp(27)+'° · L '+temp(16)+'°';
    find('precip').textContent = rain+'% precip · '+time;
    find('summary').textContent = name+', '+temp(c)+'°'+unit;
    toggle.querySelector('span').textContent = '°'+unit;
    toggle.setAttribute('aria-label',temp(c)+'°'+unit+', switch to '+(fahrenheit?'Celsius':'Fahrenheit'));
    buttons.forEach((button,i)=>{
      const [hour,condition,,degrees] = forecast[i];
      button.setAttribute('aria-pressed',String(i===selected));
      button.setAttribute('aria-label',hour+' '+condition+', '+temp(degrees)+'°'+unit);
      button.lastChild.textContent = temp(degrees)+'°';
    });
    digits.show(temp(c),reset ? 0 : slow ? 145 : 105);
    if (changeScene) sky.show(scene,reset ? 0 : slow ? 470 : 250);
  }
  function select(i,imperial,auto=false) {
    if (!valid(i)) return;
    if (!auto) stop();
    const changed = i!==selected;
    if (!changed && fahrenheit===imperial) return;
    selected = i;
    fahrenheit = imperial;
    update(changed);
    if (!auto) onChange?.({index:selected,unit:fahrenheit?'F':'C'});
  }
  hours.replaceChildren();
  const buttons = forecast.map(([hour,,,c],i)=>{
    const button = document.createElement('button');
    button.type = 'button';
    const label = document.createElement('span'), bar = document.createElement('i');
    label.textContent = hour;
    bar.style.height = (.6+(c-12)*.16)+'cqw';
    button.append(label,bar,document.createTextNode(''));
    hours.append(button);
    listen(button,'click',()=>select(i,fahrenheit));
    listen(button,'keydown',e=>{
      const j = {ArrowLeft:(i+5)%6,ArrowRight:(i+1)%6,Home:0,End:5}[e.key];
      if (!valid(j)) return;
      e.preventDefault();
      buttons[j].focus();
      select(j,fahrenheit);
    });
    return button;
  });
  listen(toggle,'click',()=>select(selected,!fahrenheit));
  listen(find('live'),'click',()=>select(0,fahrenheit));
  listen(node,'keydown',e=>{
    if (e.key==='Escape' && node.hasAttribute('data-playing')) {
      e.preventDefault();
      stop();
    }
  });
  listen(reduced,'change',stop);
  update(true,true);
  return {
    replay() {
      if (onChange) return;
      stop();
      selected = 0;
      fahrenheit = false;
      update(true,true);
      if (reduced.matches) return;
      node.setAttribute('data-playing','');
      const track = [[2270,1],[4270,2],[6060,3],[8060,4],[10655,5],[13910,0],[16005,0,true],[17255,0]];
      const start = performance.now();
      function queue(n) {
        const entry = track[n];
        timer = setTimeout(()=>{
          if (!entry) return stop();
          select(entry[1],!!entry[2],true);
          queue(n+1);
        },(entry?.[0] ?? 19733)+start-performance.now());
      }
      queue(0);
    },
    destroy() {
      stop();
      events.abort();
      digits.destroy();
      sky.destroy();
    }
  };
}
/* @end */

function mountDemo(root, params) {
  const tools = root.querySelector('.dw-tools');
  const speed = tools.querySelector('[data-speed]');
  const play = tools.querySelector('[data-replay]');
  tools.hidden = params.has('embed');
  const node = root.querySelector('.dw-card');
  const demo = mountDitherWeather(node);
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
