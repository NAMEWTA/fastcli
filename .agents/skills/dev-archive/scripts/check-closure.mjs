#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const limit = '已核对指定路径和本地引用的结构条件；不代表知识语义正确或 Change 已完成验收。';
const help = [
  'node check-closure.mjs --root 项目根 --source 源目录 [--target 归档目录]',
  '  [--allow-root 额外可读根] [--ref 来源文档 相对引用 预期目标]',
  '后两项可重复。路径相对项目根，引用相对文档所在目录。只核对文件目标，不检查锚点。',
  '移动前与移动后分别传入当时的文档、引用和应到达的路径。只读，不扫描、不联网。',
  '0 结构无冲突（仅目标存在须另核身份），1 冲突或不可达，2 参数错误。',
  limit,
].join('\n');

function inside(root, file) {
  const rel = path.relative(root, file);
  return !path.isAbsolute(rel) && rel !== '..' && !rel.startsWith('..' + path.sep);
}

function local(value) {
  if (/^[/\\]{2}/.test(value) || value.includes('\0')) throw Error('不接受网络或设备路径：' + value);
  return value;
}

function directory(root, value) {
  const file = path.resolve(root, local(value));
  if (!fs.statSync(file).isDirectory()) throw Error('不是目录：' + file);
  return { file, real: fs.realpathSync(file) };
}

// 逐层核验，末端暂不存在也不能越过父目录的重定向。
function inspect(file, roots, kind, depth = 0) {
  if (depth > 40) throw Error('链接循环或层数过多：' + file);
  const root = roots.find(r => inside(depth ? r.real : r.file, file));
  if (!root) throw Error('不在声明范围：' + file);
  const parts = path.relative(depth ? root.real : root.file, file).split(path.sep).filter(Boolean);
  if (kind === 'change' && !parts.length) throw Error('不可使用项目根作为变更目录：' + file);
  let real = root.real;
  for (const [index, name] of parts.entries()) {
    const next = path.join(real, name);
    const stat = fs.lstatSync(next, { throwIfNoEntry: false });
    if (!stat) {
      if (kind === 'change') return null;
      throw Error('缺少路径：' + file);
    }
    if (stat.isSymbolicLink()) {
      const raw = path.resolve(real, local(fs.readlinkSync(next)));
      // macOS 的临时根可写成 /var 或 /private/var。只替换已授权的根前缀，后续仍逐层检查。
      const alias = roots.find(r => inside(r.file, raw));
      const link = alias ? path.join(alias.real, path.relative(alias.file, raw)) : raw;
      if (!roots.some(r => inside(r.real, link))) throw Error('链接越界：' + next);
      if (kind === 'change') throw Error('变更目录及父目录不能是链接：' + next);
      // 每个中间链接也必须在许可范围内，不能仅对照最终落点。
      real = inspect(link, roots, 'reference', depth + 1);
    } else real = fs.realpathSync(next);
    if (!roots.some(r => inside(r.real, real))) throw Error('重定向越界：' + next);
    if (index < parts.length - 1 && !fs.statSync(real).isDirectory()) throw Error('父级不是目录：' + next);
  }
  const stat = fs.statSync(real);
  if (kind === 'change' && !stat.isDirectory()) throw Error('变更路径不是目录：' + file);
  if (kind === 'document' && !stat.isFile()) throw Error('文档不是文件：' + file);
  if (!stat.isFile() && !stat.isDirectory()) throw Error('不支持的引用类型：' + file);
  return real;
}

function parse(args) {
  const options = { refs: [], allowed: [] };
  for (let i = 0; i < args.length;) {
    const flag = args[i++];
    const count = flag === '--ref' ? 3 : 1;
    const values = args.slice(i, i + count);
    if (values.length !== count || values.some(v => !v || v.startsWith('--'))) return;
    i += count;
    if (flag === '--ref') options.refs.push(values);
    else if (flag === '--allow-root') options.allowed.push(values[0]);
    else if (['--root', '--source', '--target'].includes(flag) && !options[flag]) options[flag] = values[0];
    else return;
  }
  if (options['--root'] && options['--source']) return options;
}

export function main(args = process.argv.slice(2)) {
  if (args.length === 1 && args[0] === '--help') { console.log(help); return 0; }
  const options = parse(args);
  if (!options) { console.error(help); return 2; }
  let failures = 0;
  try {
    const root = directory(process.cwd(), options['--root']);
    const resolve = value => path.resolve(root.file, local(value));
    const source = resolve(options['--source']);
    const target = options['--target'] && resolve(options['--target']);
    const from = inspect(source, [root], 'change');
    const to = target && inspect(target, [root], 'change');
    if (target && (inside(source, target) || inside(target, source))) throw Error('源与目标重叠：' + source + ' / ' + target);
    if (from && to) throw Error('源与目标冲突：' + source + ' / ' + target);
    if (!from && !to) throw Error('未找到源或目标：' + [source, target].filter(Boolean).join(' / '));
    console.log(from ? '源存在：' + source : '仅目标存在，须另核身份与修链状态：' + target);
    const roots = [root, ...options.allowed.map(v => directory(root.file, v))];
    for (const [doc, ref, expected] of options.refs) {
      try {
        const file = resolve(doc);
        inspect(file, roots, 'document');
        if (/^https?:\/\//i.test(ref)) { console.log('未联网核对：' + ref); continue; }
        const part = decodeURIComponent(ref.split(/[?#]/, 1)[0]);
        const dest = part ? path.resolve(path.dirname(file), local(part)) : file;
        const actual = inspect(dest, roots, 'reference');
        const wanted = inspect(resolve(expected), roots, 'reference');
        if (path.relative(actual, wanted)) throw Error('错指 ' + actual + '，预期 ' + wanted);
        console.log(doc + ' → ' + actual);
      } catch (error) {
        console.error(doc + ' [' + ref + '] ' + error.message);
        failures++;
      }
    }
  } catch (error) {
    console.error(error.message);
    failures++;
  }
  console.log(limit);
  return failures ? 1 : 0;
}

if (process.argv[1] && fs.existsSync(process.argv[1]) && pathToFileURL(fs.realpathSync(process.argv[1])).href === import.meta.url) process.exitCode = main();
