const by = selector => document.querySelector(selector);
const list = by('#list'), search = by('input'), dialog = by('dialog'), nav = by('nav');
const dialogPreview = by('dialog .preview'), folderCopy = by('aside .copy');
const entries = [...motionCatalog].sort((a, b) => Number(b.parts.length > 1) - Number(a.parts.length > 1));
const searchable = new WeakMap(entries.map(e => [e, [
  e.id, e.category, e.title, e.group, e.summary, e.tags,
  ...e.parts.flatMap(p => [p.id, p.label, p.usage])
].join('\n').toLowerCase()]));
const previews = new Map(), frames = new Map(), pending = new WeakMap(), readyTimers = new WeakMap(), copyTimers = new WeakMap();
let group = '', show = false, copySeq = 0, scheduled = 0;

const folder = e => 'assets/components/' + e.category + '/' + e.id + '/';
const source = e => '../components/' + e.category + '/' + e.id + '/index.html';

function el(tag, text) {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  return node;
}

// 规范化格号保持为完整短语，避免“第 12 格”拆成数字后误命中其他说明里的 128。
function queryTerms(raw = search.value) {
  const cells = [];
  const rest = raw.toLowerCase().trim().replace(/第\s*(\d+)\s*格/g, (_, n) => {
    cells.push('第 ' + n.padStart(2, '0') + ' 格');
    return ' ';
  });
  return { cells, terms: [...cells, ...rest.split(/\s+/).filter(Boolean)] };
}

function preferredPart(entry) {
  const { cells, terms } = queryTerms();
  if (!terms.length) return '';
  if (cells.length) {
    const byCell = entry.parts.find(p => cells.every(c => p.usage.toLowerCase().startsWith(c)));
    if (byCell) return byCell.id;
  }
  return entry.parts.find(p => terms.every(w => (p.id + ' ' + p.label + ' ' + p.usage).toLowerCase().includes(w)))?.id || '';
}

function frameUrl(entry, part = '') {
  const params = new URLSearchParams('embed');
  if (part) params.set('part', part);
  return source(entry) + '?' + params;
}

function clearFrame(box) {
  const prev = frames.get(box);
  if (prev) {
    clearTimeout(readyTimers.get(prev));
    readyTimers.delete(prev);
    pending.delete(prev);
    prev.remove();
    frames.delete(box);
  }
  box.querySelector('.placeholder').textContent = '预览加载中…';
}

function mountFrame(box, entry, part = '') {
  clearFrame(box);
  const frame = el('iframe');
  frame.title = entry.title;
  frame.src = frameUrl(entry, part);
  pending.set(frame, { replay: false, show: null });
  frames.set(box, frame);
  const hint = box.querySelector('.placeholder');
  readyTimers.set(frame, setTimeout(() => {
    if (frames.get(box) === frame && !frame.classList.contains('ready')) {
      hint.textContent = '预览暂不可用，请点击 ↗ 独立打开';
    }
  }, 3500));
  box.append(frame);
}

// 复用已挂载实例，避免重播或切换节奏时销毁文档和已有输入状态；未就绪帧只保留最新节奏与一次重播。
function sendCommand(box, message) {
  const frame = frames.get(box);
  if (!frame) return;
  if (frame.classList.contains('ready')) {
    frame.contentWindow?.postMessage(message, '*');
    return;
  }
  if (message.motion === 'dismiss') return;
  const state = pending.get(frame);
  if (!state) return;
  if (message.motion === 'tempo') state.show = !!message.show;
  else if (message.motion === 'replay') state.replay = true;
}

function dismissCards(except = null) {
  for (const box of previews.keys()) {
    const frame = frames.get(box);
    if (frame?.classList.contains('ready') && frame.contentWindow !== except) {
      frame.contentWindow?.postMessage({ motion: 'dismiss' }, '*');
    }
  }
}

function closeDialog() {
  copySeq += 1;
  clearFrame(dialogPreview);
  if (dialog.open) dialog.close();
}

addEventListener('message', e => {
  if (!e.data || typeof e.data !== 'object') return;
  if (e.data.motion === 'ready') {
    for (const frame of frames.values()) {
      if (frame.contentWindow !== e.source) continue;
      clearTimeout(readyTimers.get(frame));
      readyTimers.delete(frame);
      frame.classList.add('ready');
      const state = pending.get(frame);
      if (state) {
        pending.delete(frame);
        if (state.show !== null) frame.contentWindow?.postMessage({ motion: 'tempo', show: state.show }, '*');
        if (state.replay) frame.contentWindow?.postMessage({ motion: 'replay' }, '*');
      }
      return;
    }
  } else if (e.data.motion === 'focus') {
    for (const box of previews.keys()) {
      if (frames.get(box)?.contentWindow === e.source) {
        dismissCards(e.source);
        return;
      }
    }
  } else if (e.data.motion === 'escape' && dialog.open && frames.get(dialogPreview)?.contentWindow === e.source) {
    closeDialog();
  }
});

