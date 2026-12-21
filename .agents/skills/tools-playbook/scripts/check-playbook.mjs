#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { parseArgs } from 'node:util';
import { compare } from './comparison.mjs';
import { lines, section } from './markdown.mjs';

const result = {
  format: 'playbook-check/1', comparison: { status: 'not-requested' },
  pending: [], errors: [], missing: [], conditional: [], skills: [], documents: [], changed: false, disabled: false,
};
function requireValue(condition, message) {
  if (!condition) throw new Error(message);
}
const validId = id => /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id) &&
  !/^(?:con|prn|aux|nul|com\d|lpt\d)$/.test(id);
const inside = (root, file) => {
  const rel = path.relative(root, file);
  return !path.isAbsolute(rel) && rel !== '..' && !rel.startsWith('..' + path.sep);
};

// 不解引用中途的目录联接。相对位置总是相对于明确的根或声明它的文档。
function resolve(base, input) {
  const local = process.platform === 'win32' ? input.replace(/^[a-z]:[\\/]/i, '') : input;
  requireValue(input && !/^[\\/]{2}/.test(input) && !local.includes(':'), '需要本地文件路径 ' + input);
  const full = path.resolve(base, input);
  requireValue(!/^[\\/]{2}/.test(full), '不读取网络路径 ' + input);
  return full;
}

function inspect(file, optional = false) {
  let current = path.parse(file).root;
  for (const part of file.slice(current.length).split(path.sep).filter(Boolean)) {
    current = path.join(current, part);
    const stat = fs.lstatSync(current, { throwIfNoEntry: false });
    if (!stat && optional) return;
    requireValue(stat, '路径不存在 ' + current);
    requireValue(!stat.isSymbolicLink(), '拒绝通过链接读取 ' + current);
    if (current !== file) requireValue(stat.isDirectory(), '需要目录 ' + current);
  }
  return fs.statSync(file);
}

function read(file) {
  requireValue(inspect(file).isFile(), '需要普通文件 ' + file);
  const bytes = fs.readFileSync(file);
  return { text: new TextDecoder('utf-8', { fatal: true }).decode(bytes), bytes };
}

function table(rows, header) {
  const entries = [];
  const width = header.split('|').length;
  let hasHeader = false, hasSeparator = false;
  for (const { line, n } of rows) {
    if (!line.startsWith('|')) continue;
    const cells = line.slice(1, -1).split('|').map(s => s.trim());
    if (!hasHeader) {
      requireValue(line.endsWith('|') && cells.join('|') === header, '第 ' + n + ' 行缺少表头 ' + header);
      hasHeader = true;
      continue;
    }
    requireValue(line.endsWith('|') && cells.length === width && cells.every(Boolean),
      '第 ' + n + ' 行表格缺项或格式错误');
    if (!hasSeparator) {
      requireValue(cells.every(s => /^:?-+:?$/.test(s)), '第 ' + n + ' 行缺少表头分隔行 ' + header);
      hasSeparator = true;
      continue;
    }
    requireValue(cells.join('|') !== header, '第 ' + n + ' 行重复表头 ' + header);
    entries.push({ cells, n });
  }
  requireValue(hasHeader && hasSeparator, '缺少完整表头 ' + header);
  return entries;
}

function indexEntries(index) {
  const ids = new Set();
  return table(lines(read(index).text, index), 'ID|名称|适用场景|相对路径|状态').map(({ cells, n }) => {
    const [id, name, , relative, status] = cells;
    const where = index + ':' + n + ' ' + id;
    requireValue(!ids.has(id.toLowerCase()), where + ' 索引 ID 冲突');
    ids.add(id.toLowerCase());
    requireValue(validId(id) && id !== 'agents' && relative === id + '.md' && ['启用', '停用'].includes(status),
      where + ' 索引 ID、路径或状态无效');
    return { id, name, status, file: path.join(path.dirname(index), relative) };
  });
}

function select(root, args) {
  const dir = path.join(root, '.agents/skills-hub/tools/playbooks');
  const index = args.index ? resolve(root, args.index) : path.join(dir, 'AGENTS.md');
  requireValue(index === path.join(dir, 'AGENTS.md'), '索引应位于 ' + dir + '/AGENTS.md');
  const selected = args.file && resolve(root, args.file);
  if (selected && path.relative(path.dirname(selected), dir)) return { file: selected };
  const exists = inspect(index, true);
  if (!exists && selected && !args.index) return { file: selected };
  requireValue(exists, '缺少索引 ' + index);
  const entries = indexEntries(index);
  if (selected) return { file: selected, entries, entry: entries.find(row => !path.relative(row.file, selected)) };
  const exact = entries.find(row => row.id === args.select);
  const matches = exact ? [exact] : entries.filter(row => row.name === args.select);
  requireValue(matches.length, '没有精确匹配的剧本 ' + args.select);
  requireValue(matches.length === 1, '名称不唯一 ' + matches.map(m => m.id).join('、'));
  return { file: matches[0].file, entry: matches[0] };
}

