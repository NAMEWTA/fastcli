"use strict";

// Clone one content source for each pair. Separate native control names retain
// keyboard semantics; shared case state makes either side update both views.
for (const comparison of document.querySelectorAll("[data-case]")) {
  const caseId = comparison.dataset.case;
  const template = document.getElementById(`sample-${caseId}`);
  for (const side of ["before", "after"]) {
    const specimen = document.createElement("section");
    specimen.className = "specimen";
    specimen.dataset.side = side;
    const headingId = `${caseId}-${side}-heading`;
    specimen.setAttribute("aria-labelledby", headingId);
    specimen.innerHTML = `<div class="specimen-heading"><h3 id="${headingId}">${side === "before" ? "调整前" : "调整后"}</h3></div>`;
    const sample = document.createElement("div");
    sample.className = `sample sample--${side}`;
    const content = template.content.cloneNode(true);
    if (side === "after") content.querySelectorAll("[data-ornament]").forEach(element => element.remove());
    for (const element of content.querySelectorAll("[id]")) element.id += `-${side}`;
    for (const element of content.querySelectorAll("[name]")) element.name += `-${side}`;
    for (const attribute of ["for", "aria-describedby", "aria-labelledby", "aria-controls"]) {
      for (const element of content.querySelectorAll(`[${attribute}]`)) {
        element.setAttribute(attribute, element.getAttribute(attribute).split(/\s+/).map(id => `${id}-${side}`).join(" "));
      }
    }
    sample.append(content);
    specimen.append(sample);
    comparison.append(specimen);
  }
}

