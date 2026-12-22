import path from 'node:path';

export const earlyRoot = path.posix.join('.agents','wtadev');
const roots = [];
for (const prefix of ['.agents', 'temp']) {
  for (const kind of ['herdr-core', 'herdr']) {
    for (const parent of ['system', 'skills-hub/system']) {
      roots.push([prefix + '/' + parent + '/' + kind, prefix + '/skills-hub/tools/' + kind]);
    }
  }
  for (const domain of ['dev', 'home', 'ops', 'system']) {
    roots.push([prefix + '/' + domain, prefix + '/skills-hub/' + domain]);
  }
}
for (const name of ['changes', 'archive', 'notes', 'context', 'deploy', 'project']) {
  roots.push([earlyRoot + '/' + name, '.agents/skills-hub/dev/' + name]);
}
roots.push([earlyRoot + '/system', '.agents/skills-hub/system']);
export const oldRoots = roots;
export const belongs = (file, root) => file === root || file.startsWith(root + '/');

// 两个包都有 scripts/doctor.mjs，只有旧脚本是只读的。只认发布包的确切目标。
const homeTargets = new Map();
const tools = '.agents/skills/tools-doctor';
for (const root of ['.agents/skills/home-doctor', '.claude/skills/home-doctor']) {
  homeTargets.set(root + '/scripts/doctor.mjs', tools + '/scripts/home.mjs');
  homeTargets.set(root + '/references/diagnosis.md', tools + '/references/home.md');
  homeTargets.set(root + '/SKILL.md', tools + '/references/home.md');
  homeTargets.set(root, tools);
}

export function rewrite(text, before, after, mappings, exists, missing, home) {
  if (home === 'protected') home = undefined;
  const posix = path.posix;
  const md = /\.mdx?$/i.test(before);
  const map = (file, directory = false) => {
    if (home) {
      const target = homeTargets.get(file.replace(/\/$/,''));
      // 只迁移说明中的独立目录。脚本可能在别处拼接旧文件名。
      if (target === tools) return directory ? target + (file.endsWith('/') ? '/' : '') : file;
      if (target && !file.endsWith('/')) return target;
    }
    const match = mappings.find(([from]) => belongs(file, from));
    return match ? match[1] + file.slice(match[0].length) : file;
  };
  // 按迁移前后位置重算链接，保留 URL 和锚点。
  function relative(value, markdown) {
    if (/^(?:[a-z]+:|\/|#)/i.test(value)) return value;
    const [,raw,tail] = /^([^?#]*)(.*)$/.exec(value);
    let decoded;
    try { decoded = markdown ? decodeURIComponent(raw) : raw; } catch { return value; }
    const source = posix.normalize(posix.join(posix.dirname(before), decoded.replaceAll('\\','/'))).replace(/\/$/, '');
    if (source === '..' || source.startsWith('../')) return value;
    const target = map(source,markdown);
    if (mappings.some(([from,to]) => from === to && belongs(source,from))) return value;
    if (target === source && before === after) return value;
    if (target === '..' || !target || !exists(target)) {
      if (target !== source) missing.add(before + ' → ' + value);
      return value;
    }
    let result = posix.relative(posix.dirname(after), target) || '.';
    if (decoded.startsWith('./') && !result.startsWith('.')) result = './' + result;
    if (raw.endsWith('/')) result += '/';
    if (markdown) result = result.split('/').map(part => encodeURIComponent(part).replaceAll('(', '%28').replaceAll(')', '%29')).join('/');
    else if (raw.includes('\\')) result = result.replaceAll('/','\\');
    return result + tail;
  }
  const literal = /(^|[\s"'~\x60(=])(\.[\\/])?((?:\.agents|\.claude|temp)[\\/][a-zA-Z0-9._\\/-]+)/g;
  return text.replace(/(?:^ *\x60{3}[\s\S]*?^ *\x60{3}[^\n]*|\]\([^\n)]*\)|(?:href|src)=["'][^"'\n]+["']|[^\n]+?)(?=\n|$)/gm, line => {
    const fenced = md && line.trimStart().startsWith('\x60\x60\x60');
    if (fenced && !home) return line;
    if (home && md && !fenced) {
      // 只迁明确调用和原样发布的 Home 导航，叙述中的旧名称交项目核实。
      line = line.replace(/(^\s*|\x60)([$/]?)home-doctor(?=\x60|\s*$)/g,'$1$2tools-doctor 只检查 Home');
      if (home === 'template') line = line.replace(/home-doctor(?= (?:只读)?诊断|；只读检查)/,'tools-doctor 只检查 Home');
    }
    const next = line.replace(/(\]\(|(?:href|src)=["'])([^"'\s)]+)|(["'\x60])((?:\.\.[\\/])+[^"'\x60\n]+)\3|(^|[\s"'~\x60(=])((?:\.\.[\\/])+[a-zA-Z0-9._\\/-]+)|(?:^|[\s"'~\x60(=])(?:\.[\\/])?(?:\.agents|\.claude|temp)[\\/][a-zA-Z0-9._\\/-]+/g,
      (whole, start, value, quote, rel, lead, unquoted) => {
        if (fenced && (!whole.includes('home-doctor') || !whole.includes('doctor.mjs'))) return whole;
        if (unquoted) return home && unquoted.includes('home-doctor') ? lead + relative(unquoted,false) : whole;
        if (start) return start + relative(value, true);
        if (quote) return quote + relative(rel, false) + quote;
        return whole.replace(literal, (original, prefix, dot, file) => {
          const normalized = file.replaceAll('\\','/');
          const directory = md && !fenced && (line.trim() === original.trim() ||
            (prefix === '\x60' && line.includes(original + '\x60')));
          const target = map(normalized,directory);
          if (target === normalized) return original;
          return prefix + (dot ?? '') + (file.includes('\\') ? target.replaceAll('/','\\') : target);
        });
      });
    if (!home || next === line) return next;
    if (md && !fenced) return next.replace(/\[home-doctor\](?=\((?:[^)\n]*\/)?tools-doctor\/(?:references\/home\.md|scripts\/home\.mjs)(?:[?#][^)]*)?\))/g,
      '[tools-doctor 只检查 Home]');
    return next;
  });
}
