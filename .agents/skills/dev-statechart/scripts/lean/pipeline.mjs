import { buildLemmaChart } from "./backends/lemma-chart.mjs";
import { renderFlow } from "./backends/mermaid.mjs";
import { buildProofChart } from "./backends/proof-chart.mjs";
import { buildReport } from "./backends/report.mjs";
import { spanContainsPlace } from "./ir.mjs";
import { attribute } from "./passes/attribute.mjs";
import { buildBlocks } from "./passes/blocks.mjs";
import { budgetBlocks, budgetLemmas } from "./passes/budget.mjs";
import { checkAxioms, checkTree } from "./passes/check.mjs";
import { contract } from "./passes/contract.mjs";
import { foldSiblings } from "./passes/fold.mjs";
import { inlineBlocks } from "./passes/inline.mjs";
import { analyzeProofMarks } from "./passes/mark.mjs";
import { reduceLemmas } from "./passes/reduce.mjs";
import { analyzeTrust } from "./passes/trust.mjs";
import { applyLemmaView } from "./passes/view-lemmas.mjs";
function hasMarkInBlock(block, mark) {
  if (block.marks.has(mark)) return true;
  return block.into.some((child) => hasMarkInBlock(child, mark));
}
export function compileLean(facts, options = {}) {
  const { view, tactics = false } = options;
  const contracted = contract(facts);
  checkAxioms({
    facts,
    graph: contracted,
  });
  const initialTrust = analyzeTrust(contracted);
  const applied = applyLemmaView({
    graph: contracted,
    trust: initialTrust,
    view,
  });
  if (applied.hiddenCount > 0)
    checkAxioms({
      facts,
      graph: applied.graph,
    });
  const trust =
    applied.hiddenCount > 0 ? analyzeTrust(applied.graph) : initialTrust;
  const reduced = reduceLemmas({
    graph: applied.graph,
    trust,
  });
  checkAxioms({
    facts,
    graph: reduced,
  });
  const budgetedLemmas = budgetLemmas({
    graph: reduced,
    trust,
  });
  const lemmaFlow = buildLemmaChart({
    budgeted: budgetedLemmas,
    trust,
    facts,
    hiddenByView: applied.hiddenCount,
    view,
    viewLabels: applied.labels,
    viewGroups: applied.groups,
  });
  const lemmasMmd = renderFlow(lemmaFlow);
  let tree;
  let allBlocks;
  let budgetedProof;
  let proofMmd;
  let hasOpenGoals = false;
  let hasProofFindings = false;
  const hasErrors = facts.messages.some(
    (m) => m.severity === "error" && spanContainsPlace(facts.targetSpan, m.at),
  );
  const targetHasDoubt =
    trust.paths.length > 0 || (trust.below.get(facts.target)?.length ?? 0) > 0;
  if (
    facts.script &&
    facts.script.roots.length > 0 &&
    facts.script.steps.length > 0
  ) {
    tree = attribute(facts.script);
    checkTree({
      script: facts.script,
      tree,
    });
    const rawBlocks = buildBlocks(tree);
    const { roots: marked, unattributedDoubt } = analyzeProofMarks({
      roots: rawBlocks,
      script: facts.script,
      tree,
      facts,
      trust: initialTrust,
    });
    const inlined = inlineBlocks({
      roots: marked,
      script: facts.script,
    });
    allBlocks = foldSiblings({
      roots: inlined,
      script: facts.script,
    });
    budgetedProof = budgetBlocks({
      roots: allBlocks,
    });
    hasOpenGoals = budgetedProof.roots.some((r) =>
      hasMarkInBlock(r.block, "open"),
    );
    hasProofFindings = budgetedProof.roots.some(
      (r) =>
        hasMarkInBlock(r.block, "open") ||
        hasMarkInBlock(r.block, "sorry") ||
        hasMarkInBlock(r.block, "error") ||
        hasMarkInBlock(r.block, "restsOn"),
    );
    const targetClean =
      !targetHasDoubt && !hasErrors && !hasOpenGoals && !hasProofFindings;
    const proofFlow = buildProofChart({
      budgeted: budgetedProof,
      script: facts.script,
      facts,
      graph: contracted,
      targetClean,
      allowProven: !unattributedDoubt,
      tactics,
      view,
    });
    proofMmd = renderFlow(proofFlow);
  }
  const reasons = [];
  if (trust.paths.length > 0) {
    reasons.push(
      `${trust.paths.length} 条疑点依赖路径`,
    );
  }
  if (hasOpenGoals) reasons.push("开放目标");
  if (hasErrors) reasons.push("失败步骤");
  if (hasProofFindings && reasons.length === 0)
    reasons.push("未证步骤");
  const verdict = {
    clean: !targetHasDoubt && !hasErrors && !hasOpenGoals && !hasProofFindings,
    reasons,
  };
  const report = buildReport({
    facts,
    graph: reduced,
    budgetedLemmas,
    trust,
    verdict,
    hiddenByView: applied.hiddenCount,
    script: facts.script,
    tree,
    allBlocks,
    budgetedBlocks: budgetedProof,
  });
  const exit = verdict.clean ? 0 : 1;
  const files = new Map();
  files.set("report.md", report);
  files.set("lemmas.mmd", lemmasMmd);
  if (proofMmd !== undefined) files.set("proof.mmd", proofMmd);
  files.set("facts.json", JSON.stringify(facts, null, 2));
  return {
    report,
    files,
    exit,
  };
}