const all = (selector, caseId) => document.querySelectorAll(`${caseId ? `#${caseId} ` : ""}${selector}`);
const status = (caseId, message) => { document.querySelector(`[data-status="${caseId}"]`).textContent = message; };
const setText = (selector, value, caseId) => { for (const element of all(selector, caseId)) element.textContent = value; };

document.getElementById("theme").addEventListener("change", event => {
  document.documentElement.dataset.theme = event.target.value;
});
document.getElementById("sample-width").addEventListener("change", event => {
  document.documentElement.style.setProperty("--sample-max", event.target.value === "narrow" ? "320px" : "100%");
});
document.getElementById("text-size").addEventListener("change", event => {
  document.documentElement.style.fontSize = `${event.target.value}%`;
});

// C1: native arrow-key radio changes are mirrored without moving focus.
const planNames = { personal: "个人空间", team: "协作空间", archive: "档案空间" };
for (const input of all('input[type="radio"]', "c1")) {
  input.addEventListener("change", event => {
    if (event.target.name === "compact-kind") {
      document.querySelector("[data-compact-result]").textContent = `当前筛选：${event.target.value}。此处没有值得展开为卡片的比较属性。`;
      return;
    }
    for (const radio of all('.comparison input[type="radio"]', "c1")) radio.checked = radio.value === event.target.value;
    status("c1", `当前选择：${planNames[event.target.value]}。两个版本已同步。`);
  });
}

// C2: content changes together; unsupported wrapping falls back to normal text.
const copy = {
  long: { title: "数据产权登记材料复核（第二批）与 API 调用说明", body: "发布前，请核对材料名称、授权范围与附件版本。API 调用说明和登记材料应当一起归档，便于后续查询。", file: "数据产权登记材料_第二批_授权范围与API调用说明_v2.1.0.pdf" },
  short: { title: "登记材料复核", body: "发布前，请核对材料名称、授权范围与附件版本。", file: "登记材料清单.pdf" }
};
document.getElementById("copy-length").addEventListener("change", event => {
  const next = copy[event.target.value];
  for (const key of ["title", "body", "file"]) setText(`[data-copy-${key}]`, next[key], "c2");
});
status("c2", `本浏览器${CSS.supports("text-wrap", "balance") ? "支持" : "不支持"} text-wrap: balance；断点仍取决于真实字体和宽度。基础布局使用自然换行。`);

// C3: actual local updates, no fake network request or autoplay counter.
let count = 1111;
let loading = false;
const formatCount = new Intl.NumberFormat("zh-CN");
const amountSets = {
  normal: ["￥12,345.67", "￥888.00", "￥1,111.00"],
  edge: ["￥0.00", "−￥12.50", "—"],
  long: ["￥123,456,789.50", "￥1,000,000.00", "￥99,888.00"]
};
function updateCounter() {
  setText("[data-counter]", loading ? "读取中…" : formatCount.format(count), "c3");
  for (const sample of all(".number-example", "c3")) sample.setAttribute("aria-busy", String(loading));
  document.querySelector('[data-action="loading"]').setAttribute("aria-pressed", String(loading));
  status("c3", `当前 ${formatCount.format(count)} 条；${loading ? "加载演示中，原数值保留" : "未加载"}。`);
}
document.querySelector('[data-action="increment"]').addEventListener("click", () => { count += 1; updateCounter(); });
document.querySelector('[data-action="cycle-count"]').addEventListener("click", () => { count = count === 1111 ? 8888 : count === 8888 ? 10000 : 1111; updateCounter(); });
document.querySelector('[data-action="loading"]').addEventListener("click", () => { loading = !loading; updateCounter(); });
document.getElementById("number-set").addEventListener("change", event => {
  for (const cell of all("[data-amount]", "c3")) {
    const value = amountSets[event.target.value][Number(cell.dataset.amount)];
    cell.textContent = value;
    if (value === "—") cell.setAttribute("aria-label", "暂无金额");
    else cell.removeAttribute("aria-label");
  }
});

// C4: the same preference state is editable from either side.
let reminders = true;
let frequency = "每天";
function updatePreferences() {
  for (const input of all("[data-reminders]", "c4")) input.checked = reminders;
  for (const select of all("[data-frequency]", "c4")) select.value = frequency;
  status("c4", `新评论提醒已${reminders ? "开启" : "关闭"}；摘要频率：${frequency}。`);
}
for (const input of all("[data-reminders]", "c4")) input.addEventListener("change", event => { reminders = event.target.checked; updatePreferences(); });
for (const select of all("[data-frequency]", "c4")) select.addEventListener("change", event => { frequency = event.target.value; updatePreferences(); });

// 窄屏时另一份样例会在当前控件上方变化。只补偿仍在视口内使用的控件。
function keepPosition(control, update) {
  const previous = control?.getBoundingClientRect();
  const anchored = previous && previous.top >= 0 && previous.bottom <= innerHeight;
  update();
  if (anchored && document.activeElement === control) {
    const shift = control.getBoundingClientRect().top - previous.top;
    if (Math.abs(shift) > 1) window.scrollBy({ top: shift, behavior: "instant" });
  }
}

// C5: keep the interaction target while comparing the visible drawing.
document.getElementById("show-icon-guides").addEventListener("change", event => {
  document.getElementById("c5").classList.toggle("show-icon-guides", event.target.checked);
});
let previewOpen = false;
for (const button of all('[data-action="preview"]', "c5")) {
  button.addEventListener("click", () => keepPosition(button, () => {
    previewOpen = !previewOpen;
    for (const preview of all("[data-preview]", "c5")) preview.hidden = !previewOpen;
    for (const control of all('[data-action="preview"]', "c5")) {
      control.setAttribute("aria-label", `${previewOpen ? "关闭" : "打开"}季度归档清单预览`);
      control.setAttribute("aria-expanded", String(previewOpen));
    }
    status("c5", previewOpen ? "已打开预览：3 份材料。再次激活同一按钮可关闭。" : "预览已关闭。两个版本已同步。");
  }));
}

// C6: one cancellable local operation shared by both forms. Restore invalidates
// pending completion so stale results cannot overwrite a reset.
let displayName = "归档助手";
let saveTimer;
let operation = 0;
let saving = false;
function setFeedback(message, isError = false) {
  keepPosition(document.querySelector("#c6 .sample :focus"), () => {
    for (const feedback of all("[data-save-feedback]", "c6")) {
      feedback.textContent = message;
      feedback.classList.toggle("is-error", isError);
    }
    status("c6", message);
  });
}
function setSaving(value) {
  saving = value;
  for (const form of all("form", "c6")) form.setAttribute("aria-busy", String(value));
  for (const button of all("[data-save]", "c6")) {
    // Temporary unavailability retains focus. The submit guard below enforces
    // the state for pointer, keyboard and implicit form submissions alike.
    button.setAttribute("aria-disabled", String(value));
    button.textContent = value ? "正在保存…" : "保存更改";
  }
}
for (const input of all("[data-display-name]", "c6")) {
  input.addEventListener("input", event => {
    displayName = event.target.value;
    for (const other of all("[data-display-name]", "c6")) {
      if (other !== event.target) other.value = displayName;
      other.removeAttribute("aria-invalid");
    }
    if (!saving) setFeedback("内容已更改，尚未保存。");
  });
}
for (const form of all("form", "c6")) {
  form.addEventListener("submit", event => {
    event.preventDefault();
    if (saving) return;
    if (!displayName.trim()) {
      for (const input of all("[data-display-name]", "c6")) input.setAttribute("aria-invalid", "true");
      setFeedback("请输入显示名称，再保存更改。", true);
      form.querySelector("[data-display-name]").focus();
      return;
    }
    const submittedName = displayName.trim();
    const shouldFail = document.getElementById("save-outcome").value === "error";
    const thisOperation = ++operation;
    setSaving(true);
    setFeedback("正在保存，输入内容已保留。也可以恢复示例来取消本次操作。");
    saveTimer = setTimeout(() => {
      if (thisOperation !== operation) return;
      setSaving(false);
      if (shouldFail) {
        setFeedback("暂时无法保存，输入已保留。请重试。", true);
        setText("[data-save]", "重试保存", "c6");
      } else {
        setFeedback(`已保存：${submittedName}${displayName.trim() !== submittedName ? "。当前输入另有未保存的修改" : ""}。`);
      }
    }, 800);
  });
}
for (const button of all('[data-action="reset-form"]', "c6")) {
  button.addEventListener("click", () => {
    operation += 1;
    clearTimeout(saveTimer);
    displayName = "归档助手";
    for (const input of all("[data-display-name]", "c6")) { input.value = displayName; input.removeAttribute("aria-invalid"); }
    setSaving(false);
    setFeedback("已恢复示例内容；尚未保存。正在进行的保存已取消。");
  });
}

// C7: draw the actual 24 / 8 / 16 contour example; pills stay independent.
document.getElementById("show-radius-guides").addEventListener("change", event => {
  document.getElementById("c7").classList.toggle("show-radius-guides", event.target.checked);
});
document.querySelector('#c7 [data-side="after"] [data-inner-arc]').setAttribute("d", "M8 24A16 16 0 0 1 24 8");
document.querySelector('#c7 [data-side="after"] [data-radius-values]').textContent = "外 R24，内缩 8，内 R16";
for (const button of all("[data-filter]", "c7")) {
  button.addEventListener("click", event => {
    const recent = event.currentTarget.dataset.filter === "recent";
    for (const control of all("[data-filter]", "c7")) control.setAttribute("aria-pressed", String((control.dataset.filter === "recent") === recent));
    setText("[data-filter-result]", recent ? "显示最近更新的 1 份材料。" : "显示全部 3 份材料。", "c7");
    status("c7", `当前筛选：${recent ? "最近更新" : "全部"}。远离外角的筛选药丸保留独立形状。`);
  });
}

// C8: retain input borders while the outer surface becomes quieter.
for (const input of all("[data-file-search]", "c8")) {
  input.addEventListener("input", event => {
    const query = event.target.value;
    const normalized = query.trim().toLocaleLowerCase("zh-CN");
    for (const other of all("[data-file-search]", "c8")) if (other !== event.target) other.value = query;
    let matches = 0;
    for (const side of all(".sample", "c8")) {
      matches = 0;
      for (const result of side.querySelectorAll("[data-document]")) {
        const visible = result.textContent.toLocaleLowerCase("zh-CN").includes(normalized);
        result.hidden = !visible;
        if (visible) matches += 1;
      }
      side.querySelector("[data-empty-result]").hidden = matches !== 0;
    }
    status("c8", normalized ? `找到 ${matches} 份匹配文档。两个版本已同步。` : "显示全部 2 份文档。搜索会同步作用于两边。");
  });
}

// C9 两份视图共用一份队列。刷新只替换已返回的数据，筛选条件始终取当前值。
const queue = { records: "pending", pendingOnly: false, phase: "idle" };
// 两边内容同步，只设一处实时播报。
document.querySelector("#queue-notice-after").setAttribute("role", "status");

function renderQueue() {
  const active = document.querySelector("#c9 .sample :focus");
  keepPosition(active, () => {
    const busy = queue.phase === "loading";
    const failed = queue.phase === "error";
    const empty = queue.records === "empty";
    for (const view of all(".review-queue", "c9")) {
      const list = view.querySelector(".queue-files");
      view.querySelector("[data-pending-only]").checked = queue.pendingOnly;
      view.querySelector("[data-refresh]").setAttribute("aria-disabled", String(busy));
      view.querySelector("[data-refresh-label]").textContent = busy ? "刷新中" : failed ? "重试" : "刷新";
      list.setAttribute("aria-busy", String(busy));
      for (const [index, row] of [...list.children].entries()) {
        const pending = index === 0 && queue.records === "pending";
        row.querySelector("[data-review-state]").textContent = pending ? "待复核" : "已复核";
        row.hidden = empty || (queue.pendingOnly && !pending);
      }
      const count = list.querySelectorAll("li:not([hidden])").length;
      list.hidden = count === 0;
      const hint = view.querySelector("[data-queue-empty]");
      hint.hidden = count !== 0;
      hint.textContent = count ? "" : empty ? "暂无文件。" : "没有待复核的文件。取消筛选可查看全部文件。";
      const notice = view.querySelector("[data-queue-notice]");
      notice.classList.toggle("is-error", failed);
      if (busy) notice.textContent = "正在刷新，仍显示上次结果。";
      else if (failed) notice.textContent = "刷新失败，仍显示上次结果。";
      else if (queue.phase === "done") notice.textContent = count ? `已刷新，共 ${count} 份文件。` : "已刷新。";
      else notice.textContent = count ? `共 ${count} 份文件。` : "";
    }
  });
}
for (const input of all("[data-pending-only]", "c9")) {
  input.addEventListener("change", () => {
    queue.pendingOnly = input.checked;
    if (queue.phase === "done") queue.phase = "idle";
    renderQueue();
  });
}
for (const button of all("[data-refresh]", "c9")) {
  button.addEventListener("click", () => {
    if (queue.phase === "loading") return;
    const next = document.getElementById("queue-outcome").value;
    queue.phase = "loading";
    renderQueue();
    setTimeout(() => {
      if (next !== "error") queue.records = next;
      queue.phase = next === "error" ? "error" : "done";
      renderQueue();
    }, 800);
  });
}
renderQueue();

// C10 两个视图显示同一次生成的结果。只播报一次，保留当前按钮的焦点。
const codeAlphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
for (const button of all("[data-generate]", "c10")) {
  button.addEventListener("click", () => {
    const bytes = crypto.getRandomValues(new Uint8Array(6));
    const code = Array.from(bytes, byte => codeAlphabet[byte % codeAlphabet.length]).join("");
    for (const field of all("[data-code]", "c10")) field.value = code;
    status("c10", `已生成随机码 ${code}`);
  });
}
