import fs from 'node:fs';
import path from 'node:path';
import { createHash, randomUUID } from 'node:crypto';
import { spawnSync } from 'node:child_process';

export function projectFiles(root) {
  const full = file => path.join(root, file);
  function inspect(file, link = false) {
    if (!file || file === '.') return fs.lstatSync(root);
    let current = root;
    const parts = file.split('/');
    for (const [i, part] of parts.entries()) {
      if (!part || /[\\:\0]/.test(part) || ['.', '..'].includes(part)) throw Error('非法路径 ' + file);
      current = path.join(current, part);
      const stat = fs.lstatSync(current, { throwIfNoEntry: false });
      if (!stat) return;
      if (link && i === parts.length - 1 && stat.isSymbolicLink()) return stat;
      if (stat.isDirectory()) {
        if (i === parts.length - 1) return stat;
      } else if (i === parts.length - 1 && stat.isFile() && stat.nlink === 1) return stat;
      else throw Error('保留异常路径 ' + file);
    }
  }
  function directory(file) {
    const stat = inspect(file);
    if (stat && !stat.isDirectory()) throw Error('目录被占用 ' + file);
    return !!stat;
  }
  function parents(file) {
    const parent = path.posix.dirname(file);
    if (!directory(parent)) {
      parents(parent);
      fs.mkdirSync(full(parent));
    }
  }
  function digest(file) {
    const stat = inspect(file);
    if (!stat) return;
    if (!stat.isFile()) throw Error('文件被占用 ' + file);
    const hash = createHash('sha256');
    const fd = fs.openSync(full(file), 'r');
    try {
      const chunk = Buffer.allocUnsafe(128 * 1024);
      for (let n; (n = fs.readSync(fd, chunk)) > 0;) hash.update(chunk.subarray(0,n));
    } finally { fs.closeSync(fd); }
    const now = inspect(file);
    if (stat.ino !== now.ino || stat.mtimeMs !== now.mtimeMs || stat.size !== now.size) throw Error('读取时变化 ' + file);
    return hash.digest('hex');
  }
  const git = !!inspect('.git');
  function ignored(file) {
    if (!git) return;
    const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^GIT_/i.test(k)));
    const check = (...args) => spawnSync('git', ['--no-optional-locks', ...args], { cwd: root, env, windowsHide: true }).status;
    if (check('check-ignore','-q','--no-index','--',file) !== 0 ||
        check('ls-files','--error-unmatch','--',':(literal)' + file) !== 1) throw Error('忽略保护无效 ' + file);
  }
  function copy(from, to, expected) {
    parents(to);
    if (inspect(to) || digest(from) !== expected) throw Error('复制前变化 ' + from);
    const stat = inspect(from);
    fs.copyFileSync(full(from), full(to), fs.constants.COPYFILE_EXCL);
    fs.chmodSync(full(to), stat.mode & 0o777);
    fs.utimesSync(full(to), stat.atimeMs / 1000, stat.mtimeMs / 1000);
    if (digest(to) !== expected) throw Error('复制校验失败 ' + to);
  }
  const batch = 'temp/skills-hub/backups/doctor-' + randomUUID();
  let used = false;
  function backup(file, expected) {
    const saved = batch + '/' + file;
    ignored(saved);
    if (digest(saved) !== expected) copy(file, saved, expected);
    used = true;
    return saved;
  }
  function replace(file, content, expected) {
    if (expected) backup(file, expected);
    parents(file);
    const tmp = file + '.' + randomUUID();
    fs.writeFileSync(full(tmp), content, {flag:'wx', mode:inspect(file)?.mode & 0o777 || 0o644});
    const hash = createHash('sha256').update(content).digest('hex');
    if (digest(tmp) !== hash || digest(file) !== expected) throw Error('写入前变化 ' + file);
    if (expected) fs.renameSync(full(tmp),full(file));
    else {
      fs.copyFileSync(full(tmp),full(file),fs.constants.COPYFILE_EXCL);
      fs.unlinkSync(full(tmp));
    }
    if (digest(file) !== hash) throw Error('写入校验失败 ' + file);
    return hash;
  }
  function checkTargets(files) {
    if (!git || !files.length) return;
    const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^GIT_/i.test(k)));
    const result = spawnSync('git',['--no-optional-locks','check-ignore','-z','--stdin'],{
      cwd:root,env,encoding:'utf8',windowsHide:true,input:files.join('\0')+'\0',maxBuffer:64*1024*1024});
    const safe = new Set(result.stdout?.split('\0'));
    const bad = files.find(file => !safe.has(file));
    if (result.status !== 0 || bad) throw Error('目标未忽略或已跟踪 ' + bad);
  }
  return { checkTargets, full, inspect, parents, directory, digest, ignored, copy, backup, replace, git, batch,
    saved: () => used ? batch : undefined };
}
