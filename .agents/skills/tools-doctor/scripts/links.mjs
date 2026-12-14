import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

export function linkState(root, f, api, name) {
  const entry = '.claude/skills/' + name;
  const stat = f.inspect(entry, true);
  if (!stat) return 'missing';
  const target = path.relative(path.dirname(f.full(entry)), f.full('.agents/skills/' + name));
  if (stat.isSymbolicLink()) {
    return path.resolve(path.dirname(f.full(entry)),fs.readlinkSync(f.full(entry))) === f.full('.agents/skills/' + name)
      ? 'valid' : 'conflict';
  }
  if (stat.isFile() && f.git) {
    const match = /^120000 ([a-f0-9]+) 0\t/.exec(api.git(root,'ls-files','--stage','--',entry));
    if (match) {
      const original = api.git(root,'cat-file','blob',match[1]);
      if (original.replaceAll('\\','/') === target.replaceAll('\\','/') &&
          fs.readFileSync(f.full(entry)).equals(Buffer.from(original))) return 'placeholder';
    }
  }
  return 'conflict';
}

// 提权仅创建同仓链接，不加载项目脚本。
export function elevate(root, names) {
  if (process.platform !== 'win32' || !names.length) return false;
  if (names.some(name => !/^[a-z0-9-]+$/.test(name))) throw Error('非法链接名');
  const encode = command => Buffer.from(command, 'utf16le').toString('base64');
  const script = [
    "$ErrorActionPreference='Stop'",
    "$root='" + root.replaceAll("'","''") + "'",
    "foreach ($name in '" + names.join("','") + "') {",
    "foreach ($dir in @('', '.agents','.agents\\skills',('.agents\\skills\\'+$name),'.claude','.claude\\skills')) {",
    "$item=Get-Item -Force -LiteralPath ([IO.Path]::Combine($root,$dir))",
    "if (!$item.PSIsContainer -or ($item.Attributes -band [IO.FileAttributes]::ReparsePoint)) {throw $dir} }",
    "$link=[IO.Path]::Combine($root,'.claude\\skills',$name)",
    "New-Item -ItemType SymbolicLink -Path $link -Target ([IO.Path]::Combine($root,'.agents\\skills',$name)) | Out-Null }"
  ].join('\n');
  const cmd = "$p=Start-Process -FilePath ([IO.Path]::Combine($PSHOME,'powershell.exe')) -Verb RunAs -WindowStyle Hidden -ArgumentList '-NoProfile -NonInteractive -EncodedCommand " +
    encode(script) + "' -PassThru -Wait; exit $p.ExitCode";
  const result = spawnSync(path.join(process.env.SystemRoot,'System32/WindowsPowerShell/v1.0/powershell.exe'),
    ['-NoProfile','-NonInteractive','-EncodedCommand',encode(cmd)], { windowsHide:true });
  return result.status === 0;
}
