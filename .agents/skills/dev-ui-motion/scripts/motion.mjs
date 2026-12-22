import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
export const codeFiles = ['index.html', 'style.css', 'script.js'];
export const slug = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export const prefix = 'const motionCatalog = ';

// 同一片段可以跨文件。外层被选中时，内部片段只输出一次。
export function blocks(source, file) {
  const stack = [], spans = [];
  const rows = source.replaceAll('\r\n', '\n').split('\n');
  rows.forEach((line, index) => {
    const marker = line.trim().match(/^(?:<!--|\/\*) @(part ([\w-]+)|end) (?:-->|\*\/)$/);
    if (!marker) return;
    rows[index] = '';
    if (marker[2]) {
      if (!slug.test(marker[2])) throw Error(file + ' 片段名称无效');
      stack.push({ id: marker[2], start: index });
    } else {
      const part = stack.pop();
      if (!part || !rows.slice(part.start, index).join('').trim()) throw Error(file + ' 空片段或多余的 @end');
      spans.push({ ...part, end: index });
    }
  });
  if (stack.length) throw Error(file + ' 缺少 @end');
  return {
    spans,
    select: wanted => rows.filter((_, i) =>
      spans.some(s => wanted.has(s.id) && i > s.start && i < s.end)).join('\n').trim()
  };
}

export function resolveParts(entry, id, picked = new Set(), visiting = new Set()) {
  if (picked.has(id)) return picked;
  if (visiting.has(id)) throw Error('片段循环依赖 ' + id);
  const part = entry.parts.find(p => p.id === id);
  if (!part) throw Error(entry.id + ' 找不到片段 ' + id);
  visiting.add(id);
  for (const dep of part.needs) resolveParts(entry, dep, picked, visiting);
  visiting.delete(id);
  return picked.add(id);
}

function readCatalog() {
  const js = fs.readFileSync(path.join(root, 'assets/gallery/catalog.js'), 'utf8').trim();
  if (!js.startsWith(prefix) || !js.endsWith(';')) throw Error('目录格式错误');
  return JSON.parse(js.slice(prefix.length, -1));
}

function queryTerms(raw) {
  const cells = [];
  const rest = raw.toLowerCase().trim().replace(/第\s*(\d+)\s*格/g, (_, n) => {
    cells.push('第 ' + n.padStart(2, '0') + ' 格');
    return ' ';
  });
  return { cells, terms: [...cells, ...rest.split(/\s+/).filter(Boolean)] };
}

function entryText(e) {
  return [
    e.id, e.category, e.title, e.group, e.summary, e.tags,
    ...e.parts.flatMap(p => [p.id, p.label, p.usage])
  ].join('\n').toLowerCase();
}

function main([command, ...args]) {
  const entries = readCatalog();
  if (command === 'search' && args.join('').trim()) {
    const { cells, terms } = queryTerms(args.join(' '));
    const matches = entries.filter(e => {
      const text = entryText(e);
      return terms.every(w => text.includes(w));
    });
    for (const e of matches) {
      console.log(e.title + ' · ' + e.id + '\nassets/components/' + e.category + '/' + e.id + '/guide.md');
      const byCell = cells.length ? e.parts.filter(p => cells.every(c => p.usage.toLowerCase().startsWith(c))) : [];
      const exact = e.parts.filter(p => terms.every(w => (p.id + ' ' + p.label + ' ' + p.usage).toLowerCase().includes(w)));
      const parts = byCell.length ? byCell : exact.length ? exact : e.parts.filter(p => terms.some(w => (p.id + ' ' + p.label).toLowerCase().includes(w)));
      for (const p of parts.length ? parts : e.parts) console.log('  ' + p.id + '  ' + p.label);
    }
    if (!matches.length) console.log('无匹配。请缩短关键词或查阅 references/effects.md。');
    return;
  }
  if (command !== 'extract' || args.length !== 2) throw Error('用法 node scripts/motion.mjs search 关键词 或 extract 组件名 片段名');
  const entry = entries.find(e => e.id === args[0]);
  if (!entry || !slug.test(entry.category) || !slug.test(entry.id)) throw Error('未知组件 ' + args[0]);
  const wanted = resolveParts(entry, args[1]);
  const dir = path.join(root, 'assets/components', entry.category, entry.id);
  const output = [entry.title + ' · ' + args[1], entry.adapt];
  for (const part of entry.parts.filter(p => wanted.has(p.id))) output.push(part.id + ' — ' + part.usage);
  const found = new Set();
  for (const file of codeFiles) {
    const section = blocks(fs.readFileSync(path.join(dir, file), 'utf8'), file);
    section.spans.forEach(s => found.add(s.id));
    const code = section.select(wanted);
    if (code) output.push('### ' + file + '\n```' + file.split('.').pop() + '\n' + code + '\n```');
  }
  for (const id of wanted) if (!found.has(id)) throw Error('片段已失效 ' + id);
  console.log(output.join('\n\n'));
}

if (process.argv[1] && fs.realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try { main(process.argv.slice(2)); }
  catch (error) { console.error(error.message); process.exitCode = 1; }
}
