import {
  branchStatusOf,
  byText,
  firstSentence,
  formatDoubt,
  humanCaseTag,
  isNativeAxiom,
  isStandardAxiom,
  spanContainsPlace,
  stripCasePrefix,
} from "../ir.mjs";
const STATUS_LABELS = { error: "失败步骤", sorry: "未证缺口（sorry）", open: "开放目标", restsOn: "依赖疑点", clean: "未发现此分支有疑点" };
const FINAL_LABELS = { assigned: "已赋值", open: "开放", gone: "已消失" };
const CLOSE_LABELS = { proof: "已证明", sorry: "由 sorry 闭合", error: "由错误占位闭合" };
const DECL_LABELS = { theorem: "定理", axiom: "公理", def: "定义", opaque: "不透明声明", inductive: "归纳类型", constructor: "构造子", recursor: "递归子", quot: "商类型" };

function collectAllEntries(block, stableId, ancestorTags, out) {
  const entries =
    block.foldedEntries.length > 0
      ? block.foldedEntries
      : [
          {
            entry: block.entry,
            last: block.last,
            tag: block.tags[0],
            steps: block.steps,
            inlined: block.inlined,
            errorLabel: block.errorLabel,
          },
        ];
  for (const [idx, entry] of entries.entries()) {
    const id = entries.length > 1 ? `${stableId}[${idx + 1}]` : stableId;
    const caseTag =
      entry.tag !== undefined
        ? humanCaseTag(
            stripCasePrefix({
              rawTag: entry.tag,
              ancestorTags,
            }),
          )
        : undefined;
    out.push({
      id,
      block,
      entry,
      caseTag,
    });
  }
  const primaryTag = block.tags[0];
  const nextAncestors =
    primaryTag !== undefined ? [...ancestorTags, primaryTag] : ancestorTags;
  for (const [i, child] of block.into.entries()) {
    collectAllEntries(child, `${stableId}.${i}`, nextAncestors, out);
  }
}
export function buildReport(input) {
  const {
    facts,
    graph,
    budgetedLemmas,
    trust,
    verdict,
    hiddenByView = 0,
    script,
    tree,
    allBlocks,
    budgetedBlocks,
  } = input;
  const lines = [];
  lines.push(`# ${facts.target}`);
  lines.push("");
  const standardAxioms = facts.axioms.filter(isStandardAxiom).sort(byText);
  const targetMessages = facts.messages.filter((m) =>
    spanContainsPlace(facts.targetSpan, m.at),
  );
  if (verdict.clean) {
    const axNote =
      standardAxioms.length > 0
        ? `仅依赖标准公理（${standardAxioms.join("、")}）`
        : "不依赖公理";
    lines.push(`核验通过。证明已闭合，${axNote}。`);
  } else {
    lines.push(`审计发现：${verdict.reasons.join("、")}。`);
  }
  lines.push("");
  const metaParts = [
    `文件：\`${facts.file}\``,
    `模块：\`${facts.module}\``,
    `Lean: \`${facts.lean}\``,
  ];
  if (facts.package) metaParts.splice(2, 0, `包：\`${facts.package}\``);
  lines.push(metaParts.join(" · "));
  const span = facts.targetSpan;
  lines.push(`目标范围：${span.line}:${span.column}–${span.endLine}:${span.endColumn}`);
  const lemmaSummary = [
    `引理：显示 ${budgetedLemmas.kept.size}/${budgetedLemmas.total} 个`,
  ];
  if (hiddenByView > 0) {
    lemmaSummary.push(
      `视图隐藏 ${hiddenByView} 个辅助引理`,
    );
  }
  if (budgetedLemmas.cut > 0)
    lemmaSummary.push(`预算省略 ${budgetedLemmas.cut} 个引理`);
  if (graph.reducedEdges > 0)
    lemmaSummary.push(
      `精简 ${graph.reducedEdges} 条传递边`,
    );
  if (budgetedBlocks) {
    lemmaSummary.push(
      `证明块：显示 ${budgetedBlocks.shownBlocks}/${budgetedBlocks.totalBlocks} 个`,
    );
    if (budgetedBlocks.hiddenBlocks > 0)
      lemmaSummary.push(`预算折叠 ${budgetedBlocks.hiddenBlocks} 个证明块`);
  }
  lines.push(`${lemmaSummary.join(" · ")}。`);
  const isPartial =
    script !== undefined &&
    (script.partial === true ||
      (budgetedBlocks !== undefined &&
        budgetedBlocks.roots.some((r) => r.root.where === "term")));
  if (isPartial) {
    lines.push(
      "proof.mmd 只显示 tactic 子证明，项模式的部分没有证明树。",
    );
  }
  if (trust.paths.length > 0) {
    lines.push("");
    lines.push("## 疑点依赖路径");
    for (const [i, entry] of trust.paths.entries()) {
      const chain = entry.path
        .map((n) => graph.lemmas.get(n)?.decl.userName ?? n)
        .join(" -> ");
      lines.push(`${i + 1}. ${formatDoubt(entry.doubt)}: ${chain}`);
    }
  }
  lines.push("");
  lines.push("## 公理");
  if (facts.axioms.length === 0) {
    lines.push("无。");
  } else {
    for (const ax of [...facts.axioms].sort(byText)) {
      const tag =
        ax === "sorryAx"
          ? "未证缺口（sorry）"
          : isStandardAxiom(ax)
            ? "标准公理"
            : isNativeAxiom(ax)
              ? "未经内核核验的原生计算"
              : "自定义公理";
      lines.push(`- \`${ax}\` (${tag})`);
    }
  }
  const reportRoots = allBlocks ?? budgetedBlocks?.roots;
  if (script && reportRoots && reportRoots.length > 0) {
    const goalById = new Map();
    for (const g of script.goals) goalById.set(g.id, g);
    const stepById = new Map();
    for (const s of script.steps) stepById.set(s.id, s);
    const entries = [];
    for (const [i, r] of reportRoots.entries()) {
      const rootId = reportRoots.length === 1 ? "root" : `root${i}`;
      collectAllEntries(r.block, rootId, [], entries);
    }
    if (entries.length > 0) {
      lines.push("");
      lines.push("## 证明目标");
      for (const item of entries) {
        const g = goalById.get(item.entry.entry);
        if (!g) continue;
        const status = branchStatusOf(item.block.marks);
        const tagPart = item.caseTag ? ` (${item.caseTag})` : "";
        lines.push(
          `- **${item.id}${tagPart}** (${STATUS_LABELS[status]}，${FINAL_LABELS[g.final]}${g.closedBy ? `，${CLOSE_LABELS[g.closedBy]}` : ""})`,
        );
        for (const hid of g.hyps) {
          const h = script.hyps[hid];
          if (!h) continue;
          const val = h.value !== undefined ? ` := ${h.value}` : "";
          lines.push(`  \`${h.name} : ${h.type}${val}\``);
        }
        lines.push(`  \`⊢ ${g.target}\``);
        if (item.entry.steps.length > 0) {
          const stepTexts = item.entry.steps
            .map((sid) => {
              const s = stepById.get(sid);
              if (!s) return undefined;
              const inl = item.entry.inlined
                .get(sid)
                ?.filter((t) => !s.text.includes(t));
              return inl && inl.length > 0
                ? `${s.text} [${inl.join("; ")}]`
                : s.text;
            })
            .filter((t) => t !== undefined);
          if (stepTexts.length > 0) {
            lines.push(
              `  tactic：${stepTexts.map((t) => `\`${t}\``).join("; ")}`,
            );
          }
        }
        if (item.entry.errorLabel !== undefined) {
          lines.push(`  失败步骤：\`${item.entry.errorLabel}\``);
        }
      }
    }
  }
  lines.push("");
  lines.push("## 引理");
  const lemmaNames = [
    graph.target,
    ...[...graph.lemmas.keys()].filter((n) => n !== graph.target).sort(byText),
  ];
  for (const name of lemmaNames) {
    const lemma = graph.lemmas.get(name);
    if (!lemma) continue;
    const loc = lemma.decl.line ? `:${lemma.decl.line}` : "";
    const docPart = lemma.decl.doc ? ` — ${firstSentence(lemma.decl.doc)}` : "";
    lines.push(
      `- \`${lemma.decl.userName}\` (${DECL_LABELS[lemma.decl.kind]}，${lemma.decl.module}${loc})${docPart}`,
    );
    if (lemma.decl.statement)
      lines.push(`  \`${lemma.decl.statement.replace(/\s+/g, " ").trim()}\``);
    if (lemma.library.length > 0)
      lines.push(`  库依赖：${lemma.library.join(", ")}`);
  }
  if (tree && tree.notes.length > 0) {
    lines.push("");
    lines.push("## 备注");
    for (const note of tree.notes) lines.push(`- ${note}`);
  }
  if (targetMessages.length > 0) {
    lines.push("");
    lines.push("## 诊断");
    for (const msg of targetMessages) {
      lines.push(
        `- ${msg.severity === "error" ? "错误" : "警告"} ${msg.at.line}:${msg.at.column}：${msg.text}`,
      );
    }
  }
  return lines.join("\n");
}