// 按本页视口主动挂载首屏及相邻卡片，不依赖外层可见性通知。
function updateVisible() {
  for (const [box, entry] of previews) {
    const { top, bottom } = box.getBoundingClientRect();
    const near = top < innerHeight + 420 && bottom > -420;
    const active = frames.has(box);
    if (near && !active) mountFrame(box, entry, preferredPart(entry));
    else if (!near && active) clearFrame(box);
  }
}

// 仅在分类栏横向溢出时调整自身 scrollLeft，避免触发整页纵向跳转。
function scrollActiveCategory() {
  if (nav.scrollWidth <= nav.clientWidth) return;
  const active = nav.querySelector('[aria-pressed="true"]');
  if (!active) return;
  const navRect = nav.getBoundingClientRect();
  const rect = active.getBoundingClientRect();
  if (rect.left < navRect.left) nav.scrollLeft += rect.left - navRect.left;
  else if (rect.right > navRect.right) nav.scrollLeft += rect.right - navRect.right;
}

function scheduleUpdate() {
  if (scheduled) return;
  scheduled = requestAnimationFrame(() => { scheduled = 0; updateVisible(); });
}

function setCopyStatus(button, text, timeout = 1200) {
  clearTimeout(copyTimers.get(button));
  button.textContent = text;
  if (timeout) {
    copyTimers.set(button, setTimeout(() => {
      button.textContent = '复制';
      copyTimers.delete(button);
    }, timeout));
  }
}

function fallbackCopy(text, code) {
  const host = dialog.open ? dialog : document.body;
  const active = document.activeElement;
  const area = el('textarea');
  area.value = text;
  area.setAttribute('readonly', '');
  area.style.cssText = 'position:fixed;inset:0 auto auto 0;opacity:0;pointer-events:none';
  host.append(area);
  area.focus({ preventScroll: true });
  area.select();
  let ok = false;
  try { ok = document.execCommand('copy'); } catch { ok = false; }
  finally {
    area.remove();
    active?.focus?.({ preventScroll: true });
  }
  if (!ok && code) {
    const selection = getSelection();
    const range = document.createRange();
    range.selectNodeContents(code);
    selection?.removeAllRanges();
    selection?.addRange(range);
  }
  return ok;
}

function copyText(text, button, code) {
  const seq = ++copySeq;
  const alive = () => seq === copySeq && dialog.open && button.isConnected && code.isConnected;
  const finish = ok => {
    if (!alive()) return;
    setCopyStatus(button, ok ? '已复制' : '请手动复制', ok ? 1200 : 2400);
  };
  if (navigator.clipboard?.writeText) {
    navigator.clipboard.writeText(text).then(
      () => finish(true),
      () => { if (alive()) finish(fallbackCopy(text, code)); }
    );
  } else if (alive()) {
    finish(fallbackCopy(text, code));
  }
}

function commandRow(text, label) {
  const row = el('div');
  row.className = 'cmd';
  const code = el('code', text);
  const copy = el('button', '复制');
  copy.type = 'button';
  copy.className = 'copy';
  copy.setAttribute('aria-label', '复制 ' + label + ' 提取命令');
  copy.addEventListener('click', () => copyText(text, copy, code));
  row.append(code, copy);
  return row;
}

function updateTempoButton() {
  const button = by('.tempo');
  button.textContent = show ? '演示节奏' : '实用节奏';
  button.setAttribute('aria-pressed', String(show));
}

function openDetail(entry) {
  dismissCards();
  copySeq += 1;
  show = false;
  clearTimeout(copyTimers.get(folderCopy));
  copyTimers.delete(folderCopy);
  folderCopy.textContent = '复制';
  const part = preferredPart(entry);
  by('#name').textContent = entry.title;
  by('#about').textContent = entry.summary;
  by('#adapt').textContent = entry.adapt;
  by('#folder').textContent = folder(entry);
  const href = source(entry) + (part ? '?part=' + encodeURIComponent(part) : '');
  by('.tools .standalone').href = href;
  const parts = [...entry.parts].sort((a, b) => Number(b.id === part) - Number(a.id === part));
  by('#parts').replaceChildren(...parts.map((p, index) => {
    const item = el('details');
    item.append(el('summary', p.label), el('p', p.usage));
    if (p.needs.length) item.append(el('p', '包含依赖 · ' + p.needs.join('、')));
    item.append(commandRow('node scripts/motion.mjs extract ' + entry.id + ' ' + p.id, p.label.split(' ')[0]));
    item.open = part ? p.id === part : index === 0;
    return item;
  }));
  dialogPreview.style.aspectRatio = entry.ratio;
  updateTempoButton();
  if (!dialog.open) dialog.showModal();
  mountFrame(dialogPreview, entry, part);
  dialog.scrollTop = by('aside').scrollTop = 0;
}

