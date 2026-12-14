export const FORMAT_VERSION = 1;
export const SUPPORTED_LEAN = "v4.34.1";
export const STANDARD_AXIOMS = ["propext", "Classical.choice", "Quot.sound"];
export const COMPILER_AXIOMS = [
  "Lean.ofReduceBool",
  "Lean.ofReduceNat",
  "Lean.trustCompiler",
];
export const LEMMA_NODES = 60;
export const PROOF_BLOCKS = 40;
export const BLOCK_LINES = 8;
export const BLOCK_HYPS = 3;
export const LINE_WIDTH = 64;
export const DECL_KINDS = [
  "theorem",
  "axiom",
  "def",
  "opaque",
  "inductive",
  "constructor",
  "recursor",
  "quot",
];
export const leanViewChecked = Symbol("leanViewChecked");
const STANDARD_SET = new Set(STANDARD_AXIOMS);
const COMPILER_SET = new Set(COMPILER_AXIOMS);
const NATIVE_AXIOM_RE = /(?:^|\.)_native\.[^.]+\.ax(?:_\d+)?$/;
const STANDARD_CASE_TAGS = {
  mp: "正向",
  mpr: "反向",
  inl: "左分支",
  inr: "右分支",
  zero: "基础情形",
  succ: "归纳步骤",
  nil: "空列表",
  cons: "非空列表",
  true: "为真时",
  false: "为假时",
};
export const byText = (a, b) => (a < b ? -1 : a > b ? 1 : 0);
export const list = (items, join = "and") =>
  items.length <= 2
    ? items.join(` ${join} `)
    : `${items.slice(0, -1).join(", ")}, ${join} ${items[items.length - 1]}`;
export const isStandardAxiom = (name) => STANDARD_SET.has(name);
export const isCompilerAxiom = (name) => COMPILER_SET.has(name);
export const isNativeAxiom = (name) =>
  COMPILER_SET.has(name) || NATIVE_AXIOM_RE.test(name);
export const isSyntheticNativeAx = (name) => NATIVE_AXIOM_RE.test(name);
export const sortUnique = (items) => [...new Set(items)].sort(byText);
export const must = (map, key) => {
  const value = map.get(key);
  if (value === undefined) throw new Error(`找不到键 ${String(key)}。`);
  return value;
};
export const append = (map, key, value) => {
  const listValue = map.get(key);
  if (listValue) listValue.push(value);
  else map.set(key, [value]);
};
export const edgeKey = (edge) => `${edge.from}\0${edge.to}`;
export const shortName = (name) => {
  const parts = name.split(".");
  return parts[parts.length - 1] ?? name;
};
export const firstSentence = (doc) => {
  const clean = doc.replace(/\s+/g, " ").trim();
  const match = clean.match(/^(.+?[.!?])(?:\s|$)/);
  return match ? match[1] : clean;
};
export const clipLine = (text, width = LINE_WIDTH) => {
  const clean = text.replace(/\s+/g, " ").trim();
  const points = Array.from(clean);
  if (points.length <= width) return clean;
  const maxContent = Math.max(1, width - 1);
  if (points[maxContent] === " ") {
    return `${points
      .slice(0, maxContent)
      .join("")
      .replace(/[,:;([-]+$/, "")
      .trimEnd()}…`;
  }
  const slice = points.slice(0, maxContent);
  const lastSpace = slice.lastIndexOf(" ");
  if (lastSpace > 0) {
    return `${slice
      .slice(0, lastSpace)
      .join("")
      .replace(/[,:;([-]+$/, "")
      .trimEnd()}…`;
  }
  return `${slice.join("")}…`;
};
export const summarizeDoc = (doc, width = LINE_WIDTH) => {
  const clean = firstSentence(doc)
    .replaceAll("`", "")
    .replace(/\s+/g, " ")
    .trim();
  const points = Array.from(clean);
  if (points.length <= width) return clean;
  const colonAt = clean.indexOf(": ");
  if (colonAt >= 0) {
    const prefix = clean.slice(0, colonAt).trimEnd();
    const prefixLen = Array.from(prefix).length;
    if (prefixLen >= 12 && prefixLen <= width) return prefix;
  }
  return clipLine(clean, width);
};
export const stripCasePrefix = (input) => {
  let best = input.rawTag;
  let longest = -1;
  for (const anc of input.ancestorTags) {
    if (!anc) continue;
    const prefix = `${anc}.`;
    if (input.rawTag.startsWith(prefix) && prefix.length > longest) {
      longest = prefix.length;
      best = input.rawTag.slice(prefix.length);
    }
  }
  return best;
};
export const humanCaseTag = (tag) =>
  tag
    .split(".")
    .map((segment) => Object.hasOwn(STANDARD_CASE_TAGS, segment) ? STANDARD_CASE_TAGS[segment] : segment)
    .join(" / ");
