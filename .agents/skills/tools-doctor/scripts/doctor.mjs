import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { history } from './history.mjs';
import { projectFiles } from './files.mjs';
import { linkState, elevate } from './links.mjs';
import { earlyRoot, oldRoots, belongs, rewrite } from './paths.mjs';

const retired = new Map([
  ['home-doctor',['tools-doctor']],
  ['system-herdr-core',['tools-herdr-core']], ['system-herdr',[]], ['tools-herdr',[]],
  ['dev-deploy',['ops-deploy','ops-execute','ops-recover','dev-pr']],
  ['dev-figma-design',['dev-ui-design']],
  ...['system-proxy','system-clash-tun-egress','system-config'].map(n => [n,['system-clash-proxy-config']])
]);
const split = new Map([
  ['dev-workflow','dev-handoff'], ['dev-build','dev-prototype'], ['dev-status','dev-status-video'],
  ['dev-personalize','dev-skill-authoring'], ['dev-intake','dev-restate']
]);
const skills = '.agents/skills/';
const links = '.claude/skills/';
const hub = '.agents/skills-hub/';
const read = file => fs.readFileSync(file,'utf8');

export function run(args, api) {
  const owners = [];
  for (let i=0; i<args.length; i++) {
    if (args[i] === '--worktree-owner' && args[i+1] && !args[i+1].startsWith('-')) owners.push(path.resolve(args[++i]));
    else if (!['--dry-run','--herdr-stopped','--repair-links'].includes(args[i])) {
      console.error('无效参数 ' + args[i]);
      return 2;
    }
  }
  const root = api.mainRoot(process.cwd(), fs);
  const version = JSON.parse(read(path.join(api.repositoryRoot,'package.json'))).version;
  if (process.env.SKILLS_HUB_EXPECTED && version !== process.env.SKILLS_HUB_EXPECTED) throw Error('执行器版本与 npm 不一致');
  const dry = args.includes('--dry-run');
  const f = projectFiles(root);
  const locks = [];
  const doctor = { domains: new Set(), preserve: new Set(), herdrStopped: args.includes('--herdr-stopped'),
    coreHashes: Object.keys(history['system-herdr-core']), protect: [] };
  const installer = api.createInstaller({ doctor, owners });
  const all = installer.catalog();
  const issues = new Set();
  const report = { 项目:root, 版本:version, 预览:dry, 技能:[], 自定义:[], 待迁移:0, 已核验:0, 修链:0, 清理:[], 备份:[] };
  const note = message => issues.add(message);
  const list = dir => f.directory(dir) ? fs.readdirSync(f.full(dir)) : [];
  const state = name => linkState(root,f,api,name);
  const placeholders = new Map();
  const restore = new Map();
  try {
    if (!f.directory('.agents')) throw Error('当前根没有 .agents，请核对项目并先安装 tools-doctor');
    if (!dry) {
      for (const name of ['.skills-wta-install.lock','.skills-hub-install.lock']) {
        const lock = f.full('.agents/' + name);
        fs.mkdirSync(lock);
        locks.push(lock);
      }
      doctor.locked = true;
    }
    const domains = doctor.domains;
    const mappings = [];
    const dirs = new Set();
    const trees = [...api.oldTrees,'.agents/worktrees'];
    const old = new Map();
    const known = new Set(all.map(s => s.name));
    const names = new Set(['tools-doctor']);
    const managed = new Map([['AGENTS.md','skills-hub'], ...api.targets.map(([,t,d]) => [d + '/AGENTS.md',t])]);
    const nav = file => file.startsWith(hub) && managed.get(file.slice(hub.length));
    const template = (file, hash) => {
      const key = nav(file) + '.md';
      if (history[key]?.[hash]) return true;
      const current = path.join(api.repositoryRoot,'scripts/persistence',key);
      return fs.existsSync(current) && createHash('sha256').update(fs.readFileSync(current)).digest('hex') === hash;
    };
    const guarded = new Set();
    for (const [from,to] of oldRoots) {
      if (!f.directory(from)) continue;
      domains.add(to.split('/')[2]);
      if (/\/herdr(-core)?$/.test(from) && list(from).length && !doctor.herdrStopped) {
        guarded.add(from);
        note('待核实 Herdr 写入者 ' + from);
        continue;
      }
      mappings.push([from,to]);
      if (from.startsWith('temp/')) doctor.protect.push('/' + from + '/');
      if (from.startsWith('.agents/') && from.endsWith('/home')) doctor.protect.push('/' + from + '/local.json');
      if (from.startsWith('.agents/') && from.endsWith('/ops')) doctor.protect.push('/' + from + '/**/env.md');
    }
    for (const tree of trees) if (f.directory(tree)) {
      domains.add('dev');
      mappings.unshift([tree,api.treeRoot]);
      dirs.add(tree);
    }
    if (f.directory(earlyRoot)) dirs.add(earlyRoot);
    for (const domain of new Set(api.targets.map(([owner]) => owner))) {
      if (f.directory(hub + domain) || f.directory('temp/skills-hub/' + domain)) domains.add(domain);
    }
    function scan(dir, to) {
      dirs.add(dir);
      for (const name of list(dir)) {
        const file = dir + '/' + name;
        if (trees.includes(file) || guarded.has(file) || mappings.some(([from]) => file === from)) continue;
        if (name.toLowerCase() === '.git') throw Error('嵌套检出 ' + dir);
        const dest = to + '/' + name;
        const stat = f.inspect(file);
        if (stat.isDirectory()) scan(file,dest);
        else old.set(file,{source:file, dest, hash:f.digest(file), size:stat.size});
      }
    }
    for (const [from,to] of mappings) if (!trees.includes(from)) scan(from,to);
    report.待迁移 = old.size;
    if (f.git) {
      const registered = api.git(root,'worktree','list','--porcelain','-z').split('\0');
      for (const row of registered.filter(x => x.startsWith('worktree '))) {
        const dir = path.relative(root,row.slice(9)).replaceAll('\\','/');
        if ([...dirs].some(parent => belongs(dir,parent)) && !trees.some(t => belongs(dir,t) && f.inspect(dir + '/.git'))) {
          throw Error('需核实 Git 登记 ' + dir);
        }
      }
    }

    const retiring = new Map();
    const home = 'home-doctor';
    let homeLink;
    function aliasValue(kind,file = links + home) {
      if (kind === 'valid') return fs.readlinkSync(f.full(file));
      if (kind === 'placeholder') return f.digest(file);
    }
    function fingerprint(name) {
      const dir = f.full(skills + name);
      const hash = createHash('sha256');
      // 发布过的 Home 包只有三个文件和两个资源目录，额外的空目录也是定制。
      if (name === home && (list(skills + name).length !== 3 || list(skills + name + '/scripts').length !== 1 ||
          list(skills + name + '/references').length !== 1)) return;
      for (const file of api.regularFiles(dir)) {
        const rel = path.relative(dir,file).replaceAll('\\','/');
        f.inspect(skills + name + '/' + rel);
        const bytes = fs.readFileSync(file);
        hash.update(rel + '\0' + bytes.length + '\0').update(bytes);
      }
      return hash.digest('hex');
    }
    const entries = new Set([...list('.agents/skills'),...list('.claude/skills').filter(n => retired.has(n) || known.has(n))]);
    for (const name of entries) {
      const dir = skills + name;
      const present = f.directory(dir);
      const manifest = present && f.inspect(dir + '/SKILL.md');
      if (retired.has(name)) {
        if (name.includes('herdr') && guarded.size) continue;
        const hash = present && fingerprint(name);
        const kind = state(name);
        if (((present || name === home) && !history[name]?.[hash]) || kind === 'conflict') {
          note('旧入口需核对定制或来源 ' + name);
          continue;
        }
        for (const next of retired.get(name)) names.add(next);
        if (name !== 'system-herdr-core') retiring.set(name,hash);
        if (name === home) homeLink = { kind, value:aliasValue(kind) };
        else if (retired.get(name).length) mappings.push([dir,skills + retired.get(name)[0]]);
      } else if (known.has(name)) {
        if (present && (!manifest || !read(f.full(dir + '/SKILL.md')).split(/^-{3}\s*$/m)[1]?.split(/\r?\n/).some(line =>
          line.trim().replaceAll('"','').replaceAll("'","").match(/^name:\s*(.+)$/)?.[1] === name))) {
          note('技能身份待核实 ' + name);
          continue;
        }
        names.add(name);
        const sibling = split.get(name);
        if (sibling && manifest && !read(f.full(dir + '/SKILL.md')).includes(sibling)) names.add(sibling);
      } else if (manifest && /^[a-z0-9-]+$/.test(name)) report.自定义.push(name);
    }
    if (guarded.size || [...issues].some(x => x.endsWith('system-herdr-core'))) names.delete('tools-herdr-core');
    if ([...issues].some(x => x === '技能身份待核实 tools-doctor')) names.delete('tools-doctor');
    const selected = api.withInstallDependencies(all, api.select(all,[],[...names]));
    const requested = [...selected.map(s => s.name),...report.自定义];
    for (const name of [...requested,...entries].filter(n => requested.includes(n) || retired.has(n) && !guarded.size)) {
      const kind = state(name);
      if (kind === 'placeholder') placeholders.set(name,f.digest(links + name));
      if (kind === 'conflict') note('Claude 入口冲突 ' + name);
    }
    for (const name of requested) report.技能.push(name);
    for (const [file] of managed) {
      const target = hub + file;
      const hash = f.digest(target);
      if (hash && !template(target,hash)) {
        doctor.preserve.add(target);
        if (nav(target) !== 'home') note('保留人工导航，请核对 ' + target);
      }
    }
    for (const {dest,hash} of old.values()) {
      if (nav(dest) && !template(dest,hash)) {
        doctor.preserve.add(dest);
        if (nav(dest) !== 'home') note('保留人工导航，请核对 ' + dest);
      }
    }
    const safe = selected.filter(s => state(s.name) !== 'conflict');
    if (!safe.length) throw Error('没有可安全安装的入口，请先核对 Claude 冲突');
    const expected = new Map();
    if (retiring.has(home)) {
      const replacement = safe.find(s => s.name === 'tools-doctor');
      if (!replacement) {
        note('新诊断入口冲突，保留旧入口 ' + home);
        retiring.delete(home);
      } else {
        const source = projectFiles(replacement.source);
        for (const file of ['SKILL.md','scripts/home.mjs','references/home.md']) {
          if (!source.inspect(file)?.size) throw Error('新诊断包缺少 ' + file);
          expected.set(skills + 'tools-doctor/' + file, source.digest(file));
        }
        report.Home只读入口 = skills + 'tools-doctor/scripts/home.mjs';
      }
    }
    function verifyHome() {
      if (state('tools-doctor') !== 'valid' || [...expected].some(([file,hash]) => f.digest(file) !== hash)) {
        throw Error('新诊断入口未通过复验，保留旧入口 ' + home);
      }
      if (state(home) !== homeLink.kind || aliasValue(homeLink.kind) !== homeLink.value) throw Error('旧链接变化 ' + home);
      if (fingerprint(home) !== retiring.get(home)) throw Error('旧包变化 ' + home);
    }
    function homeMode(file,hash) {
      if (!retiring.has(home)) return;
      if (/(?:^|\/)(?:archives?|history|materials|fixtures?|__fixtures__|snapshots?|__snapshots__|source|prototype|evidences?)\//i.test(file)) return;
      if (belongs(file,hub + 'home')) return nav(file) === 'home' && template(file,hash) ? 'template' : 'protected';
      return 'active';
    }
    const guards = doctor.protect;
    doctor.protect = undefined;
    const cleanIgnore = installer.persistencePlan(safe,root,true).find(x => x.ignoreRules);
    doctor.protect = guards;
    const before = installer.persistencePlan(safe,root,true);
    for (const item of before) if (item.warnings) for (const warning of item.warnings) note(warning);
    const ignore = before.find(x => x.ignoreRules);
    const paths = new Map();
    for (const [file,item] of old) {
      const {dest,hash} = item;
      const prior = paths.get(dest);
      const existing = f.digest(dest);
      if (nav(dest) && template(dest,hash) && !doctor.preserve.has(dest) && nav(dest) !== 'home') {
        item.fixed = true;
      } else if ((existing && existing !== hash) || (prior && prior.hash !== hash)) {
        const resumed = existing && !prior && /\.md$/i.test(dest) && !dest.startsWith('temp/') &&
          !dest.includes('/source/') && !dest.includes('/prototype/') && !dest.includes('/herdr') &&
          item.size < 8*1024*1024 && createHash('sha256').update(rewrite(read(f.full(file)), file,dest,mappings,
            target => !!f.inspect(target),new Set(),homeMode(dest,hash))).digest('hex') === existing;
        if (resumed) item.resumed = existing;
        else {
          note('同名差异 ' + file + ' → ' + dest);
          item.blocked = true;
        }
      } else paths.set(dest,item);
    }
    const bytes = [...old.values()].reduce((n,item) => n + item.size,0);
    const space = fs.statfsSync(root);
    if (space.bavail * space.bsize < bytes) throw Error('迁移空间不足');
    if (dry) {
      try {
        const preview = installer.prepare(safe,root);
        report.安装预检 = preview.actions.map(a => [a.name,a.kind,a.link.kind]);
        report.持久化预检 = preview.persistence.filter(i => i.action !== 'preserve').map(i => [i.action,i.path]);
      } catch (error) { note(error.message); }
      report.旧入口 = [...retiring.keys()];
      report.旧位置 = [...dirs];
    } else {
      if (ignore) api.applyPersistence([ignore],root);
      f.ignored(f.batch + '/check');
      for (const [name,hash] of placeholders) {
        if (name === home) continue; // 与旧包一同保留至新入口和引用均已核实。
        if (!requested.includes(name) && !retiring.has(name) && !(name === 'system-herdr-core' && names.has('tools-herdr-core'))) continue;
        // 权限不足时原占位文本会恢复，按内容寻址以便再次尝试时复用。
        const folder = 'temp/skills-hub/backups/claude-placeholders/' + hash;
        const saved = folder + '/' + links + name;
        f.ignored(saved);
        if (!f.inspect(saved)) {
          f.copy(links + name,saved,hash);
          report.备份.push(folder);
        }
        if (f.digest(saved) !== hash) throw Error('占位文件备份不一致 ' + name);
        restore.set(name,saved);
        if (state(name) !== 'placeholder' || f.digest(links + name) !== hash) throw Error('占位文件变化 ' + name);
        fs.unlinkSync(f.full(links + name));
      }
      f.checkTargets([...old.values()].filter(x => !x.blocked && /^(temp\/|\.agents\/skills-hub\/(?:home\/local\.json$|ops\/(?:.*\/)?env\.md$))/.test(x.dest)).map(x => x.dest));
      for (const [file,item] of old) {
        if (item.blocked) continue;
        if (item.fixed) { f.backup(file,item.hash); continue; }
        if (!f.digest(item.dest)) f.copy(file,item.dest,item.hash);
      }
      for (const entry of before) {
        if (entry.action === 'update' && nav(entry.path)) f.backup(entry.path,f.digest(entry.path));
      }
      const result = installer.apply(safe,root);
      if (result.backup) report.备份.push(result.backup);
      result.cleanupWarnings?.forEach(note);
      report.安装结果 = Object.groupBy(result.actions.map(a => a.name),name => result.actions.find(a => a.name === name).kind);
      for (const name of report.自定义) {
        if (state(name) !== 'missing') continue;
        f.parents(links + name);
        try { fs.symlinkSync(path.relative(f.full('.claude/skills'),f.full(skills + name)),f.full(links + name),'dir'); }
        catch (error) { if (error.code !== 'EPERM') note(error.message); }
      }
      const absent = requested.filter(n => state(n) === 'missing');
      if (args.includes('--repair-links') && absent.length) elevate(root,absent);
      for (const name of requested) if (state(name) !== 'valid') note('缺失有效 Claude 链接 ' + name);
      if (f.git && process.platform === 'win32' && args.includes('--repair-links') && requested.every(n => state(n) === 'valid')) {
        if (/^core.symlinks=false$/mi.test(api.git(root,'config','--local','--list'))) api.git(root,'config','--local','core.symlinks','true');
      }
      for (const [name,hash] of retiring) {
        if (!retired.get(name).every(n => state(n) === 'valid')) { note('保留旧入口 ' + name); continue; }
        if (name === home) continue;
        const saved = f.batch + '/' + skills + name;
        if (hash && fingerprint(name) !== hash) throw Error('旧包变化 ' + name);
        if (state(name) === 'valid') {
          const target = fs.readlinkSync(f.full(links + name));
          f.replace(f.batch + '/' + links + name + '.target',target);
          if (state(name) !== 'valid') throw Error('旧链接变化');
          fs.unlinkSync(f.full(links + name));
        }
        if (hash) {
          f.parents(saved);
          if (f.inspect(saved)) throw Error('备份被占用');
          fs.renameSync(f.full(skills + name),f.full(saved));
        }
        report.备份.push(f.batch);
      }
      for (const name of restore.keys()) {
        if (retired.has(name) && !f.inspect(skills + name) && !f.inspect(links + name,true)) restore.delete(name);
      }
      const blocked = [...old].filter(([,item]) => item.blocked).map(([file]) => [file,file]);
      mappings.unshift(...blocked,...[...guarded].map(file => [file,file]));
      if (retiring.has(home)) {
        if (state('tools-doctor') === 'valid') verifyHome();
        else retiring.delete(home);
      }
      const changed = repairReferences({f,paths,mappings,report,note,known,guarded,nav,dirs,root,api,
        homeMode:retiring.has(home) ? homeMode : undefined});
      for (const item of old.values()) if (item.resumed) changed.set(item.dest,item.resumed);
      if (domains.has('dev')) addIndexes(f,report);
      const verified = installer.prepare(safe,root);
      if (verified.actions.some(a => a.kind !== 'unchanged') || verified.persistence.some(e => e.action !== 'preserve')) {
        throw Error('安装复验仍有差异，保留来源');
      }
      if (retiring.has(home)) {
        const saved = f.batch + '/' + skills + home;
        const alias = links + home;
        const staged = f.batch + '/' + alias;
        f.ignored(saved);
        f.parents(saved);
        if (f.inspect(saved)) throw Error('备份被占用 ' + saved);
        if (homeLink.kind !== 'missing') {
          f.ignored(staged);
          f.parents(staged);
          if (f.inspect(staged,true)) throw Error('备份被占用 ' + staged);
          if (homeLink.kind === 'valid') f.replace(staged + '.target',homeLink.value);
        }
        verifyHome();
        // 同批暂存别名，原包移动失败时可直接还原，Windows 无需申请建链权限。
        if (homeLink.kind !== 'missing') fs.renameSync(f.full(alias),f.full(staged));
        try {
          if (f.inspect(alias,true) || aliasValue(homeLink.kind,staged) !== homeLink.value) throw Error('旧链接变化 ' + home);
          if (fingerprint(home) !== retiring.get(home)) throw Error('旧包变化 ' + home);
          fs.renameSync(f.full(skills + home),f.full(saved));
        } catch (error) {
          if (homeLink.kind !== 'missing' && !f.inspect(alias,true)) fs.renameSync(f.full(staged),f.full(alias));
          throw error;
        }
        if (homeLink.kind === 'valid') fs.unlinkSync(f.full(staged));
        report.备份.push(f.batch);
        report.已退役 = [home];
      }
      for (const [file,item] of old) {
        if (item.blocked) continue;
        if (f.digest(file) !== item.hash || (item.fixed ? !template(item.dest,f.digest(item.dest)) :
          f.digest(item.dest) !== (changed.get(item.dest) ?? item.hash))) {
          note('回读差异 ' + file);
          continue;
        }
        report.已核验++;
        if ([...issues].some(x => x.startsWith('引用'))) continue;
        if (!item.fixed && !changed.has(item.dest) && f.inspect(file).mode !== f.inspect(item.dest).mode) {
          note('权限不同 ' + file);
          continue;
        }
        fs.unlinkSync(f.full(file));
      }
      for (const dir of [...dirs].sort((a,b) => b.length - a.length)) {
        if (!f.directory(dir)) continue;
        if (!list(dir).length) { fs.rmdirSync(f.full(dir)); report.清理.push(dir); }
        else note('保留旧目录 ' + dir);
      }
      if (![...dirs].some(dir => f.directory(dir))) {
        doctor.protect = undefined;
        // 移除本轮临时保护，保留原有用户规则。并发编辑时不覆盖。
        const final = installer.persistencePlan(safe,root,false).find(x => x.ignoreRules);
        if (final && ignore && cleanIgnore && final.previous?.equals(ignore.content)) {
          const content = cleanIgnore.content;
          if (!content.equals(final.previous)) api.applyPersistence([{ ...final, action:'update', content }],root);
        } else if (final?.action !== 'preserve') note('忽略规则已变化，请复核');
      }
      if (f.saved()) report.备份.push(f.saved());
    }
  } catch (error) {
    console.error('请核对现场和恢复副本', f.batch, error.message);
    throw error;
  } finally {
    try {
      for (const [name,saved] of restore) {
        if (state(name) === 'missing') f.copy(saved,links + name,placeholders.get(name));
      }
    } finally {
      for (const lock of locks.reverse()) fs.rmdirSync(lock);
    }
  }
  report.备份 = [...new Set(report.备份)];
  console.log(JSON.stringify({...report,待处理:[...issues],结果:dry ? '仅预览' : issues.size ? '部分完成' : '完整成功'},null,2));
  return issues.size ? 3 : 0;
}

// 只检查项目当前使用的文本。原始证据、正式发布包和运行目录保持原字节。
function repairReferences({f,paths,mappings,report,note,known,guarded,nav,dirs,root,api,homeMode}) {
  const changed = new Map();
  const missing = new Set();
  const origins = new Map();
  for (const [dest,item] of paths) origins.set(dest,item.source);
  const self = root === api.repositoryRoot || (f.inspect('package.json')?.isFile() && /"name"\s*:\s*"@namewta\/skills-hub"/.test(read(f.full('package.json'))));
  const skip = new Set(['.git','node_modules','dist','build','.cache','.next','coverage','.venv','vendor','temp','.claude','out']);
  const ignored = new Set();
  if (f.git) {
    const files = api.git(root,'ls-files','-z','--others','--ignored','--exclude-standard','--directory','--','.',':!temp');
    for (const name of files.split('\0')) if (name) ignored.add(name.replace(/\/$/,''));
  }
  function visit(dir) {
    for (const entry of fs.readdirSync(f.full(dir),{withFileTypes:true})) {
      const file = dir ? dir + '/' + entry.name : entry.name;
      if (ignored.has(file) || skip.has(entry.name) || dirs.has(file) || guarded.has(file) || entry.isSymbolicLink()) continue;
      if (self && !belongs(file,'.agents')) continue;
      // 文章、课程和学习反馈可能讨论旧路径，改写示例会改变原意和索引内容。
      if (file === hub + 'personal' || file === hub + 'learning') continue;
      if (/^\.agents\/\.|^\.agents\/skills-hub\/(?:tools\/herdr(?:-core)?\/|(?:dev|ops)\/.*\/(?:source|prototype)\/)/.test(file)) continue;
      if (file.startsWith(skills) && (known.has(file.split('/')[2]) || retired.has(file.split('/')[2]))) continue;
      if (entry.isDirectory()) {
        if (!f.directory(file) || f.inspect(file + '/.git',true)) continue;
        visit(file);
        continue;
      }
      if (!entry.isFile() || !/\.(?:mdx?|html?|[cm]?[jt]sx?|vue|svelte|ya?ml|jsonc?|toml|ps1|sh|go|py|rs|java|css)$/i.test(file)) continue;
      if (nav(file) && !origins.has(file) && nav(file) !== 'home' || /(?:^|\/)(?:CHANGELOG\.md|package-lock\.json|env\.md|local\.json)$/.test(file)) continue;
      if (entry.name === 'version.json' || entry.name === 'package-lock.json') continue;
      const stat = fs.lstatSync(f.full(file));
      if (stat.size > 8*1024*1024 || stat.nlink !== 1) continue;
      const text = read(f.full(file));
      if (text.includes('\0') || text.includes('\uFFFD')) continue;
      if (!origins.has(file) && !text.includes('../') && !/(?:\.agents|temp)[\\/]/.test(text) &&
          !(homeMode && text.includes('home-doctor'))) continue;
      const hash = createHash('sha256').update(text).digest('hex');
      const mode = homeMode?.(file,hash);
      if (!mappings.length && !mode) continue;
      const next = rewrite(text,origins.get(file) ?? file,file,mappings,
        target => !!f.inspect(target),missing,mode);
      if (mode && /(?<![\w-])home-doctor(?![\w-])/.test(next)) {
        note((mode === 'protected' ? '保留 Home 正文，请按授权核实 ' : '旧诊断引用待核实 ') + file + ' → tools-doctor 只检查 Home');
      }
      if (next === text) continue;
      changed.set(file,f.replace(file,next,hash));
      report.修链++;
    }
  }
  if (mappings.length || homeMode) visit('');
  for (const item of missing) note('引用待核实 ' + item);
  return changed;
}

function addIndexes(f,report) {
  const dev = hub + 'dev/';
  function children(dir) {
    return f.directory(dir) ? fs.readdirSync(f.full(dir)).sort() : [];
  }
  function add(file,title,entries) {
    if (!entries.length || f.inspect(file)) return;
    f.replace(file,'# ' + title + '\n\n' + entries.join('\n') + '\n');
    (report.补齐索引 ??= []).push(file);
  }
  const encode = name => encodeURIComponent(name).replaceAll('(', '%28').replaceAll(')', '%29');
  const label = name => name.replace(/[[\]\\]/g,'\\$&');
  for (const category of ['subsystems','errors','decisions','context','learning']) {
    const dir = dev + 'notes/' + category;
    const entries = children(dir).filter(name => name.endsWith('.md') && name !== 'AGENTS.md' &&
      f.inspect(dir + '/' + name).isFile()).map(name => '- [' + label(name.slice(0,-3)) + '](./' + encode(name) + ')');
    add(dir + '/AGENTS.md','项目知识 · ' + category,entries);
  }
  const entries = [];
  for (const kind of ['implemented','rejected']) {
    const parent = 'changes/' + kind;
    for (const name of children(dev + 'archive/' + parent)) {
      const dir = dev + 'archive/' + parent + '/' + name;
      if (!f.inspect(dir).isDirectory()) continue;
      const entry = ['evidence.md','brief.md','spec.md'].find(n => f.inspect(dir + '/' + n)?.isFile());
      if (entry) entries.push('- ' + (kind === 'implemented' ? '已交付' : '未实施') +
        ' [' + label(name) + '](' + parent + '/' + encode(name) + '/' + entry + ')');
    }
  }
  add(dev + 'archive/index.md','变更归档',entries);
}