function render() {
  for (const box of previews.keys()) clearFrame(box);
  previews.clear();
  list.replaceChildren();
  for (const button of nav.children) {
    button.setAttribute('aria-pressed', String(button.dataset.group === group));
  }
  const { terms } = queryTerms();
  for (const entry of entries) {
    if (group && group !== entry.group) continue;
    const text = searchable.get(entry);
    if (!terms.every(word => text.includes(word))) continue;
    const card = by('#card').content.firstElementChild.cloneNode(true);
    const view = card.querySelector('.preview');
    const match = preferredPart(entry);
    const href = source(entry) + (match ? '?part=' + encodeURIComponent(match) : '');
    card.querySelector('small').textContent = entry.group;
    card.querySelector('h2').textContent = entry.title;
    const replay = card.querySelector('.replay');
    replay.setAttribute('aria-label', '重播 ' + entry.title);
    replay.addEventListener('click', () => sendCommand(view, { motion: 'replay' }));
    const standalone = card.querySelector('.standalone');
    standalone.href = href;
    standalone.setAttribute('aria-label', '独立打开 ' + entry.title);
    const open = card.querySelector('.open');
    open.setAttribute('aria-label', '查看 ' + entry.title + ' 详情');
    open.addEventListener('click', () => openDetail(entry));
    const tags = entry.parts.filter(p => p.id !== 'shell');
    if (tags.length > 1) {
      const box = card.querySelector('.tags');
      box.hidden = false;
      tags.sort((a, b) => Number(b.id === match) - Number(a.id === match));
      for (const part of tags.slice(0, 6)) {
        const label = part.label.split(' ')[0];
        const tag = el('button', label);
        tag.type = 'button';
        tag.setAttribute('aria-label', '搜索 ' + label);
        tag.addEventListener('click', () => {
          search.value = label;
          group = '';
          render();
          scrollActiveCategory();
          search.focus();
        });
        box.append(tag);
      }
      if (tags.length > 6) {
        const more = el('button', '+' + (tags.length - 6) + ' 更多');
        more.type = 'button';
        more.setAttribute('aria-label', '查看 ' + entry.title + ' 全部片段');
        more.addEventListener('click', () => openDetail(entry));
        box.append(more);
      }
    } else {
      const desc = card.querySelector('.desc');
      desc.textContent = entry.summary;
      desc.hidden = false;
    }
    list.append(card);
    previews.set(view, entry);
  }
  by('#count').textContent = list.children.length + ' 个组件';
  by('#empty').hidden = !!list.children.length;
  updateVisible();
}

for (const name of new Set(['', ...motionCatalog.map(e => e.group)])) {
  const button = el('button', name || '全部');
  button.type = 'button';
  button.dataset.group = name;
  button.addEventListener('click', () => {
    group = name;
    render();
    scrollActiveCategory();
  });
  nav.append(button);
}

by('.tempo').addEventListener('click', () => {
  show = !show;
  updateTempoButton();
  sendCommand(dialogPreview, { motion: 'tempo', show });
});
by('dialog .replay').addEventListener('click', () => sendCommand(dialogPreview, { motion: 'replay' }));
by('.close').addEventListener('click', closeDialog);
folderCopy.addEventListener('click', () => copyText(by('#folder').textContent, folderCopy, by('#folder')));
dialog.addEventListener('close', () => {
  if (!dialog.open) {
    copySeq += 1;
    clearFrame(dialogPreview);
  }
});
by('#empty button').addEventListener('click', () => {
  search.value = '';
  group = '';
  render();
  scrollActiveCategory();
  search.focus();
});
search.addEventListener('input', render);
document.addEventListener('pointerdown', () => dismissCards());
addEventListener('scroll', scheduleUpdate, { passive: true });
addEventListener('resize', () => { scheduleUpdate(); scrollActiveCategory(); });

// Safari 等不支持 closedby="any" 时按主按钮同指针起止坐标关闭弹窗。
if (!('closedBy' in HTMLDialogElement.prototype)) {
  const outside = e => {
    const r = dialog.getBoundingClientRect();
    return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
  };
  let dismissPointer = null;
  dialog.addEventListener('pointerdown', e => {
    dismissPointer = e.button === 0 && outside(e) ? e.pointerId : null;
  });
  dialog.addEventListener('pointerup', e => {
    const ok = dismissPointer === e.pointerId && outside(e);
    dismissPointer = null;
    if (ok) closeDialog();
  });
  dialog.addEventListener('pointercancel', () => { dismissPointer = null; });
  dialog.addEventListener('close', () => { dismissPointer = null; });
}

render();
