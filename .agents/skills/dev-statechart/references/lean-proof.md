# 审计已有的 Lean 定理

先取得可信源文件和目标定理名，核对[Lean 工具](runtime.md#lean-工具)。读完结论后展示 `lemmas.mmd`。有 tactic 轨迹时可进一步展示 `proof.mmd`。图解释本次 elaboration 的依赖和步骤。对项目整体构建或额外公理政策，沿用项目自己的检查。

## 选定声明并运行

```sh
node "$SKILL_DIR/scripts/statechart.mjs" proofs/Example.lean Example.main --out "$RUN_DIR/lean"
node "$SKILL_DIR/scripts/statechart.mjs" proofs/Example.lean Example.main --view proofs/view.mjs --tactics --out "$RUN_DIR/lean-labelled"
```

接受完整声明名或同一文件内唯一的点分后缀。重名时使用完整名。缺失或歧义、`unsafe`、普通定义以及 `module` 文件头会使本次检查退出 2。支持固定版本的 `lean-toolchain`，也可使用没有 pin 的独立文件。Lean 元程序、Lake 配置、导入和视图都可能执行代码，只使用可信项目。在 Lake 临时副本运行 `lake setup-file`，保留相对依赖关系。报告中的位置对应原文件。

## 解释事实和结论

一次 elaboration 产生 `facts.json`（`format: 1`），包含目标、源码范围、声明与依赖、公理、可选 tactic 轨迹和消息。可达依赖图的公理集合须与 `Lean.collectAxioms` 相等。有 tactic 轨迹时检查目标的父子关系、可达性、闭合步骤及开放状态。只把目标源码范围内的诊断归给本定理。

| 退出 | 含义 | 输出 |
| --- | --- | --- |
| 0 | 证明闭合，最多使用 `propext`、`Classical.choice`、`Quot.sound` | 事实、中文报告、引理图及适用的证明树 |
| 1 | `sorry`、失败步骤、开放目标、未经内核核验的原生计算（如 `native_decide`），或自定义公理 | 同样交付适用文件，指出发现位置及直接与传递依赖 |
| 2 | 输入或工具无效、视图试图隐藏关键事实、公理不一致或证明树不连贯 | 诊断。修正后用新目录复跑 |
| 130 / 143 | 父进程收到 `SIGINT` / `SIGTERM` | 本轮中断，保留既有结果 |

`report.md` 列出完整公理、未截断的目标、假设、tactic、引理陈述及诊断。末尾记录实际文件、Lean/Lake 版本、退出值和执行参数。捕获回放检验本地处理与绘图，定理复验使用真实编译器的新运行。

## 阅读两种图

- 引理图由使用方指向所用声明。实线可以穿过编译器辅助声明，虚线说明经用户定义的依赖，粗线标出到疑点的最短依赖路径。先看目标、公理与疑点，再展开干净辅助引理。
- 证明树按目标、分支、新增假设、所用引理和结果组织。纯项证明以引理图及报告交付。若一臂直接 `sorry`，另一臂调用带 `sorry` 的引理，分别给出本定理和辅助声明的位置。
- 展示预算为 60 个引理节点、40 个证明块。保留疑点路径，先折叠可压缩的干净子树。必要路径或无法进一步折叠的独立叶子可能超过预算。原始 tactic 摘要最多 8 行，新增假设预览最多 3 条，默认行宽 64 字符。图例给出省略数，报告提供完整内容。`--tactics` 控制图框文本。

## 使用中文视图

`--view FILE` 接受可信的 JavaScript 模块。`title` 为字符串或 `{ lemmas, proof }`。`lemma(info)` 可返回字符串、`{ label, group, hide }`、`null` 或 `undefined`，`group(info)` 可提供分组名称。`branch(info)` 返回字符串或 `{ label, detail }`，`caseLabel(tag, info)` 提供分支边名。分支信息提供稳定的 `root`、`root.0`、目标、假设、步骤、状态和原始 case 标签。不同目标折叠到同一分支时，`goal` 为空字符串，`newHyps` 为空数组。

```js
export const title = { lemmas: "本定理使用的引理", proof: "每个分支如何闭合" };
export function lemma(info) {
  if (info.name === "Example.cleanHelper") return null;
}
export function branch(info) {
  if (info.id === "root") return { label: "读者要核对的结论" };
}
```

只有干净辅助引理允许隐藏。工具桥接前后依赖、记录隐藏数并再次核对公理。隐藏目标、未证或失败节点、自定义公理、原生计算及依赖这些问题的引理会退出 2。信任标记由事实决定。需要图片时按[渲染说明](render.md)导出。
