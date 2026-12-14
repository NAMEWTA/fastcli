import {
  BLOCK_HYPS,
  BLOCK_LINES,
  branchStatusOf,
  byText,
  clipLine,
  hasSubtreeMark,
  humanCaseTag,
  isSyntheticNativeAx,
  LINE_WIDTH,
  shortName,
  stripCasePrefix,
} from "../ir.mjs";
const hypSig = (h) =>
  h.value !== undefined ? `${h.type} := ${h.value}` : h.type;
const isTypeBinder = (h) =>
  h.type === "Type" ||
  h.type.startsWith("Type ") ||
  h.type === "Sort" ||
  h.type.startsWith("Sort ");
const hypLine = (prefix, h) => {
  const raw =
    h.value !== undefined
      ? `${prefix}${h.name} : ${h.type} := ${h.value}`
      : `${prefix}${h.name} : ${h.type}`;
  return clipLine(raw, LINE_WIDTH);
};
function newAssumptions(input) {
  const { entryGoal, parentLastGoal, hyps } = input;
  if (!parentLastGoal) return [];
  const parentMap = new Map();
  for (const hid of parentLastGoal.hyps) {
    const h = hyps[hid];
    if (h) parentMap.set(h.name, hypSig(h));
  }
  const added = [];
  for (const hid of entryGoal.hyps) {
    const h = hyps[hid];
    if (!h || isTypeBinder(h)) continue;
    const prev = parentMap.get(h.name);
    if (prev === undefined || prev !== hypSig(h)) added.push(h);
  }
  return added;
}
function orderHypsForDisplay(hyps) {
  const named = [];
  const inaccessible = [];
  for (const h of hyps) {
    if (h.name.includes("✝")) inaccessible.push(h);
    else named.push(h);
  }
  return [...named, ...inaccessible];
}
function midBoxAssumptions(input) {
  const { entryGoal, lastGoal, entryAdded, hyps } = input;
  if (!lastGoal || lastGoal.id === entryGoal.id) return [];
  const entryAddedNames = new Set(entryAdded.map((h) => h.name));
  const raw = newAssumptions({
    entryGoal: lastGoal,
    parentLastGoal: entryGoal,
    hyps,
  });
  return orderHypsForDisplay(raw.filter((h) => !entryAddedNames.has(h.name)));
}
function tacticLines(block, stepById) {
  const raw = [];
  for (const sid of block.steps) {
    const step = stepById.get(sid);
    if (!step) continue;
    const inl = block.inlined.get(sid)?.filter((t) => !step.text.includes(t));
    const full =
      inl && inl.length > 0 ? `${step.text} [${inl.join("; ")}]` : step.text;
    raw.push(clipLine(full, LINE_WIDTH));
  }
  if (raw.length > BLOCK_LINES) {
    const kept = raw.slice(0, BLOCK_LINES - 1);
    kept.push(`… +${raw.length - (BLOCK_LINES - 1)} 个步骤`);
    raw.length = 0;
    raw.push(...kept);
  }
  if (block.errorLabel !== undefined) {
    raw.push(clipLine(`错误：${block.errorLabel}`, LINE_WIDTH));
  }
  return raw;
}
function invokedLemmas(input) {
  const targetUser =
    input.graph.lemmas.get(input.graph.target)?.decl.userName ??
    input.graph.target;
  const dot = targetUser.indexOf(".");
  const prefix = dot === -1 ? "" : targetUser.slice(0, dot + 1);
  const collectFromSteps = (steps) => {
    const found = new Set();
    for (const sid of steps) {
      const step = input.stepById.get(sid);
      if (!step) continue;
      for (const name of step.names) {
        if (name === input.graph.target) continue;
        if (isSyntheticNativeAx(name)) continue;
        const lemma = input.graph.lemmas.get(name);
        if (!lemma) continue;
        const u = lemma.decl.userName;
        const display =
          prefix && u.startsWith(prefix) ? u.slice(prefix.length) : u;
        found.add(display);
      }
    }
    return found;
  };
  if (input.block.differentGoals && input.block.foldedEntries.length > 1) {
    const sets = input.block.foldedEntries.map((e) =>
      collectFromSteps(e.steps),
    );
    const common = [...sets[0]].filter((name) =>
      sets.every((s) => s.has(name)),
    );
    return common.sort(byText);
  }
  return [...collectFromSteps(input.block.steps)].sort(byText);
}
function restsOnBadge(kinds) {
  if (!kinds || kinds.size === 0) return "依赖未证缺口";
  const parts = [];
  if (kinds.has("sorry")) parts.push("未证缺口");
  if (kinds.has("error")) parts.push("失败步骤");
  if (kinds.has("axiom")) parts.push("自定义公理");
  if (kinds.has("native")) parts.push("native_decide");
  if (parts.length === 0) return "依赖未证缺口";
  return `依赖${parts.join(" / ")}`;
}
function trustBadgeOf(block) {
  if (block.marks.has("error")) {
    return block.errorLabel
      ? clipLine(`失败步骤: ${block.errorLabel}`, LINE_WIDTH)
      : "失败步骤";
  }
  if (block.marks.has("sorry")) return "未证缺口（sorry）";
  if (block.marks.has("open")) return "开放目标";
  if (block.marks.has("restsOn")) return restsOnBadge(block.restsOnKinds);
  return undefined;
}
export function buildProofChart(input) {
  const {
    budgeted,
    script,
    facts,
    graph,
    targetClean = true,
    allowProven = true,
    tactics = false,
    view,
  } = input;
  const goalById = new Map();
  for (const g of script.goals) goalById.set(g.id, g);
  const stepById = new Map();
  for (const s of script.steps) stepById.set(s.id, s);
  const isPartial =
    script.partial === true ||
    budgeted.roots.some((r) => r.root.where === "term");
  const nodes = [];
  const edges = [];
  const groups = [];
  const usedClasses = new Set();
  const usedRestsOnKinds = new Set();
  let anyDifferentGoalFold = false;
  let nextId = 0;
  const emitBlock = (ctx) => {
    const {
      block,
      stableId,
      parentId,
      parentLastGoal,
      ancestorRawTags,
      ancestorTainted,
      depth,
      isRoot,
      rootWhere,
      groupNodes,
    } = ctx;
    const id = `b${nextId++}`;
    groupNodes.push(id);
    const entryGoal = goalById.get(block.entry);
    const lastGoal = goalById.get(block.last);
    const status = branchStatusOf(block.marks);
    const isLeaf = block.into.length === 0;
    const blockAllowProven = allowProven && !ancestorTainted;
    const rawPrimaryTag = block.tags[0];
    const strippedPrimaryTag =
      rawPrimaryTag !== undefined
        ? stripCasePrefix({
            rawTag: rawPrimaryTag,
            ancestorTags: ancestorRawTags,
          })
        : undefined;
    const humanPrimaryTag =
      strippedPrimaryTag !== undefined
        ? humanCaseTag(strippedPrimaryTag)
        : undefined;
    if (block.times > 1 && block.differentGoals) anyDifferentGoalFold = true;
    if (block.marks.has("restsOn") && block.restsOnKinds) {
      for (const k of block.restsOnKinds) usedRestsOnKinds.add(k);
    }
    const lines = [];
    if (block.hidden) {
      if (block.times > 1) lines.push(`×${block.times}`);
      const suffix = targetClean && blockAllowProven ? "，均已证明" : "";
      lines.push(
        `${block.hidden.steps} 个步骤，${block.hidden.cases} 个分支${suffix}`,
      );
      usedClasses.add("stub");
      nodes.push({
        id,
        lines,
        shape: "stub",
        classes: ["stub"],
      });
    } else {
      const entryAdded =
        entryGoal && !block.differentGoals
          ? orderHypsForDisplay(
              newAssumptions({
                entryGoal,
                parentLastGoal,
                hyps: script.hyps,
              }),
            )
          : [];
      const midAdded =
        entryGoal && !block.differentGoals
          ? midBoxAssumptions({
              entryGoal,
              lastGoal,
              entryAdded,
              hyps: script.hyps,
            })
          : [];
      const allAdded = [...entryAdded, ...midAdded];
      const usedLemmas = invokedLemmas({
        block,
        stepById,
        graph,
      });
      const rawStepTexts = block.steps
        .map((sid) => stepById.get(sid)?.text)
        .filter((t) => t !== undefined);
      const branchView = view?.branch?.({
        id: stableId,
        goal: block.differentGoals ? "" : (entryGoal?.target ?? ""),
        newHyps: allAdded.map((h) => ({
          ...h,
        })),
        tactics: [...rawStepTexts],
        lemmas: [...usedLemmas],
        status,
        caseTag: humanPrimaryTag,
        rawCaseTag: rawPrimaryTag,
        depth,
        isRoot,
        isLeaf,
        times: block.times,
      });
      const badge = trustBadgeOf(block);
      if (branchView !== undefined) {
        if (block.times > 1) lines.push(`×${block.times}`);
        lines.push(clipLine(branchView.label, 120));
        if (branchView.detail !== undefined) {
          lines.push("────────");
          lines.push(clipLine(branchView.detail, 120));
        }
        if (badge !== undefined) lines.push(badge);
      } else if (tactics) {
        if (block.times > 1) {
          const foldedTags = block.tags
            .map((t) =>
              humanCaseTag(
                stripCasePrefix({
                  rawTag: t,
                  ancestorTags: ancestorRawTags,
                }),
              ),
            )
            .join(", ");
          lines.push(
            clipLine(
              `×${block.times}${foldedTags ? ` (${foldedTags})` : ""}`,
              LINE_WIDTH,
            ),
          );
        }
        const goalLines = [];
        if (!block.differentGoals) {
          const shownEntry = entryAdded
            .slice(0, BLOCK_HYPS)
            .map((h) => hypLine("+ ", h));
          const remainingBudget = Math.max(0, BLOCK_HYPS - shownEntry.length);
          const shownMid = midAdded
            .slice(0, remainingBudget)
            .map((h) => hypLine("+ ", h));
          const omittedHyps =
            allAdded.length - shownEntry.length - shownMid.length;
          for (const hl of shownEntry) goalLines.push(hl);
          if (
            entryGoal &&
            (!parentLastGoal || entryGoal.target !== parentLastGoal.target)
          ) {
            goalLines.push(clipLine(`⊢ ${entryGoal.target}`, LINE_WIDTH));
          }
          for (const hl of shownMid) goalLines.push(hl);
          if (omittedHyps > 0) {
            goalLines.push(
              `另有 ${omittedHyps} 条假设`,
            );
          }
        }
        for (const gl of goalLines) lines.push(gl);
        const tLines = tacticLines(block, stepById);
        if (goalLines.length > 0 && tLines.length > 0) lines.push("────────");
        for (const tl of tLines) lines.push(tl);
        if (badge !== undefined) lines.push(badge);
        if (lines.length === 0) lines.push("目标");
      } else {
        if (block.times > 1) {
          const foldedTags = block.tags
            .map((t) =>
              humanCaseTag(
                stripCasePrefix({
                  rawTag: t,
                  ancestorTags: ancestorRawTags,
                }),
              ),
            )
            .join(", ");
          lines.push(
            clipLine(
              `×${block.times}${foldedTags ? ` (${foldedTags})` : ""}`,
              LINE_WIDTH,
            ),
          );
        }
        const summaryLines = [];
        if (usedLemmas.length > 0) {
          const shown = usedLemmas.slice(0, 3).join(", ");
          const extra =
            usedLemmas.length > 3 ? ` (+${usedLemmas.length - 3})` : "";
          summaryLines.push(clipLine(`使用 ${shown}${extra}`, LINE_WIDTH));
        }
        if (badge !== undefined) {
          summaryLines.push(badge);
        } else if (isLeaf && blockAllowProven) {
          summaryLines.push("已证明");
        }
        const claimLines = [];
        if (!block.differentGoals) {
          const shownEntry = entryAdded
            .slice(0, BLOCK_HYPS)
            .map((h) => hypLine("+ ", h));
          const remainingBudget = Math.max(0, BLOCK_HYPS - shownEntry.length);
          const shownMid = midAdded
            .slice(0, remainingBudget)
            .map((h) => hypLine("+ ", h));
          const omittedHyps =
            allAdded.length - shownEntry.length - shownMid.length;
          for (const hl of shownEntry) claimLines.push(hl);
          if (
            entryGoal &&
            (isRoot ||
              !parentLastGoal ||
              entryGoal.target !== parentLastGoal.target ||
              (shownEntry.length === 0 &&
                shownMid.length === 0 &&
                summaryLines.length === 0))
          ) {
            claimLines.push(clipLine(entryGoal.target, LINE_WIDTH));
          }
          for (const hl of shownMid) claimLines.push(hl);
          if (omittedHyps > 0) {
            claimLines.push(
              `另有 ${omittedHyps} 条假设`,
            );
          }
        }
        for (const cl of claimLines) lines.push(cl);
        if (
          (claimLines.length > 0 || block.times > 1) &&
          summaryLines.length > 0
        ) {
          lines.push("────────");
        }
        for (const sl of summaryLines) lines.push(sl);
        if (lines.length === 0)
          lines.push(
            isLeaf ? (blockAllowProven ? "已证明" : "尚未核验") : "子分支",
          );
      }
      const classes = [];
      if (isRoot) {
        if (rootWhere === "termination") classes.push("termRoot");
        else
          classes.push(
            isPartial || rootWhere === "term" ? "subRoot" : "goalRoot",
          );
      }
      if (block.marks.has("error")) classes.push("error");
      else if (block.marks.has("sorry")) classes.push("sorry");
      else if (block.marks.has("open")) classes.push("open");
      else if (block.marks.has("restsOn")) classes.push("restsOn");
      else if (block.times > 1) classes.push("folded");
      else if (isLeaf && !isRoot && blockAllowProven) classes.push("closed");
      for (const cls of classes) usedClasses.add(cls);
      const shape =
        block.marks.has("error") ||
        block.marks.has("sorry") ||
        block.marks.has("open")
          ? "hexagon"
          : isRoot || (isLeaf && block.marks.size === 0)
            ? "round"
            : "box";
      nodes.push({
        id,
        lines,
        shape,
        classes,
      });
    }
    if (parentId !== undefined) {
      let edgeLabel;
      if (block.tags.length > 0) {
        const rendered = block.tags.map((rawTag) => {
          const stripped = stripCasePrefix({
            rawTag,
            ancestorTags: ancestorRawTags,
          });
          const custom = view?.caseLabel?.(stripped, {
            id: stableId,
            rawTag,
            parentTag: ancestorRawTags[ancestorRawTags.length - 1],
            goal: entryGoal?.target ?? "",
            status,
            isLeaf,
          });
          return custom ?? humanCaseTag(stripped);
        });
        const hasCustom = view?.caseLabel !== undefined;
        edgeLabel = clipLine(rendered.join(", "), hasCustom ? 64 : 36);
      }
      const thick = hasSubtreeMark(block) || block.errorLabel !== undefined;
      edges.push({
        from: parentId,
        to: id,
        label: edgeLabel,
        dotted: false,
        thick,
      });
    }
    const nextAncestors =
      rawPrimaryTag !== undefined
        ? [...ancestorRawTags, rawPrimaryTag]
        : ancestorRawTags;
    const nextAncestorTainted =
      ancestorTainted || block.marks.size > 0 || block.errorLabel !== undefined;
    for (const [ci, child] of block.into.entries()) {
      emitBlock({
        block: child,
        stableId: `${stableId}.${ci}`,
        parentId: id,
        parentLastGoal: lastGoal ?? entryGoal,
        ancestorRawTags: nextAncestors,
        ancestorTainted: nextAncestorTainted,
        depth: depth + 1,
        isRoot: false,
        rootWhere,
        groupNodes,
      });
    }
  };
  for (const [i, entry] of budgeted.roots.entries()) {
    const groupNodes = [];
    const rootStableId = budgeted.roots.length === 1 ? "root" : `root${i}`;
    emitBlock({
      block: entry.block,
      stableId: rootStableId,
      parentId: undefined,
      parentLastGoal: undefined,
      ancestorRawTags: [],
      ancestorTainted: false,
      depth: 0,
      isRoot: true,
      rootWhere: entry.root.where,
      groupNodes,
    });
    if (budgeted.roots.length > 1) {
      const title =
        entry.root.where === "termination"
          ? "终止性证明"
          : entry.root.where === "term"
            ? `子证明 ${i + 1}`
            : `分支 ${i + 1}`;
      groups.push({
        title,
        nodes: groupNodes,
      });
    }
  }
  const restsOnLegend = restsOnBadge(usedRestsOnKinds);
  const foldedLegend = anyDifferentGoalFold
    ? "已折叠的分支（步骤相同）"
    : "重复的相同分支";
  const legendSpecs = [
    ["定理", "goalRoot"],
    ["子证明根节点", "subRoot"],
    ["终止性目标", "termRoot"],
    ["已证明", "closed"],
    ["未证缺口（sorry）", "sorry"],
    ["失败步骤", "error"],
    ["开放目标", "open"],
    [restsOnLegend, "restsOn"],
    [foldedLegend, "folded"],
    ["已折叠的细节", "stub"],
  ];
  const legend = legendSpecs
    .filter(([, cls]) => usedClasses.has(cls))
    .map(([text, cls]) => ({
      text,
      cls,
    }));
  if (isPartial) {
    legend.push({
      text: "部分证明：图中省略项模式的部分",
      cls: "note",
    });
  }
  const defaultTitle = `${shortName(facts.target)} · 证明树`;
  return {
    title: view?.title?.proof ?? defaultTitle,
    nodes,
    edges,
    groups,
    legend,
  };
}
