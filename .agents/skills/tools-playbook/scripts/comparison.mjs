// 旧输出仅提供数据。这里不打开文件、不解析路径，也不沿用它的上次比较结果。
const sha = s => typeof s === 'string' && /^[0-9a-f]{64}$/.test(s);

function inventory(report) {
  const entries = new Map();
  function add(identity, ref, readable) {
    const { kind, relative, fragment, digest, scopeDigest, from, line, conditional, chain } = ref;
    if (typeof relative !== 'string' || !relative ||
        (fragment !== undefined && typeof fragment !== 'string') ||
        (readable && !sha(digest)) || (scopeDigest !== undefined && !sha(scopeDigest))) {
      throw new Error('依赖路径或摘要不完整');
    }
    const key = JSON.stringify([kind, relative, fragment, identity]);
    const value = readable ? scopeDigest ?? digest : null;
    const entry = entries.get(key) ?? { kind, relative, fragment, digest, value, uses: [] };
    if (entry.value !== value || entry.digest !== digest) throw new Error('同一项的检查结果不一致');
    if (kind !== 'playbook') {
      if (typeof from !== 'string' || !Number.isInteger(line) || line < 1 ||
          typeof conditional !== 'boolean' || !Array.isArray(chain)) throw new Error('缺少引用位置或条件');
      entry.uses.push({ from, line, conditional, chain });
    }
    entries.set(key, entry);
  }
  add(report.id, { kind: 'playbook', relative: report.definition, digest: report.digest,
    scopeDigest: report.scopeDigest, fragment: report.section ?? undefined }, true);
  for (const group of ['documents', 'skills', 'missing', 'conditional']) {
    if (!Array.isArray(report[group])) throw new Error('缺少引用清单 ' + group);
    for (const ref of report[group]) {
      if (!['skill', 'rule', 'document'].includes(ref?.kind) || typeof ref.name !== 'string') {
        throw new Error('引用身份无效');
      }
      add(ref.kind === 'skill' ? ref.name : null, ref, group === 'documents' || group === 'skills');
    }
  }
  return entries;
}

export function compare(current, previous) {
  const diff = { status: 'match', added: [], removed: [], modified: [], unreadable: [], incomparable: [], outsideScope: [] };
  try {
    if (previous?.format !== current.format || !Array.isArray(previous.errors) || previous.errors.length ||
        !sha(previous.digest) || !sha(previous.scopeDigest)) throw new Error('基线版本不支持、检查不完整或缺少摘要');
    if (previous.project !== current.project) throw new Error('无法确认同一项目，请核实两次检查的仓库身份');
    if (previous.definition !== current.definition || previous.id !== current.id ||
        previous.section !== current.section) throw new Error('剧本或检查范围不一致');
    const before = inventory(previous);
    const after = inventory(current);
    // 上游规则失联时，不能推断其中的旧引用已被作者删除。
    const blocked = new Set([...current.missing, ...current.conditional]
      .filter(ref => ref.kind === 'rule').map(ref => ref.relative));
    for (const key of new Set([...before.keys(), ...after.keys()])) {
      const old = before.get(key);
      const now = after.get(key);
      const { kind, relative, fragment } = now ?? old;
      const item = { kind, relative, fragment, before: old?.value, after: now?.value,
        previousUses: old?.uses, uses: now?.uses };
      if (!now && old.uses.some(use => use.chain.some(link => blocked.has(link.relative)))) {
        diff.incomparable.push('上游规则不可读，无法核实旧依赖 ' + old.relative);
      } else if (!now) diff.removed.push(item);
      else if (!old) diff.added.push(item);
      else if (now.value === null && old.value !== null) diff.unreadable.push(item);
      else if (now.value !== null && old.value === null) diff.added.push(item);
      else if (now.value !== old.value) diff.modified.push(item);
      else if (now.digest !== old.digest) diff.outsideScope.push(item);
    }
    if (diff.added.length + diff.removed.length + diff.modified.length + diff.unreadable.length + diff.incomparable.length) {
      diff.status = 'review';
    }
  } catch (error) {
    diff.status = 'incomparable';
    diff.incomparable.push(error.message);
  }
  return diff;
}
