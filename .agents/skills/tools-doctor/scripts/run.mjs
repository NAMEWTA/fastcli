// 从独立安装的技能启动，固定本次版本。
import { spawnSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { existsSync, realpathSync } from 'node:fs';

const registry = 'https://registry.npmjs.org';
try {
  const response = await fetch(registry + '/@namewta%2fskills-hub/latest', { signal: AbortSignal.timeout(15000) });
  const { name, version } = await response.json();
  if (!response.ok || name !== '@namewta/skills-hub' || !/^\d+\.\d+\.\d+$/.test(version)) throw Error('无法核实 npm latest');
  const base = dirname(realpathSync(process.execPath));
  const cli = [join(base, 'node_modules/npm/bin/npm-cli.js'), join(base, '../lib/node_modules/npm/bin/npm-cli.js'),
    ...process.env.PATH.split(process.platform === 'win32' ? ';' : ':').map(dir => join(dir, 'npm'))]
    .find(file => existsSync(file) && realpathSync(file).endsWith('npm-cli.js'));
  if (!cli) throw Error('未找到 npm CLI');
  const result = spawnSync(process.execPath, [cli, 'exec', '--yes', '--ignore-scripts', '--registry=' + registry,
    '--package=' + name + '@' + version, '--', 'skills-hub', 'doctor', ...process.argv.slice(2)],
    { stdio: 'inherit', env: { ...process.env, SKILLS_HUB_EXPECTED: version } });
  if (result.error) throw result.error;
  process.exitCode = result.status ?? 1;
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
