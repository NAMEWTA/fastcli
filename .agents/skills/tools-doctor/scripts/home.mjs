#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';

const inside = (root, target) => { const relative = path.relative(root, target); return relative === '' || (!relative.startsWith(`..${path.sep}`) && relative !== '..' && !path.isAbsolute(relative)); };
const sha = text => `sha256:${createHash('sha256').update(text).digest('hex')}`;
const stat = filename => { try { return fs.lstatSync(filename); } catch (error) { if (error.code === 'ENOENT') return null; throw error; } };
function owner(relative) {
  if (['.agents/skills-hub/home/AGENTS.md', '.agents/skills-hub/home/SOUL.md'].includes(relative)) return 'home-knowledge';
  if (/^\.agents\/skills-hub\/home\/(?:website\/)?changelogs(?:\/|$)/u.test(relative)) return 'home-project-changelog';
  if (/^\.agents\/skills-hub\/home\/website(?:\/|$)/u.test(relative)) return 'home-website';
  if (relative.includes('/coordination/')) return /\/coordination\/\d{4}-\d{2}-\d{2}-[^/]+\//u.test(relative) ? 'home-tasks' : 'home-workflow';
  if (/(?:^|\/)history(?:\/|$)/u.test(relative)) return 'home-history';
  if (/(?:^|\/)(?:notes|inbox)(?:\/|$)/u.test(relative) || relative.endsWith('exclusions.md')) return 'home-knowledge';
  return relative.endsWith('relations.md') ? 'home-map' : 'home-setup';
}

function links(markdown) {
  const output = [];
  let fence = null;
  for (let line of markdown.split(/\r?\n/u)) {
    const found = line.match(/^\s{0,3}(`{3,}|~{3,})/u);
    if (found) { if (!fence) fence = found[1][0]; else if (fence === found[1][0]) fence = null; continue; }
    if (fence) continue;
    line = line.replace(/(`+)[\s\S]*?\1/gu, '');
    for (const match of line.matchAll(/!?\[[^\]\n]*\]\((<[^>]*>|[^)\n]*)\S*\)/gu)) {
      let destination = match[1].trim();
      if (destination.startsWith('<') && destination.endsWith('>')) destination = destination.slice(1, -1);
      else destination = destination.split(/\s+["']/u, 1)[0];
      output.push(destination);
    }
    const definition = line.match(/^\s{0,3}\[[^\]]+\]:\s*(<[^>]*>|\S+)/u);
    if (definition) output.push(definition[1].replace(/^<|>$/gu, ''));
  }
  return output;
}

