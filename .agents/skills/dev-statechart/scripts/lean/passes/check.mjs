import { byText } from "../ir.mjs";
export function checkAxioms(input) {
  const { facts, graph } = input;
  const drawn = new Set();
  const seen = new Set();
  const stack = [graph.target];
  while (stack.length > 0) {
    const name = stack.pop();
    if (seen.has(name)) continue;
    seen.add(name);
    const lemma = graph.lemmas.get(name);
    if (!lemma) continue;
    if (lemma.decl.kind === "axiom") drawn.add(lemma.decl.name);
    for (const ax of lemma.axioms) drawn.add(ax);
    for (const edge of lemma.to) stack.push(edge.name);
  }
  const expected = new Set(facts.axioms);
  const missing = [...expected].filter((ax) => !drawn.has(ax)).sort(byText);
  const extra = [...drawn].filter((ax) => !expected.has(ax)).sort(byText);
  if (missing.length > 0 || extra.length > 0) {
    const parts = [];
    if (missing.length > 0) parts.push(`缺少 [${missing.join(", ")}]`);
    if (extra.length > 0) parts.push(`多出 [${extra.join(", ")}]`);
    throw new Error(
      `${facts.target} 的公理一致性检查失败：引理图与 Lean.collectAxioms 的结果不一致（${parts.join("，")}）。`,
    );
  }
}
export function checkTree(input) {
  const { script, tree } = input;
  const goalById = new Map();
  for (const g of script.goals) goalById.set(g.id, g);
  const parentOf = new Map();
  const visiting = new Set();
  const walk = (gid, parent) => {
    const goal = goalById.get(gid);
    if (!goal) throw new Error(`证明树一致性检查失败：未知目标 ${gid}。`);
    if (goal.final === "gone") {
      throw new Error(
        `证明树一致性检查失败：可达目标 ${gid} 在根 MetavarContext 中已消失。`,
      );
    }
    if (visiting.has(gid)) {
      throw new Error(`证明树一致性检查失败：经过目标 ${gid} 时出现循环。`);
    }
    const existing = parentOf.get(gid);
    if (existing !== undefined) {
      throw new Error(
        `证明树一致性检查失败：目标 ${gid} 有多个父目标（${String(existing)}、${String(parent)}）。`,
      );
    }
    parentOf.set(gid, parent);
    const close = tree.closes.get(gid);
    if (close) {
      if (goal.final === "open") {
        throw new Error(
          `证明树一致性检查失败：目标 ${gid} 已被步骤 ${close.step} 闭合，但在根 MetavarContext 中仍为开放。`,
        );
      }
      visiting.add(gid);
      for (const child of close.opens) walk(child, gid);
      visiting.delete(gid);
    } else if (goal.final === "assigned" && goal.closedBy === "proof") {
      throw new Error(
        `证明树一致性检查失败：叶子目标 ${gid} 在根 MetavarContext 中已证明，但找不到闭合步骤。`,
      );
    }
  };
  for (const root of tree.roots) walk(root.goal, "root");
}
