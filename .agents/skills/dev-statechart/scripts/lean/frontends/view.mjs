import { inspect as inspectValue } from "node:util";
import { leanViewChecked } from "../ir.mjs";
const VIEW_EXPORTS = ["title", "lemma", "group", "branch", "caseLabel"];
const TITLE_KEYS = ["lemmas", "proof"];
const LEMMA_KEYS = ["label", "group", "hide"];
const BRANCH_KEYS = ["label", "detail"];
const isFunction = (v) => typeof v === "function";
const isPlainObject = (v) => {
  if (typeof v !== "object" || v === null) return false;
  const proto = Object.getPrototypeOf(v);
  return proto === Object.prototype || proto === null;
};
const isValidLabel = (v) =>
  typeof v === "string" &&
  v.trim() !== "" &&
  !/\bundefined\b|\bNaN\b|\[object Object\]/.test(v);
export function checkLeanView(view, inspect = inspectValue) {
  const literal = (v) =>
    typeof v === "string"
      ? JSON.stringify(v)
      : inspect(v, {
          breakLength: Infinity,
        });
  const extra = Object.keys(view).filter(
    (name) => !VIEW_EXPORTS.includes(name),
  );
  if (extra.length > 0) {
    throw new Error(
      `不支持视图导出 ${extra.join("、")}。只允许导出 ${VIEW_EXPORTS.join("、")}。`,
    );
  }
  let title;
  const rawTitle = view.title;
  if (rawTitle !== undefined) {
    if (typeof rawTitle === "string") {
      if (!isValidLabel(rawTitle)) {
        throw new Error(
          `视图的 title 必须是非空字符串，实际值为 ${literal(rawTitle)}。`,
        );
      }
      title = {
        lemmas: rawTitle,
        proof: rawTitle,
      };
    } else if (isPlainObject(rawTitle)) {
      const badKeys = Object.keys(rawTitle).filter(
        (k) => !TITLE_KEYS.includes(k),
      );
      if (badKeys.length > 0) {
        throw new Error(
          `视图的 title 含有未知键 ${badKeys.join("、")}。只允许 ${TITLE_KEYS.join("、")}。`,
        );
      }
      const lemmas = rawTitle.lemmas;
      const proof = rawTitle.proof;
      if (lemmas !== undefined && !isValidLabel(lemmas)) {
        throw new Error(
          `视图的 title.lemmas 必须是非空字符串，实际值为 ${literal(lemmas)}。`,
        );
      }
      if (proof !== undefined && !isValidLabel(proof)) {
        throw new Error(
          `视图的 title.proof 必须是非空字符串，实际值为 ${literal(proof)}。`,
        );
      }
      title = {
        lemmas,
        proof,
      };
    } else {
      throw new Error(
        "视图的 title 必须是字符串或普通对象 { lemmas?, proof? }。",
      );
    }
  }
  const wrong = [];
  const pickFn = (name) => {
    const v = view[name];
    if (v === undefined || isFunction(v)) return v;
    wrong.push(`${name} 必须是函数`);
    return undefined;
  };
  const rawLemma = pickFn("lemma");
  const rawGroup = pickFn("group");
  const rawBranch = pickFn("branch");
  const rawCaseLabel = pickFn("caseLabel");
  if (wrong.length > 0) throw new Error(`视图导出无效：${wrong.join("、")}。`);
  const lemma =
    rawLemma &&
    ((info) => {
      const res = rawLemma(info);
      if (res === undefined) return undefined;
      if (res === null)
        return {
          hide: true,
        };
      if (typeof res === "string") {
        if (!isValidLabel(res)) {
          throw new Error(
            `视图 lemma() 为 ${info.userName} 返回了 ${literal(res)}。应返回非空字符串、{ label, group?, hide? }、null 或 undefined。`,
          );
        }
        return {
          hide: false,
          label: res,
          group: undefined,
        };
      }
      if (isPlainObject(res)) {
        const badKeys = Object.keys(res).filter((k) => !LEMMA_KEYS.includes(k));
        if (badKeys.length > 0) {
          throw new Error(
            `视图 lemma() 为 ${info.userName} 返回了未知键 ${badKeys.join("、")}。只允许 ${LEMMA_KEYS.join("、")}。`,
          );
        }
        if (res.hide !== undefined && typeof res.hide !== "boolean") {
          throw new Error(
            `视图 lemma() 为 ${info.userName} 返回的 hide 不是布尔值，实际值为 ${literal(res.hide)}。`,
          );
        }
        if (res.hide === true)
          return {
            hide: true,
          };
        if (!isValidLabel(res.label)) {
          throw new Error(
            `视图 lemma() 为 ${info.userName} 返回了无效的 label ${literal(res.label)}。`,
          );
        }
        if (res.group !== undefined && !isValidLabel(res.group)) {
          throw new Error(
            `视图 lemma() 为 ${info.userName} 返回了无效的 group ${literal(res.group)}。`,
          );
        }
        return {
          hide: false,
          label: res.label,
          group: res.group,
        };
      }
      throw new Error(
        `视图 lemma() 为 ${info.userName} 返回了 ${literal(res)}。应返回非空字符串、{ label, group?, hide? }、null 或 undefined。`,
      );
    });
  const group =
    rawGroup &&
    ((info) => {
      const res = rawGroup(info);
      if (res === undefined || res === null) return res;
      if (isValidLabel(res)) return res;
      throw new Error(
        `视图 group() 为 ${info.userName} 返回了 ${literal(res)}。应返回非空字符串、null 或 undefined。`,
      );
    });
  const branch =
    rawBranch &&
    ((info) => {
      const res = rawBranch(info);
      if (res === undefined) return undefined;
      if (typeof res === "string") {
        if (!isValidLabel(res)) {
          throw new Error(
            `视图 branch() 为 ${info.id} 返回了 ${literal(res)}。应返回非空字符串、{ label, detail? } 或 undefined。`,
          );
        }
        return {
          label: res,
          detail: undefined,
        };
      }
      if (isPlainObject(res)) {
        const badKeys = Object.keys(res).filter(
          (k) => !BRANCH_KEYS.includes(k),
        );
        if (badKeys.length > 0) {
          throw new Error(
            `视图 branch() 为 ${info.id} 返回了未知键 ${badKeys.join("、")}。只允许 ${BRANCH_KEYS.join("、")}。`,
          );
        }
        if (!isValidLabel(res.label)) {
          throw new Error(
            `视图 branch() 为 ${info.id} 返回了无效的 label ${literal(res.label)}。`,
          );
        }
        if (res.detail !== undefined && !isValidLabel(res.detail)) {
          throw new Error(
            `视图 branch() 为 ${info.id} 返回了无效的 detail ${literal(res.detail)}。`,
          );
        }
        return {
          label: res.label,
          detail: res.detail,
        };
      }
      throw new Error(
        `视图 branch() 为 ${info.id} 返回了 ${literal(res)}。应返回非空字符串、{ label, detail? } 或 undefined。`,
      );
    });
  const caseLabel =
    rawCaseLabel &&
    ((tag, info) => {
      const res = rawCaseLabel(tag, info);
      if (res === undefined) return undefined;
      if (isValidLabel(res)) return res;
      throw new Error(
        `视图 caseLabel() 为 ${tag} 返回了 ${literal(res)}。应返回非空字符串或 undefined。`,
      );
    });
  return {
    [leanViewChecked]: true,
    title,
    lemma,
    group,
    branch,
    caseLabel,
  };
}
