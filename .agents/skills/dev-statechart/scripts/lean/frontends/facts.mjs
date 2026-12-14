import { DECL_KINDS, FORMAT_VERSION } from "../ir.mjs";
const KIND_SET = new Set(DECL_KINDS);
const fail = (where, expected) => {
  throw new Error(`Lean 事实的 JSON 无效，字段 ${where} 应为${expected}。`);
};
const isObj = (v) => typeof v === "object" && v !== null && !Array.isArray(v);
const obj = (v, where) => (isObj(v) ? v : fail(where, "对象"));
const str = (v, where) => (typeof v === "string" ? v : fail(where, "字符串"));
const optStr = (v, where) =>
  v === null || v === undefined ? undefined : str(v, where);
const bool = (v, where) =>
  typeof v === "boolean" ? v : fail(where, "布尔值");
const int = (v, where) =>
  typeof v === "number" && Number.isInteger(v) ? v : fail(where, "整数");
const optInt = (v, where) =>
  v === null || v === undefined ? undefined : int(v, where);
const arr = (v, where) => (Array.isArray(v) ? v : fail(where, "数组"));
const strArr = (v, where) =>
  arr(v, where).map((item, i) => str(item, `${where}[${i}]`));
const intArr = (v, where) =>
  arr(v, where).map((item, i) => int(item, `${where}[${i}]`));
const declKind = (v, where) => {
  const s = str(v, where);
  if (!KIND_SET.has(s)) fail(where, `${DECL_KINDS.join("、")} 中的一种`);
  return s;
};
const place = (v, where) => {
  const o = obj(v, where);
  return {
    line: int(o.line, `${where}.line`),
    column: int(o.column, `${where}.column`),
  };
};
const optPlace = (v, where) =>
  v === null || v === undefined ? undefined : place(v, where);