export const formatPlace = (at) => (at ? `${at.line}:${at.column}` : "");
export const placeLeq = (a, b) =>
  a.line < b.line || (a.line === b.line && a.column <= b.column);
export const spanContainsPlace = (span, at) =>
  placeLeq(
    {
      line: span.line,
      column: span.column,
    },
    at,
  ) &&
  placeLeq(at, {
    line: span.endLine,
    column: span.endColumn,
  });
export const spanContainsSpan = (outer, inner) =>
  placeLeq(
    {
      line: outer.line,
      column: outer.column,
    },
    {
      line: inner.line,
      column: inner.column,
    },
  ) &&
  placeLeq(
    {
      line: inner.endLine,
      column: inner.endColumn,
    },
    {
      line: outer.endLine,
      column: outer.endColumn,
    },
  );
export const spanStrictlyInside = (outer, inner) =>
  spanContainsSpan(outer, inner) &&
  (outer.line !== inner.line ||
    outer.column !== inner.column ||
    outer.endLine !== inner.endLine ||
    outer.endColumn !== inner.endColumn);
export const spanSize = (span) =>
  (span.endLine - span.line) * 10000 + (span.endColumn - span.column);
export const hasSubtreeMark = (block) => {
  if (block.marks.size > 0) return true;
  for (const child of block.into) {
    if (hasSubtreeMark(child)) return true;
  }
  return false;
};
export const trustStatusOf = (input) => {
  if (input.own.some((d) => d.kind === "error")) return "error";
  if (input.own.some((d) => d.kind === "sorry")) return "sorry";
  if (input.own.some((d) => d.kind === "native")) return "native";
  if (input.own.some((d) => d.kind === "axiom")) return "axiom";
  if (input.below.length > 0) return "restsOn";
  return "clean";
};
export const branchStatusOf = (marks) => {
  if (marks.has("error")) return "error";
  if (marks.has("sorry")) return "sorry";
  if (marks.has("open")) return "open";
  if (marks.has("restsOn")) return "restsOn";
  return "clean";
};
export const doubtKey = (d) => {
  switch (d.kind) {
    case "sorry":
    case "error":
      return `${d.kind}\0${d.in}\0${d.at ? `${d.at.line}:${d.at.column}` : ""}`;
    case "axiom":
    case "native":
      return `${d.kind}\0${d.name}`;
    default: {
      const _exhaustive = d;
      return _exhaustive;
    }
  }
};
export const formatDoubt = (d) => {
  switch (d.kind) {
    case "sorry":
      return d.at
        ? `${d.in} 有未证缺口（sorry） (${d.at.line}:${d.at.column})`
        : `${d.in} 有未证缺口（sorry）`;
    case "error":
      return d.at
        ? `${d.in} 有失败步骤 (${d.at.line}:${d.at.column})`
        : `${d.in} 有失败步骤`;
    case "native":
      return `未经内核核验的原生计算（${d.name}）`;
    case "axiom":
      return `自定义公理 ${d.name}`;
    default: {
      const _exhaustive = d;
      return _exhaustive;
    }
  }
};
