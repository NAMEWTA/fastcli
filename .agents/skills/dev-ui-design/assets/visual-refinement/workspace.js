'use strict';

// 四步共用一份数据和行为。前两步只比较布局，第三步改视觉，最后调整产品用词。
const find = selector => document.querySelector(selector);
const root = document.documentElement;
const draft = find('#draft');
const send = find('#send');
const lessons = {
  1: '先找出目录里还没解决的批注。哪些亮色表示所在位置，哪些可以点？',
  2: '保持颜色和文字。让文件名与数量各自对齐，把作者、页码和正文排成一组。',
  3: '保留布局。用侧边线标出当前文件，弱化重复按钮，只突出发送。再试深色。',
  4: '把“完成”说清为“标为已解决”。看待处理数怎样变化，再撤销并核对原位置。'
};
const files = [
  { name: '封面', range: '封面', notes: [
    { author: '林乔', page: '书脊', body: '书名向上移两毫米，避开底部的装订线。' }
  ] },
  { name: '目录', range: '第 2–3 页', notes: [
    { author: '许澄', page: '第 2 页', body: '“河岸步道”的起始页应为 18，目录上仍是 16。' },
    { author: '林乔', page: '第 3 页', body: '请把摄影师周岚的署名补在《晨雾》下方。' },
    { author: '陆辛', page: '第 3 页', body: '第二章的标题已和内页核对过。', done: true }
  ] },
  { name: '城市漫游', range: '第 4–17 页', notes: [
    { author: '陆辛', page: '第 6 页', body: '地图已换成带有比例尺的版本。', done: true }
  ] },
  { name: '河岸步道', range: '第 18–31 页', notes: [
    { author: '许澄', page: '第 21 页', body: '跨页照片的船头正好在中缝，请把裁切框向左移。' }
  ] }
].map(file => ({ ...file, draft: '', edit: 0, pending: false, feedback: '', error: false }));
let current = files[1];
let composing = false;

function announce(file, text, error = false) {
  file.feedback = text;
  file.error = error;
  if (file === current) {
    find('#feedback').textContent = text;
    find('#feedback').classList.toggle('error', error);
  }
}

function renderCounts() {
  for (const file of files) {
    const count = file.notes.filter(note => !note.done).length;
    file.button.setAttribute('aria-pressed', String(file === current));
    file.button.setAttribute('aria-label', file.name + '，待处理 ' + count + ' 条');
    file.button.querySelector('.count').textContent = count;
    if (file === current) {
      find('#summary').textContent = '共 ' + file.notes.length + ' 条批注，' + count + ' 条待处理';
    }
  }
}

function renderNote(row, note) {
  const explicit = root.dataset.step === '4';
  row.querySelector('.author').textContent = note.author;
  row.querySelector('.page').textContent = note.page;
  row.querySelector('.body').textContent = note.body;
  row.querySelector('.state').textContent = note.done ? '已解决' : '待处理';
  const action = row.querySelector('.resolve');
  action.textContent = note.done ? (explicit ? '撤销解决' : '撤销') : (explicit ? '标为已解决' : '完成');
  action.setAttribute('aria-label', action.textContent + '，' + note.author + '，' + note.page + '，' + note.body);
}

function createNoteRow(note) {
  const row = find('#message').content.firstElementChild.cloneNode(true);
  renderNote(row, note);
  row.querySelector('.resolve').addEventListener('click', () => {
    note.done = !note.done;
    renderNote(row, note);
    renderCounts();
    // 发送失败的恢复提示属于编辑框，解决批注时保留。
    if (!current.pending && !current.error) {
      announce(current, note.done ? '已解决，可在原处撤销。' : '已恢复为待处理。');
    }
  });
  return row;
}

function renderComposer() {
  const explicit = root.dataset.step === '4';
  find('#label').textContent = explicit ? '添加批注' : '输入内容';
  send.textContent = current.pending ? '发送中…' : (explicit ? '发送批注' : '提交');
  send.setAttribute('aria-disabled', String(current.pending));
  announce(current, current.feedback, current.error);
}

function select(file) {
  current = file;
  find('#title').textContent = file.name + '.pdf';
  find('#messages').replaceChildren(...file.notes.map(createNoteRow));
  draft.value = file.draft;
  renderCounts();
  renderComposer();
}

files.forEach((file, index) => {
  const button = find('#file-row').content.firstElementChild.cloneNode(true);
  button.querySelector('.file-name').textContent = file.name;
  button.querySelector('.cover').dataset.cover = index;
  button.addEventListener('click', () => { if (file !== current) select(file); });
  file.button = button;
  find('#files').append(button);
});

function setStep() {
  root.dataset.step = find('input[name="step"]:checked').value;
  find('#lesson').textContent = lessons[root.dataset.step];
  const rows = find('#messages').children;
  current.notes.forEach((note, index) => renderNote(rows[index], note));
  renderComposer();
}

draft.addEventListener('compositionstart', () => { composing = true; });
draft.addEventListener('compositionend', () => { composing = false; });
draft.addEventListener('input', () => {
  current.draft = draft.value;
  current.edit++;
  if (!current.pending && !current.error) announce(current, '');
});

find('#publish').addEventListener('submit', event => {
  event.preventDefault();
  if (composing || current.pending) return;
  const file = current;
  const sentAtEdit = file.edit;
  const text = file.draft.trim();
  if (!text) {
    announce(file, '请先写下要修改的内容。', true);
    draft.focus();
    return;
  }
  const failed = find('#fail').checked;
  find('#fail').checked = false;
  file.pending = true;
  announce(file, '正在发送到' + file.name + '。');
  renderComposer();
  window.setTimeout(() => {
    file.pending = false;
    if (failed) {
      announce(file, '模拟断网，发送失败。检查草稿后重试。', true);
    } else {
      const note = { author: '我', page: file.range, body: text };
      file.notes.unshift(note);
      if (file === current) find('#messages').prepend(createNoteRow(note));
      if (file.edit === sentAtEdit && !(file === current && composing)) {
        file.draft = '';
        if (file === current) draft.value = '';
      }
      announce(file, '已发到' + file.name + '。' + (file.draft ? '当前草稿未发送。' : ''));
      renderCounts();
    }
    if (file === current) renderComposer();
  }, 850);
});

document.querySelectorAll('input[name="step"]').forEach(input => input.addEventListener('change', setStep));
find('#dark').addEventListener('change', event => { root.dataset.theme = event.target.checked ? 'dark' : 'light'; });
find('#reset').addEventListener('click', () => location.reload());
select(current);
setStep();