const span = (v, where) => {
  const o = obj(v, where);
  return {
    line: int(o.line, `${where}.line`),
    column: int(o.column, `${where}.column`),
    endLine: int(o.endLine, `${where}.endLine`),
    endColumn: int(o.endColumn, `${where}.endColumn`),
  };
};
const sorryUse = (v, where) => {
  const o = obj(v, where);
  const owner = optStr(o.in, `${where}.in`);
  return {
    synthetic: bool(o.synthetic, `${where}.synthetic`),
    at: optPlace(o.at, `${where}.at`),
    ...(owner !== undefined
      ? {
          in: owner,
        }
      : {}),
  };
};
const decl = (v, where) => {
  const o = obj(v, where);
  return {
    name: str(o.name, `${where}.name`),
    userName: str(o.userName, `${where}.userName`),
    kind: declKind(o.kind, `${where}.kind`),
    visible: bool(o.visible, `${where}.visible`),
    isUserDef: bool(o.isUserDef, `${where}.isUserDef`),
    module: str(o.module, `${where}.module`),
    line: optInt(o.line, `${where}.line`),
    doc: optStr(o.doc, `${where}.doc`),
    statement: str(o.statement, `${where}.statement`),
    group: strArr(o.group, `${where}.group`),
    uses: strArr(o.uses, `${where}.uses`),
    sorries: arr(o.sorries, `${where}.sorries`).map((item, i) =>
      sorryUse(item, `${where}.sorries[${i}]`),
    ),
  };
};
const outside = (v, where) => {
  const o = obj(v, where);
  return {
    name: str(o.name, `${where}.name`),
    kind: declKind(o.kind, `${where}.kind`),
    home: str(o.home, `${where}.home`),
    axioms: strArr(o.axioms, `${where}.axioms`),
  };
};
const hyp = (v, where) => {
  const o = obj(v, where);
  return {
    name: str(o.name, `${where}.name`),
    type: str(o.type, `${where}.type`),
    value: optStr(o.value, `${where}.value`),
  };
};
const goalFinal = (v, where) => {
  const s = str(v, where);
  if (s === "assigned" || s === "open" || s === "gone") return s;
  return fail(where, "assigned、open 或 gone");
};
const goalClosedBy = (v, where) => {
  if (v === null || v === undefined) return undefined;
  const s = str(v, where);
  if (s === "proof" || s === "sorry" || s === "error") return s;
  return fail(where, "proof、sorry、error 或 null");
};
const goal = (v, where) => {
  const o = obj(v, where);
  return {
    id: int(o.id, `${where}.id`),
    tag: optStr(o.tag, `${where}.tag`),
    hyps: intArr(o.hyps, `${where}.hyps`),
    target: str(o.target, `${where}.target`),
    final: goalFinal(o.final, `${where}.final`),
    closedBy: goalClosedBy(o.closedBy, `${where}.closedBy`),
  };
};
const step = (v, where) => {
  const o = obj(v, where);
  return {
    id: int(o.id, `${where}.id`),
    kind: str(o.kind, `${where}.kind`),
    text: str(o.text, `${where}.text`),
    span: span(o.span, `${where}.span`),
    names: strArr(o.names, `${where}.names`),
  };
};
const reachEntry = (v, where) => {
  const pair = arr(v, where);
  if (pair.length !== 2) fail(where, "[goalId, goalId[]] 二元组");
  return [int(pair[0], `${where}[0]`), intArr(pair[1], `${where}[1]`)];
};
const event = (v, where) => {
  const o = obj(v, where);
  return {
    step: int(o.step, `${where}.step`),
    before: intArr(o.before, `${where}.before`),
    after: intArr(o.after, `${where}.after`),
    assigned: intArr(o.assigned, `${where}.assigned`),
    declared: intArr(o.declared, `${where}.declared`),
    reach: arr(o.reach, `${where}.reach`).map((item, i) =>
      reachEntry(item, `${where}.reach[${i}]`),
    ),
    children: arr(o.children, `${where}.children`).map((item, i) =>
      event(item, `${where}.children[${i}]`),
    ),
  };
};
const root = (v, where) => {
  const o = obj(v, where);
  const w = str(o.where, `${where}.where`);
  if (w === "body" || w === "term" || w === "termination") {
    return {
      goal: int(o.goal, `${where}.goal`),
      where: w,
    };
  }
  return fail(`${where}.where`, "body、term 或 termination");
};
const script = (v, where) => {
  const o = obj(v, where);
  const partial =
    o.partial === undefined || o.partial === null
      ? false
      : bool(o.partial, `${where}.partial`);
  return {
    bodyText: str(o.bodyText, `${where}.bodyText`),
    roots: arr(o.roots, `${where}.roots`).map((item, i) =>
      root(item, `${where}.roots[${i}]`),
    ),
    goals: arr(o.goals, `${where}.goals`).map((item, i) =>
      goal(item, `${where}.goals[${i}]`),
    ),
    hyps: arr(o.hyps, `${where}.hyps`).map((item, i) =>
      hyp(item, `${where}.hyps[${i}]`),
    ),
    steps: arr(o.steps, `${where}.steps`).map((item, i) =>
      step(item, `${where}.steps[${i}]`),
    ),
    events: arr(o.events, `${where}.events`).map((item, i) =>
      event(item, `${where}.events[${i}]`),
    ),
    partial,
  };
};
const message = (v, where) => {
  const o = obj(v, where);
  const sev = str(o.severity, `${where}.severity`);
  if (sev === "error" || sev === "warning") {
    return {
      severity: sev,
      at: place(o.at, `${where}.at`),
      text: str(o.text, `${where}.text`),
    };
  }
  return fail(`${where}.severity`, "error 或 warning");
};
export function readFacts(raw) {
  const o = obj(raw, "root");
  if (o.format !== FORMAT_VERSION) fail("format", `${FORMAT_VERSION}`);
  return {
    format: FORMAT_VERSION,
    lean: str(o.lean, "lean"),
    file: str(o.file, "file"),
    module: str(o.module, "module"),
    package: optStr(o.package, "package"),
    target: str(o.target, "target"),
    targetSpan: span(o.targetSpan, "targetSpan"),
    axioms: strArr(o.axioms, "axioms"),
    decls: arr(o.decls, "decls").map((item, i) => decl(item, `decls[${i}]`)),
    outside: arr(o.outside, "outside").map((item, i) =>
      outside(item, `outside[${i}]`),
    ),
    script:
      o.script === null || o.script === undefined
        ? undefined
        : script(o.script, "script"),
    messages: arr(o.messages, "messages").map((item, i) =>
      message(item, `messages[${i}]`),
    ),
  };
}
export function parseFacts(text) {
  let parsed;
  try {
    parsed = JSON.parse(text);
  } catch (error) {
    throw new Error(
      `无法解析 Lean 事实 JSON：${error instanceof Error ? error.message : String(error)}`,
      {
        cause: error,
      },
    );
  }
  return readFacts(parsed);
}