// 一次检查内只读同一文件一次。按引用链展开，保留不同入口和条件。
function checkReferences(rows, text, root, file, args) {
  const library = path.join(root, '.agents/skills-hub/tools/playbooks');
  const common = path.join(library, 'common');
  const skills = resolve(root, args.skills || '.agents/skills');
  const allowed = [root, ...(args.allow || []).map(input => resolve(root, input))];
  const active = new Set();
  const cache = new Map();
  const location = target => inside(root, target)
    ? path.relative(root, target).split(path.sep).join('/') : target;
  result.definition = location(file);

  function load(ref) {
    try {
      if (!cache.has(ref.path)) {
        const { text, bytes } = read(ref.path);
        cache.set(ref.path, { text, digest: digest(bytes) });
      }
      const data = cache.get(ref.path);
      if (ref.kind === 'skill') {
        const front = data.text.match(/^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/);
        requireValue(front && front[1].split(/\r?\n/).some(l => l.trim() === 'name: ' + ref.name),
          '入口名称与声明不符 ' + ref.name);
      }
      ref.digest = data.digest;
      (ref.kind === 'skill' ? result.skills : result.documents).push(ref);
      return data;
    } catch (error) {
      (ref.conditional ? result.conditional : result.missing).push({ ...ref, reason: error.message });
    }
  }

  function visit(source, all, content, chain = []) {
    requireValue(!active.has(source), '通用规则循环 ' + [...active, source].join(' → '));
    active.add(source);
    for (const { line, n } of content) {
      const where = source + ':' + n;
      const at = { source, from: location(source), line: n, chain };
      const pending = reason => result.pending.push({ ...at, reason });
      function reference(kind, name, target, condition) {
        const declaredConditional = Boolean(condition);
        const conditional = declaredConditional || Boolean(chain.at(-1)?.conditional);
        return { ...at, kind, name, path: target, relative: location(target), declaredConditional, conditional };
      }
      const prose = line.replace(/`[^`]*`/g, ' ');
      requireValue(!/(?:^|[，。；、\s])(?:执行|调用|启动|运行)(?:另一份|其他|子)?剧本\s*[“「`《]/.test(line),
        where + ' 禁止嵌套执行剧本');
      if (/(?:若|如果|当.+时|仅在|按需)/.test(prose)) pending('结合本次输入核实本行条件');
      for (const match of line.matchAll(/(按需)?(使用技能|调用技能|调用|使用)\s*`([^`]+)`/g)) {
        const [, condition, verb, name] = match;
        if (verb === '使用') {
          if (validId(name) && name.includes('-')) pending('未计作技能。若要点名，请改写为“使用技能 `' + name + '`”');
          continue;
        }
        if (verb === '调用' && (!validId(name) || !name.includes('-'))) continue;
        requireValue(validId(name), where + ' 技能名称无效 ' + name);
        requireValue(name !== 'tools-playbook', where + ' 禁止自调用');
        load(reference('skill', name, path.join(skills, name, 'SKILL.md'), condition));
      }
      for (const match of prose.matchAll(/(按需(?:参考|阅读|参照)\s*)?\[([^\]]*)\]\(([^)]*)\)/g)) {
        const [, condition, name, href] = match;
        if (/^(?:https?:|mailto:)/i.test(href)) {
          pending('未访问外部链接 ' + name);
          continue;
        }
        const hash = href.indexOf('#');
        const relative = decodeURIComponent(hash < 0 ? href : href.slice(0, hash));
        const fragment = hash < 0 ? undefined : decodeURIComponent(href.slice(hash + 1));
        if (!relative && fragment !== undefined) {
          section(all, fragment, where, true);
          continue;
        }
        requireValue(relative && !path.isAbsolute(relative) && !relative.includes('\\'),
          where + ' 文档需使用相对路径 ' + href);
        const target = resolve(path.dirname(source), relative);
        requireValue(allowed.some(base => inside(base, target)), where + ' 文档越界 ' + href);
        const rule = inside(common, target);
        requireValue(target !== file && (!inside(library, target) || rule),
          where + ' 禁止嵌套剧本 ' + href);
        if (rule) requireValue(path.extname(target) === '.md' && path.basename(target) !== 'AGENTS.md',
          where + ' 请直接引用通用规则 ' + href);
        const ref = reference(rule ? 'rule' : 'document', name, target, condition);
        ref.fragment = fragment;
        const doc = load(ref);
        if (!doc || (!rule && fragment === undefined)) continue;
        if (!rule && !/\.md$/i.test(target)) {
          pending('非 Markdown 文档片段待人工核实 ' + href);
          continue;
        }
        doc.rows ??= lines(doc.text, target);
        const docRows = doc.rows;
        const scope = section(docRows, fragment, where + ' → ' + target, true);
        if (fragment !== undefined) ref.scopeDigest = scopeDigest(doc.text, docRows, scope);
        if (rule) {
          requireValue(scope.some(row => !row.level), where + ' 通用规则为空 ' + href);
          const { from, line, relative, conditional, declaredConditional } = ref;
          visit(target, docRows, scope, [...chain, { from, line, relative, fragment, conditional, declaredConditional }]);
        }
      }
    }
    active.delete(source);
  }
  const scope = section(rows, args.section, file);
  result.section = args.section ?? null;
  result.scopeDigest = args.section ? scopeDigest(text, rows, scope) : result.digest;
  visit(file, rows, scope);
}

const digest = bytes => createHash('sha256').update(bytes).digest('hex');

// 按标题边界保留选中部分的原文，包括缩进、围栏和注释。忽略其他小节造成的行号移动。
function scopeDigest(text, rows, scope) {
  const selected = new Set(scope);
  const headings = new Map(rows.filter(row => row.level).map(row => [row.n, selected.has(row)]));
  let include = true;
  return digest(text.split('\n').filter((_, index) => {
    if (headings.has(index + 1)) include = headings.get(index + 1);
    return include;
  }).join('\n'));
}

function check(args) {
  requireValue(args.project && (args.file || args.select), '需要 --project 以及 --file 或 --select');
  const root = resolve(process.cwd(), args.project);
  const project = inspect(root);
  requireValue(project.isDirectory(), '项目根应为目录');
  if (args.repository !== undefined) requireValue(args.repository.trim(), '仓库标识不能为空');
  const local = ['local', root, project.dev, project.ino];
  result.project = digest(JSON.stringify(args.repository ? ['repository', args.repository.trim()] : local));
  const { file, entry, entries } = select(root, args);
  result.file = file;
  requireValue(path.extname(file) === '.md' && path.basename(file) !== 'AGENTS.md', '需要普通剧本 MD');
  const { bytes, text } = read(file);
  result.digest = digest(bytes);
  if (args.digest !== undefined) {
    requireValue(/^[0-9a-f]{64}$/i.test(args.digest), '请提供 SHA-256 十六进制摘要');
    result.changed = result.digest !== args.digest.toLowerCase();
  }
  const rows = lines(text, file);
  const library = path.join(root, '.agents/skills-hub/tools/playbooks');
  requireValue(!inside(path.join(library, 'common'), file), '通用规则不能作为剧本执行');
  const name = rows[0]?.line.match(/^#\s+(.+)$/)?.[1];
  requireValue(name && rows.slice(1).some(({ line }) => !line.startsWith('#') && line !== '**已停用**'),
    '需要一级标题和剧本正文');
  result.id = path.basename(file, '.md');
  if (inside(library, file)) {
    requireValue(path.dirname(file) === library && validId(result.id) && result.id !== 'agents',
      '正式剧本文件名无效 ' + result.id);
  }
  if (entry) {
    requireValue(entry.id === result.id && entry.name === name, '索引和正文身份不一致 ' + entry.id);
  } else {
    requireValue(!entries?.some(item => item.id === result.id.toLowerCase()), '与索引中的 ID 冲突 ' + result.id);
  }
  result.disabled = entry?.status === '停用' || rows.some(({ line }) => line === '**已停用**');
  if (args.compare !== undefined) result.comparison = { status: 'incomparable' };
  checkReferences(rows, text, root, file, args);
  if (args.compare !== undefined) {
    const baseline = read(resolve(root, args.compare));
    result.comparison = compare(result, JSON.parse(baseline.text));
  }
}

try {
  const options = Object.fromEntries(['project', 'file', 'select', 'skills', 'digest', 'index', 'section', 'repository', 'compare']
    .map(key => [key, { type: 'string' }]));
  options.allow = { type: 'string', multiple: true };
  check(parseArgs({ options }).values);
} catch (error) {
  result.errors.push(error.message);
}
result.summary = {
  skillReferences: [...result.skills, ...result.missing, ...result.conditional].filter(r => r.kind === 'skill').length,
  distinctSkills: new Set(result.skills.map(r => r.relative)).size,
  requiredMissing: result.missing.length,
  conditionalMissing: result.conditional.length,
  pending: result.pending.length,
  executed: false,
};
console.log(JSON.stringify(result, null, 2));
const review = ['review', 'incomparable'].includes(result.comparison.status);
process.exitCode = result.errors.length ? 1 : result.disabled || result.changed || result.missing.length || review ? 2 : 0;
