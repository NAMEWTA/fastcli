// 只解析剧本约定的行结构。容器前缀只用于辨认围栏，保留原行号和正文。
function marker(line) {
  const content = line.trimStart().replace(/^(?:(?:>|[-+*](?=\s)|\d{1,9}[.)](?=\s))\s*)+/, '');
  return content.match(/^(`{3,}|~{3,})(.*)$/);
}

export function lines(text, file) {
  let fence, comment;
  const rows = [];
  for (const [index, raw] of text.split(/\r?\n/).entries()) {
    const n = index + 1;
    if (fence) {
      const close = marker(raw);
      if (close && close[1].startsWith(fence.token) && !close[2].trim()) fence = undefined;
      continue;
    }
    let visible = '';
    let rest = raw;
    while (rest) {
      if (comment) {
        const end = rest.indexOf('-->');
        if (end < 0) break;
        rest = rest.slice(end + 3);
        comment = undefined;
      } else {
        // 围栏中的注释只是示例内容。
        const open = marker(visible + rest);
        if (open) {
          fence = { token: open[1], n };
          break;
        }
        const start = rest.indexOf('<!--');
        if (start < 0) {
          visible += rest;
          break;
        }
        visible += rest.slice(0, start);
        rest = rest.slice(start + 4);
        comment = n;
      }
    }
    if (fence || !visible.trim()) continue;
    const line = visible.trim();
    const heading = visible.match(/^ {0,3}(#{1,6})[ \t]+(.+?)\s*$/);
    const row = { line, n };
    if (heading) {
      row.level = heading[1].length;
      row.title = heading[2].replace(/\s+#+$/, '').trim();
    }
    rows.push(row);
  }
  if (fence || comment) throw new Error(file + ':' + (fence?.n ?? comment) + ' 代码块或注释未闭合');
  return rows;
}

const plainTitle = title => !/[`*_~[\]<>\\]/.test(title);
function fragmentMatches(title, name) {
  return title === name || (/^[\p{L}\p{N} -]+$/u.test(title) && title.toLowerCase().replace(/ /g, '-') === name);
}

// 选择节点及其子树，并带上文首、每级祖先在第一个子节前的引言。
export function section(rows, name, file, fragment = false) {
  if (name === undefined) return rows;
  const headings = rows.filter(row => row.level);
  const matches = headings.filter(row => plainTitle(row.title) &&
    (fragment ? fragmentMatches(row.title, name) : row.title === name));
  if (matches.length !== 1) {
    const unusual = rows.filter(row => (row.level && !plainTitle(row.title)) ||
      /^(?:<a\s|={2,}$|-{2,}$)/i.test(row.line));
    const manual = !plainTitle(name) || unusual.length;
    const message = matches.length ? '标题歧义' : manual ? '标题语法待人工核实' : '未找到标题';
    const candidates = matches.length ? matches : [...new Set([...headings, ...unusual])];
    const locations = candidates.map(row => row.n + ' ' + row.line).join('、');
    throw new Error(file + ' ' + message + '「' + name + '」，候选行 ' + (locations || '无'));
  }
  const [target] = matches;
  const ancestors = [];
  for (const heading of headings) {
    if (heading.n > target.n) break;
    while (ancestors.at(-1)?.level >= heading.level) ancestors.pop();
    ancestors.push(heading);
  }
  const selected = new Set(ancestors);
  let include = true, global = false;
  return rows.filter(row => {
    if (row.level) {
      if (row.level <= 2) global = row.level === 2 && row.title === '全局约束';
      if (row.n <= target.n) include = selected.has(row);
      else if (row.level <= target.level) include = false;
    }
    return include || global;
  });
}
