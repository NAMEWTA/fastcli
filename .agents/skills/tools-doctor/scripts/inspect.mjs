// 仅读取已确认领域的固定导航和旧位置的文件类型。内容归属与修复由执行者判断。
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const templates = fileURLToPath(new URL('../assets/navigation/', import.meta.url));
const domains = new Set(['dev', 'home', 'ops', 'system', 'tools', 'offices', 'learning']);
const devEntries = ['changes', 'notes', 'deploy', 'archive', 'archive/changes/implemented',
  'archive/changes/rejected', 'project', 'context'];

function probe(root, relative, directory = false) {
  let file = root;
  const parts = relative.split('/');
  try {
    for (const [index, name] of parts.entries()) {
      file = path.join(file, name);
      const stat = fs.lstatSync(file, { throwIfNoEntry: false });
      if (!stat) return { state: 'missing' };
      if (stat.isSymbolicLink()) return { state: 'blocked', file, reason: '链接' };
      if (directory || index < parts.length - 1) {
        if (!stat.isDirectory()) return { state: 'blocked', file, reason: '目录位置被占用' };
      } else if (!stat.isFile() || stat.nlink !== 1) {
        return { state: 'blocked', file, reason: '非普通文件或存在硬链接' };
      }
    }
    return { state: 'present' };
  } catch (error) {
    return { state: 'blocked', file, reason: error.code };
  }
}

function navigation(root, selected) {
  const entries = [];
  const directories = ['', ...selected];
  if (selected.has('dev')) directories.push(...devEntries.map(name => 'dev/' + name));
  for (const directory of directories) {
    const template = (directory || 'skills-hub') + '.md';
    if (probe(templates, template).state !== 'present') throw new Error('导航模板缺失或不安全 ' + template);
    const expected = fs.readFileSync(path.join(templates, template));
    const relative = path.posix.join('.agents/skills-hub', directory, 'AGENTS.md');
    const info = probe(root, relative);
    if (info.state === 'present') {
      try {
        const actual = fs.readFileSync(path.join(root, relative));
        if (!actual.equals(expected)) info.state = directory === 'home' ? 'user' : 'different';
      } catch (error) {
        info.state = 'blocked';
        info.reason = error.code;
      }
    }
    entries.push({ directory, path: relative, template, ...info });
  }
  return entries;
}

function inspect(root, requested) {
  if (!root || !path.isAbsolute(root) || !fs.lstatSync(root).isDirectory() ||
      requested.some(domain => !domains.has(domain))) {
    throw new Error('用法: node inspect.mjs <项目根绝对路径> [dev home ops system tools offices learning]');
  }
  const previous = [];
  for (const base of ['.agents', 'temp']) {
    for (const domain of ['dev', 'home', 'ops', 'system']) {
      const relative = base + '/' + domain;
      const info = probe(root, relative, true);
      if (info.state !== 'missing') previous.push({ path: relative, ...info });
    }
    for (const name of ['herdr', 'herdr-core']) {
      const relative = base + '/skills-hub/system/' + name;
      const info = probe(root, relative, true);
      if (info.state !== 'missing') previous.push({ path: relative, ...info });
    }
  }
  return { root: fs.realpathSync(root), navigation: navigation(root, new Set(requested)), previous };
}

try {
  console.log(JSON.stringify(inspect(process.argv[2], process.argv.slice(3)), null, 2));
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
