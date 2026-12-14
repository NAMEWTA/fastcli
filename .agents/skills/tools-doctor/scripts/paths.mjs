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

export function rewrite(text, before, after, mappings, exists, missing) {
  const posix = path.posix;
  const map = file => {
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
    const target = map(source);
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
  const md = /\.mdx?$/i.test(before);
  const literal = /(^|[\s"'~\x60(=])(\.\/)?((?:\.agents|temp)[\\/][a-zA-Z0-9._\\/-]+)/g;
  return text.replace(/(?:^ *\x60{3}[\s\S]*?^ *\x60{3}[^\n]*|\]\([^\n)]*\)|(?:href|src)=["'][^"'\n]+["']|[^\n]+?)(?=\n|$)/gm, line => {
    if (md && line.trimStart().startsWith('\x60\x60\x60')) return line;
    return line.replace(/(\]\(|(?:href|src)=["'])([^"'\s)]+)|(["'\x60])((?:\.\.[\\/])+[^"'\x60\n]+)\3|(?:^|[\s"'~\x60(=])(?:\.\/)?(?:\.agents|temp)[\\/][a-zA-Z0-9._\\/-]+/g,
      (whole, start, value, quote, rel) => {
        if (start) return start + relative(value, true);
        if (quote) return quote + relative(rel, false) + quote;
        return whole.replace(literal, (original, prefix, dot, file) => {
          const normalized = file.replaceAll('\\','/');
          const target = map(normalized);
          if (target === normalized) return original;
          return prefix + (dot ?? '') + (file.includes('\\') ? target.replaceAll('/','\\') : target);
        });
      });
  });
}