export function diagnoseHome(inputHome, { requiredSkills = [], maxFiles = 2000, maxBytes = 8 * 1024 * 1024, maxDepth = 10 } = {}) {
  const requestedRoot = path.resolve(inputHome);
  if (fs.lstatSync(requestedRoot).isSymbolicLink()) throw new Error('Home 根不能是符号链接；请指定真实协调仓库。');
  const homeRoot = fs.realpathSync(requestedRoot);
  if (!fs.statSync(homeRoot).isDirectory()) throw new Error('Home 根必须是已有目录。');
  for (const value of [maxFiles, maxBytes, maxDepth]) if (!Number.isSafeInteger(value) || value < 1) throw new Error('检查预算必须是正整数。');
  const domainRoot = path.join(homeRoot, '.agents/skills-hub/home');
  const findings = [], checked = { markdownFiles: 0, changelogFiles: 0, contributionFiles: 0, localLinks: 0, externalPointers: 0, requestedSkills: requiredSkills.length, bytes: 0, directories: 0 };
  let complete = true;
  const add = (severity, code, target, method, message) => findings.push({ severity, code, path: path.relative(homeRoot, target).split(path.sep).join('/'), owner: method, message });
  const readable = (filename, method) => {
    const entry = stat(filename);
    if (!entry) return null;
    if (!entry.isFile() || entry.isSymbolicLink()) { add('warning', 'NONREGULAR_FILE', filename, method, '只读诊断不跟随链接或非普通资料文件；请核对实际 owner。'); return null; }
    if (entry.size > 1024 * 1024) { complete = false; add('warning', 'NOT_INSPECTED_SIZE', filename, method, '超过本次结构检查的 1 MiB 单文件范围；未检查正文链接，不代表没有问题。'); return null; }
    return fs.readFileSync(filename, 'utf8');
  };
  let registry = null;
  const registryFile = path.join(domainRoot, 'repos.json');
  for (const parent of [path.join(homeRoot, '.agents'), path.dirname(domainRoot), domainRoot]) {
    const entry = stat(parent);
    if (entry && (!entry.isDirectory() || entry.isSymbolicLink())) {
      add('error', 'UNSAFE_HOME_PARENT', parent, 'home-setup', 'Home 资料父目录不是同仓普通目录；没有沿该入口读取。');
      return { status: 'issues', homeRoot, checked, complete: false, findings, scope: '仅 Home 结构；未读取项目知识或核实 Git 身份/Agent 就绪。' };
    }
  }
  const skillsDirectory = path.join(homeRoot, '.agents/skills');
  const skillsEntry = stat(skillsDirectory);
  let installedHome = false;
  if (skillsEntry?.isDirectory() && !skillsEntry.isSymbolicLink()) {
    try {
      installedHome = fs.readdirSync(skillsDirectory, { withFileTypes: true }).some(entry => {
        if (!entry.isDirectory() || !/^home-[a-z0-9-]+$/u.test(entry.name)) return false;
        const skill = stat(path.join(skillsDirectory, entry.name, 'SKILL.md'));
        return skill?.isFile() && !skill.isSymbolicLink();
      });
    } catch (error) {
      complete = false;
      add('warning', 'SKILL_DISCOVERY_UNREADABLE', skillsDirectory, '用户所选安装方法', `无法检查本域已安装技能：${error.code || '读取失败'}。`);
    }
  }
  const entryFile = path.join(domainRoot, 'AGENTS.md');
  const navigation = stat(entryFile);
  let navigationText = null;
  if (!navigation) {
    if (stat(domainRoot) || installedHome) add('error', 'HOME_ENTRY_MISSING', entryFile, '用户所选安装方法', '已有 Home 资料或已安装 Home 技能，但缺少必读 AGENTS.md；核对实际 Home 根并补齐本域入口。');
    else add('info', 'HOME_NOT_INITIALIZED', domainRoot, 'home-setup', '当前目录没有 Home 资料或已安装 Home 技能；未把可选资料缺省作为故障。');
  } else if (!navigation.isFile() || navigation.isSymbolicLink()) {
    add('error', 'HOME_ENTRY_TYPE', entryFile, '用户所选安装方法', 'Home 必读入口不是同仓普通文件；保留目录、链接或特殊文件，不沿其读取。');
  } else if (navigation.size > Math.min(1024 * 1024, maxBytes)) {
    complete = false;
    add('warning', 'HOME_ENTRY_NOT_INSPECTED', entryFile, 'home-knowledge', 'Home 必读入口超过本次读取预算；未检查正文，需按实际范围整理或复核。');
  } else {
    try {
      navigationText = fs.readFileSync(entryFile, 'utf8');
      if (!navigationText.replace(/<!--[\s\S]*?-->/gu, '').trim()) {
        add('error', 'HOME_ENTRY_EMPTY', entryFile, 'home-knowledge', 'Home 必读入口没有正文，请由 home-knowledge 按授权补齐真实资料入口。');
      }
    } catch (error) {
      complete = false;
      add('error', 'HOME_ENTRY_UNREADABLE', entryFile, '用户所选安装方法', `Home 必读入口不可读：${error.code || '读取失败'}；核对文件与当前读取权限。`);
    }
  }
  const registryText = readable(registryFile, 'home-setup');
  if (registryText !== null) {
    try {
      registry = JSON.parse(registryText);
      if (![1, 2].includes(registry?.formatVersion) || !Array.isArray(registry.repos)) throw new Error('version');
      const ids = registry.repos.map(repo => repo.id);
      if (ids.some(id => typeof id !== 'string') || new Set(ids).size !== ids.length) add('error', 'REGISTRY_IDS', registryFile, 'home-setup', '登记 ID 缺失或重复；由 owner 运行完整 schema 校验。');
    } catch { registry = null; add('error', 'REGISTRY_FORMAT', registryFile, 'home-setup', '登记 JSON 或版本无效，未推测迁移。'); }
  }
  const localFile = path.join(domainRoot, 'local.json');
  const localText = readable(localFile, 'home-setup');
  if (localText !== null) {
    try {
      const local = JSON.parse(localText);
      if (local.formatVersion !== 1 || !local.paths || typeof local.paths !== 'object' || Array.isArray(local.paths) || Object.keys(local).some(key => !['formatVersion', 'paths'].includes(key))) throw new Error('shape');
      const ids = new Set(registry?.repos.map(repo => repo.id) || []);
      if (Object.entries(local.paths).some(([id, value]) => !ids.has(id) || typeof value !== 'string' || !value || /[\x00-\x1f\x7f]/u.test(value))) throw new Error('paths');
    } catch { add('error', 'LOCAL_OVERRIDE_FORMAT', localFile, 'home-setup', '本机覆盖只允许已登记 ID → 路径；不得混入身份、配置或派遣方式。'); }
  }
  const mapFile = path.join(domainRoot, 'repos.md');
  const mapText = readable(mapFile, 'home-setup');
  if (mapText !== null) {
    if (!mapText.startsWith('<!-- home-setup:generated repos map v1 -->')) add('warning', 'MAP_UNMANAGED', mapFile, 'home-setup', '已有手写地图；保留原件，由 setup 按授权接入，不能直接覆盖。');
    else if (registryText === null || !mapText.includes(`<!-- registry-revision: ${sha(registryText)} -->`)) add('warning', 'MAP_SOURCE_STALE', mapFile, 'home-setup', '地图标记与当前登记真源不同；核对后重建，不刷新项目事实时间。');
    else if (!mapText.includes('.agents/skills-hub/home/')) add('warning', 'MAP_ROOT_STALE', mapFile, 'home-setup', '项目地图未标明当前目录，迁移后请核对相对链接，按需重新导出。');
  }
  const changelogMethod = 'home-project-changelog';
  const website = path.join(domainRoot, 'website');
  const websiteDirectory = stat(website);
  const changelogs = path.join(website, 'changelogs');
  const savedHeads = new Map();
  const legacyLogs = path.join(domainRoot, 'changelogs');
  if (stat(legacyLogs)) {
    add('warning', 'CHANGELOG_MIGRATION_REQUIRED', legacyLogs, changelogMethod,
      '发现旧日志路径。请用日志技能核对原件并迁到 website/changelogs/<项目 ID>.json。');
  }
  if (websiteDirectory && !websiteDirectory.isDirectory()) {
    add('error', 'WEBSITE_PATH', website, 'home-website', '网站需要同仓普通目录。');
  }
  const changelogDirectory = websiteDirectory?.isDirectory() ? stat(changelogs) : null;
  if (changelogDirectory && !changelogDirectory.isDirectory()) {
    add('error', 'CHANGELOG_PATH', changelogs, changelogMethod, '项目日志需要同仓普通目录。');
  }
  if (changelogDirectory?.isDirectory()) {
    const registered = registry && new Set(registry.repos.map(repo => repo.id));
    for (const item of fs.readdirSync(changelogs, { withFileTypes: true })) {
      const filename = path.join(changelogs, item.name);
      if (/^\.[a-z0-9][a-z0-9-]*\.lock$/u.test(item.name)) {
        add('info', 'CHANGELOG_WRITE_LOCK', filename, changelogMethod, '存在项目写入锁。日志技能可检查当前保存或中断状态。');
        continue;
      }
      if (!item.name.endsWith('.json')) continue;
      const id = item.name.slice(0, -5);
      if (!/^[a-z0-9][a-z0-9-]*$/u.test(id) || /^(?:con|prn|aux|nul|com[1-9]|lpt[1-9])$/u.test(id)) {
        add('warning', 'CHANGELOG_FILENAME', filename, changelogMethod, '项目日志文件名需要使用稳定项目 ID。');
        continue;
      }
      const entry = stat(filename);
      if (!entry) continue;
      if (checked.markdownFiles + checked.changelogFiles >= maxFiles || checked.bytes + entry.size > maxBytes) {
        complete = false;
        add('warning', 'SCAN_LIMIT', filename, changelogMethod, '项目 JSON 超过本次文件或总读取量预算。');
        break;
      }
      let text;
      try { text = readable(filename, changelogMethod); }
      catch (error) {
        complete = false;
        add('error', 'CHANGELOG_UNREADABLE', filename, changelogMethod, '无法读取项目 JSON：'+(error.code ?? '读取失败')+'。');
        continue;
      }
      if (text === null) continue;
      checked.changelogFiles += 1;
      checked.bytes += Buffer.byteLength(text);
      try {
        const project = JSON.parse(text.replace(/^\uFEFF/u, ''));
        if (project?.schemaVersion !== 1 || project.repoId !== id || !Array.isArray(project.ranges) || !project.ranges.length
          || project.lastSuccessfulRangeId !== project.ranges.at(-1)?.rangeId || Object.hasOwn(project, 'pending')) throw new Error('shape');
        const seen = new Set();
        let previous = null;
        for (const range of project.ranges) {
          if (!/^[a-f0-9]{64}$/u.test(range?.rangeId) || seen.has(range.rangeId) || range.previousRangeId !== previous
            || Object.hasOwn(range, 'ledger') === Object.hasOwn(range, 'legacy')) throw new Error('ranges');
          seen.add(range.rangeId);
          previous = range.rangeId;
        }
        const last = project.ranges.at(-1);
        const start = project.ranges.findLastIndex(r => r.coverage === 'not-backfilled');
        const count = project.ranges.slice(start + 1).reduce((n, r) => n + r.stats?.rangeCommitCount, 0);
        savedHeads.set(id, { range: last.rangeId, head: last.to?.commit, count });
        if (registered && !registered.has(id)) {
          add('info', 'CHANGELOG_UNREGISTERED', filename, changelogMethod, '项目当前未登记，日志仍保存在 Home。');
        }
      } catch {
        add('error', 'CHANGELOG_PROJECT_FORMAT', filename, changelogMethod, '项目 JSON 的版本、身份或成功区间结构无效，由日志技能完整核对。');
      }
    }
  }

  const scan = (directory, depth = 0) => {
    if (!complete) return;
    if (depth > maxDepth || ++checked.directories > 1000) { complete = false; add('warning', 'SCAN_LIMIT', directory, owner(path.relative(homeRoot, directory).split(path.sep).join('/')), '目录范围超过检查预算；未扫描部分仍需按实际问题查询。'); return; }
    for (const name of fs.readdirSync(directory).sort()) {
      if (!complete) break;
      const filename = path.join(directory, name);
      const relative = path.relative(homeRoot, filename).split(path.sep).join('/');
      if (filename === changelogs || filename === legacyLogs ||
        directory === website && ['node_modules', 'dist', '.cache', '.refresh.lock', 'contributions'].includes(name)) continue;
      const entry = fs.lstatSync(filename);
      const method = owner(relative);
      if (filename === entryFile && navigationText === null) continue;
      if (entry.isSymbolicLink()) { add('warning', 'LINKED_HOME_DATA', filename, method, '未递归读取链接目标；先确认是否仍是同仓权威资料。'); continue; }
      if (entry.isDirectory()) { scan(filename, depth + 1); continue; }
      if (!entry.isFile() || !name.endsWith('.md')) continue;
      if (checked.markdownFiles + checked.changelogFiles >= maxFiles || checked.bytes + entry.size > maxBytes) { complete = false; add('warning', 'SCAN_LIMIT', filename, method, '文件或总读取量超过检查预算；未扫描部分不视为健康。'); break; }
      const content = filename === entryFile ? navigationText : readable(filename, method);
      if (content === null) continue;
      checked.markdownFiles += 1;
      checked.bytes += Buffer.byteLength(content);
      for (const destination of links(content)) {
        if (!destination || destination.startsWith('#') || /^[a-z][a-z0-9+.-]*:/iu.test(destination) || destination.startsWith('//')) { checked.externalPointers += 1; continue; }
        let pathname;
        try { pathname = decodeURIComponent(destination.split(/[?#]/u, 1)[0]); }
        catch { add('warning', 'INVALID_LINK', filename, method, '相对链接编码无效。'); continue; }
        if (!pathname) continue;
        const target = path.resolve(path.dirname(filename), pathname);
        if (!inside(homeRoot, target)) { checked.externalPointers += 1; continue; }
        checked.localLinks += 1;
        if (!stat(target)) { add('warning', 'BROKEN_LINK', filename, method, `Home 内相对链接不可达：${pathname}`); continue; }
        let real;
        try { real = fs.realpathSync(target); } catch { add('warning', 'BROKEN_LINK_TARGET', filename, method, `链接真实目标不可达：${pathname}`); continue; }
        if (!inside(homeRoot, real)) add('warning', 'LINK_LEAVES_HOME', filename, method, `链接经别名离开 Home：${pathname}；未读取目标正文。`);
      }
    }
  };
  if (stat(domainRoot)?.isDirectory()) scan(domainRoot);
  // Only inspect bounded JSON data. Never load a Home's scripts as part of diagnosis.
  if (complete && websiteDirectory?.isDirectory()) {
    const inspect = (filename, method, code, validate) => {
      const entry = stat(filename);
      if (!entry) return;
      if (checked.markdownFiles + checked.changelogFiles + checked.contributionFiles >= maxFiles || checked.bytes + entry.size > maxBytes) {
        complete = false;
        add('warning', 'SCAN_LIMIT', filename, method, '贡献资料超出检查预算，可在网站目录运行 node scripts/site.mjs audit。');
        return;
      }
      try {
        const source = readable(filename, method);
        if (source === null) return;
        checked.contributionFiles++;
        checked.bytes += Buffer.byteLength(source);
        validate(JSON.parse(source));
      } catch {
        add('error', code, filename, method, '贡献资料无法读取、结构异常或重复。请通过网站 audit 检查，保留原件。');
      }
    };
    inspect(path.join(website, 'contributors.json'), 'home-website', 'CONTRIBUTORS_FORMAT', mapping => {
      const ids = new Set(), rules = new Set();
      if (!Array.isArray(mapping.contributors)) throw Error('shape');
      for (const person of mapping.contributors) {
        if (!person.id || ids.has(person.id) || !person.displayName || !Array.isArray(person.identities) || !person.identities.length) throw Error('person');
        ids.add(person.id);
        for (const rule of person.identities) {
          const key = JSON.stringify([rule.repoId, rule.name, rule.email?.trim().toLowerCase()]);
          if (!(rule.email || rule.repoId && rule.name) || rules.has(key)) throw Error('rule');
          rules.add(key);
        }
      }
    });
    const contributions = path.join(website, 'contributions');
    const folder = stat(contributions);
    if (folder && !folder.isDirectory()) add('error', 'CONTRIBUTIONS_PATH', contributions, changelogMethod, '本机贡献明细需要同仓普通目录。');
    if (folder?.isDirectory()) for (const name of fs.readdirSync(contributions).sort()) {
      if (!complete) break;
      if (!name.endsWith('.json')) continue;
      const filename = path.join(contributions, name);
      inspect(filename, changelogMethod, 'CONTRIBUTIONS_FORMAT', record => {
        const { checksum, ...body } = record;
        if (body.schemaVersion !== 1 || name !== body.repoId + '.json' || !Array.isArray(body.rows)
          || sha(JSON.stringify(body)) !== 'sha256:' + checksum) throw Error('shape');
        const expected = savedHeads.get(body.repoId);
        if (!expected || body.head !== expected.head || body.rangeId !== expected.range || body.rows.length !== expected.count) {
          add('warning', 'CONTRIBUTIONS_STALE', filename, changelogMethod, '贡献明细与已保存的项目日志不一致，请核对来源并重新采集。');
        }
      });
    }
  }
  for (const name of requiredSkills) {
    if (!/^[a-z0-9][a-z0-9-]{0,63}$/u.test(name)) throw new Error('所需技能名称无效。');
    const canonical = path.join(homeRoot, '.agents/skills', name);
    const skillsParent = stat(path.join(homeRoot, '.agents/skills'));
    if (skillsParent && (!skillsParent.isDirectory() || skillsParent.isSymbolicLink())) {
      add('error', 'SKILL_PARENT_CONFLICT', path.dirname(canonical), '用户所选安装方法', '技能父目录不是同仓普通目录；不沿链接借用其他仓库技能。');
      continue;
    }
    const canonicalEntry = stat(canonical);
    const skillEntry = canonicalEntry?.isDirectory() && !canonicalEntry.isSymbolicLink() ? stat(path.join(canonical, 'SKILL.md')) : null;
    if (!canonicalEntry?.isDirectory() || canonicalEntry.isSymbolicLink() || !skillEntry?.isFile() || skillEntry.isSymbolicLink()) {
      add('error', 'REQUIRED_SKILL_MISSING', canonical, '用户所选安装方法', '本次明确需要的同仓技能本体缺失或不是普通目录；不跨仓借包。');
      continue;
    }
    const alias = path.join(homeRoot, '.claude/skills', name);
    let parentConflict = false;
    for (const relative of ['.claude', '.claude/skills']) {
      const parent = stat(path.join(homeRoot, relative));
      if (parent && (!parent.isDirectory() || parent.isSymbolicLink())) { parentConflict = true; break; }
    }
    const aliasEntry = parentConflict ? null : stat(alias);
    if (parentConflict || (aliasEntry && !aliasEntry.isSymbolicLink())) add('error', 'SKILL_ALIAS_CONFLICT', alias, '用户所选安装方法', '技能链接或父目录类型冲突；保留原内容，不用 --replace 绕过。');
    else if (!aliasEntry) add('warning', 'SKILL_ALIAS_MISSING', alias, '用户所选安装方法', '本次所需技能缺同仓发现别名；按实际安装方法补链，不复制正文。');
    else {
      try { if (fs.realpathSync(alias) !== fs.realpathSync(canonical)) add('error', 'SKILL_ALIAS_TARGET', alias, '用户所选安装方法', '别名没有指向当前同仓技能本体。'); }
      catch { add('error', 'SKILL_ALIAS_BROKEN', alias, '用户所选安装方法', '技能入口断链；核对原始目标，不当空路径覆盖。'); }
    }
  }
  return {
    status: findings.some(item => item.severity === 'error') ? 'issues' : findings.some(item => item.severity === 'warning') ? 'attention' : 'clear-within-scope',
    homeRoot, checked, complete, findings,
    scope: '仅 Home 结构、项目日志与贡献 JSON、生成地图来源标记与明确要求的本地技能入口；没有读取项目知识、检验知识语义、核实 Git 身份、验证 CLI 发现或 Agent 就绪。',
    next: '登记与地图的完整校验交 home-setup，项目身份交 home-route，项目日志校验或迁移交 home-project-changelog。知识、历史与派遣恢复继续由各 owner 负责。',
  };
}

export function main(argv = process.argv.slice(2)) {
  try {
    if (argv.length === 1 && argv[0] === '--help') { console.log('node home.mjs --home HOME [--require-skill 技能名]... [--dry-run]\n只读诊断 Home 结构。不扫描项目知识，不安装、修复、启动或删除资料。'); return 0; }
    let home;
    let dryRun = false;
    const requiredSkills = [];
    for (let index = 0; index < argv.length; index++) {
      if (argv[index] === '--dry-run' && !dryRun) { dryRun = true; continue; }
      if (!argv[index + 1] || argv[index + 1].startsWith('--')) throw new Error('参数缺值。');
      if (argv[index] === '--home' && !home) home = argv[++index];
      else if (argv[index] === '--require-skill') requiredSkills.push(argv[++index]);
      else throw new Error(`未知或重复参数：${argv[index]}`);
    }
    if (!home) throw new Error('需要明确 --home，不从 cwd 猜测。');
    const result = diagnoseHome(home, { requiredSkills: [...new Set(requiredSkills)] });
    console.log(JSON.stringify(result, null, 2));
    return result.findings.some(item => item.severity === 'error') ? 1 : 0;
  } catch (error) { console.error(JSON.stringify({ status: 'failed', message: error.message })); return 2; }
}

function isDirectInvocation() {
  if (!process.argv[1]) return false;
  try { return fs.realpathSync.native(process.argv[1]) === fs.realpathSync.native(fileURLToPath(import.meta.url)); }
  catch { return false; }
}

if (isDirectInvocation()) process.exitCode = main();
