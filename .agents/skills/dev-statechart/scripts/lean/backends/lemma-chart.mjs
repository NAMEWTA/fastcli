import {
  byText,
  clipLine,
  edgeKey,
  isSyntheticNativeAx,
  LINE_WIDTH,
  shortName,
  summarizeDoc,
} from "../ir.mjs";
function displayNames(target, names, userNames) {
  const targetUser = userNames.get(target) ?? target;
  const dot = targetUser.indexOf(".");
  const prefix = dot === -1 ? "" : targetUser.slice(0, dot + 1);
  const counts = new Map();
  const stripped = new Map();
  for (const name of names) {
    const u = userNames.get(name) ?? name;
    const s = prefix && u.startsWith(prefix) ? u.slice(prefix.length) : u;
    stripped.set(name, s);
    counts.set(s, (counts.get(s) ?? 0) + 1);
  }
  const out = new Map();
  for (const name of names) {
    const s = stripped.get(name) ?? name;
    out.set(name, (counts.get(s) ?? 0) > 1 ? (userNames.get(name) ?? name) : s);
  }
  return out;
}
function doubtSummary(doubts, ownerUserName) {
  const tags = [];
  if (doubts.some((d) => d.kind === "error")) tags.push("失败步骤");
  const sorryDoubts = doubts.filter((d) => d.kind === "sorry");
  if (sorryDoubts.length > 0) {
    const otherOwners = [
      ...new Set(
        sorryDoubts.map((d) => d.in).filter((o) => o !== ownerUserName),
      ),
    ].sort(byText);
    if (
      otherOwners.length > 0 &&
      sorryDoubts.every((d) => d.in !== ownerUserName)
    ) {
      tags.push(
        clipLine(
          `未证缺口（${otherOwners.join("、")} 中的 sorry）`,
          LINE_WIDTH,
        ),
      );
    } else {
      tags.push("未证缺口（sorry）");
    }
  }
  if (doubts.some((d) => d.kind === "native"))
    tags.push("未经内核核验的原生计算");
  if (doubts.some((d) => d.kind === "axiom")) tags.push("自定义公理");
  return tags.length > 0 ? tags.join(", ") : undefined;
}
function doubtPathLegendLabel(kinds) {
  const parts = [];
  if (kinds.has("sorry")) parts.push("未证缺口");
  if (kinds.has("error")) parts.push("失败步骤");
  if (kinds.has("axiom")) parts.push("自定义公理");
  if (kinds.has("native")) parts.push("native_decide");
  if (parts.length === 0) return "依赖未证缺口";
  return `依赖${parts.join(" / ")}`;
}
export function buildLemmaChart(input) {
  const {
    budgeted,
    trust,
    facts,
    hiddenByView = 0,
    view,
    viewLabels,
    viewGroups,
  } = input;
  const { graph, kept, hidden } = budgeted;
  const ordered = [
    graph.target,
    ...[...kept].filter((n) => n !== graph.target).sort(byText),
  ];
  const userNames = new Map();
  for (const name of ordered) {
    const lemma = graph.lemmas.get(name);
    if (lemma) userNames.set(name, lemma.decl.userName);
  }
  const shortLabels = displayNames(graph.target, ordered, userNames);
  const doubtEdges = new Set();
  for (const entry of trust.paths) {
    for (let i = 0; i + 1 < entry.path.length; i++) {
      doubtEdges.add(
        edgeKey({
          from: entry.path[i],
          to: entry.path[i + 1],
        }),
      );
    }
  }
  const ids = new Map();
  let nextId = 0;
  for (const name of ordered) ids.set(name, `n${nextId++}`);
  const nodes = [];
  const edges = [];
  const usedClasses = new Set();
  const doubtPathKinds = new Set();
  for (const name of ordered) {
    const lemma = graph.lemmas.get(name);
    if (!lemma) continue;
    const id = ids.get(name);
    const ownDoubts = trust.own.get(name) ?? [];
    const belowDoubts = trust.below.get(name) ?? [];
    const customLabel = viewLabels?.get(name);
    const shortDisplay =
      shortLabels.get(name) ?? shortName(lemma.decl.userName);
    const lines = [];
    if (customLabel !== undefined) {
      lines.push(clipLine(customLabel, 120));
    } else if (isSyntheticNativeAx(lemma.decl.name)) {
      lines.push("native_decide 检查");
    } else if (lemma.decl.doc) {
      lines.push(summarizeDoc(lemma.decl.doc, LINE_WIDTH));
      lines.push(clipLine(shortDisplay, LINE_WIDTH));
    } else {
      lines.push(clipLine(shortDisplay, LINE_WIDTH));
    }
    const badge = doubtSummary(ownDoubts, lemma.decl.userName);
    if (badge) lines.push(badge);
    const classes = [];
    if (name === graph.target) classes.push("target");
    if (ownDoubts.some((d) => d.kind === "error")) classes.push("error");
    else if (ownDoubts.some((d) => d.kind === "sorry")) classes.push("sorry");
    else if (ownDoubts.some((d) => d.kind === "native")) classes.push("native");
    else if (ownDoubts.some((d) => d.kind === "axiom")) classes.push("axiom");
    else if (belowDoubts.length > 0 && name !== graph.target) {
      classes.push("doubtPath");
      for (const d of belowDoubts) doubtPathKinds.add(d.kind);
    }
    for (const cls of classes) usedClasses.add(cls);
    const shape =
      name === graph.target
        ? "round"
        : ownDoubts.length > 0 || lemma.decl.kind === "axiom"
          ? "hexagon"
          : "box";
    nodes.push({
      id,
      lines,
      shape,
      classes,
    });
    for (const edge of lemma.to) {
      if (!kept.has(edge.name)) continue;
      const toId = ids.get(edge.name);
      const thick = doubtEdges.has(
        edgeKey({
          from: name,
          to: edge.name,
        }),
      );
      const dotted = edge.through === "definition";
      edges.push({
        from: id,
        to: toId,
        label: dotted ? "经过定义" : undefined,
        dotted,
        thick,
      });
    }
    const cutCount = hidden.get(name) ?? 0;
    if (cutCount > 0) {
      const stubId = `n${nextId++}`;
      usedClasses.add("stub");
      nodes.push({
        id: stubId,
        lines: [`另有 ${cutCount} 个引理`],
        shape: "stub",
        classes: ["stub"],
      });
      edges.push({
        from: id,
        to: stubId,
        label: undefined,
        dotted: true,
        thick: false,
      });
    }
  }
  const groups = [];
  const assignedToGroup = new Set();
  const hasCustomGroups = viewGroups !== undefined && viewGroups.size > 0;
  if (hasCustomGroups) {
    const byCustom = new Map();
    for (const name of ordered) {
      const custom = viewGroups.get(name);
      if (custom === undefined) continue;
      assignedToGroup.add(name);
      if (custom === null) continue;
      const list = byCustom.get(custom);
      if (list) list.push(ids.get(name));
      else byCustom.set(custom, [ids.get(name)]);
    }
    for (const [title, members] of byCustom) {
      if (members.length > 0)
        groups.push({
          title,
          nodes: members,
        });
    }
  }
  const mutualSeen = new Set();
  for (const name of ordered) {
    if (assignedToGroup.has(name)) continue;
    const lemma = graph.lemmas.get(name);
    if (!lemma || lemma.decl.group.length <= 1) continue;
    const key = [...lemma.decl.group].sort(byText).join("\0");
    if (mutualSeen.has(key)) continue;
    mutualSeen.add(key);
    const members = lemma.decl.group
      .filter((m) => kept.has(m) && !assignedToGroup.has(m))
      .map((m) => ids.get(m));
    if (members.length > 1) {
      for (const m of lemma.decl.group) if (kept.has(m)) assignedToGroup.add(m);
      groups.push({
        title: "相互递归的定义",
        nodes: members,
      });
    }
  }
  if (!hasCustomGroups) {
    const byModule = new Map();
    for (const name of ordered) {
      if (assignedToGroup.has(name)) continue;
      const lemma = graph.lemmas.get(name);
      if (!lemma) continue;
      const list = byModule.get(lemma.decl.module);
      if (list) list.push(ids.get(name));
      else byModule.set(lemma.decl.module, [ids.get(name)]);
    }
    if (byModule.size > 1) {
      for (const mod of [...byModule.keys()].sort(byText)) {
        const members = byModule.get(mod);
        if (members.length > 0)
          groups.push({
            title: mod,
            nodes: members,
          });
      }
    }
  }
  const legendSpecs = [
    ["定理", "target"],
    ["未证缺口（sorry）", "sorry"],
    ["失败步骤", "error"],
    ["未经内核核验的原生计算", "native"],
    ["自定义公理", "axiom"],
    [doubtPathLegendLabel(doubtPathKinds), "doubtPath"],
    ["已折叠的细节", "stub"],
  ];
  const legend = legendSpecs
    .filter(([, cls]) => usedClasses.has(cls))
    .map(([text, cls]) => ({
      text,
      cls,
    }));
  if (edges.length > 0) {
    legend.push({
      text: "箭头指向所用的引理",
      cls: "note",
    });
  }
  if (hiddenByView > 0) {
    legend.push({
      text: `视图隐藏 ${hiddenByView} 个辅助引理`,
      cls: "note",
    });
  }
  const defaultTitle = `${shortName(facts.target)} · 引理依赖图`;
  return {
    title: view?.title?.lemmas ?? defaultTitle,
    nodes,
    edges,
    groups,
    legend,
  };
}
