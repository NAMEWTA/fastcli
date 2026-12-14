---
name: dev-statechart
description: 用既有 TLA+ 模型运行 TLC，生成中文状态图及违规反例，或用 Lean 4 实跑可信文件中的目标定理，解释引理依赖、证明分支、公理和未证路径。用于“画 TLC 反例”“这个定理依赖什么”“把 Lean 证明画出来”。工具选型交给形式化验证，普通流程讲解由当前任务直接绘图。
---

# 状态图与证明图

根据使用者交来的对象选择方法。同一条 [Node 命令](scripts/statechart.mjs)只启动对应检查器，`--help` 可查看两组语法。

| 输入 | 操作与结果 |
| --- | --- |
| `.tla` 模型、配置和待查规则 | 运行 TLC，查看可达状态和违规反例，将反例逐步回放到真实代码。[完整状态图方法](references/statechart-method.md) |
| 可信 `.lean` 文件、目标定理的完整名或唯一点分后缀 | 运行 Lean，读取实际声明、公理和证明步骤。先交付引理依赖图，有 tactic 轨迹时再展开证明树。[定理审计与证明图](references/lean-proof.md) |
| 已有 Mermaid 文本，需要图片 | 用本地 Pele 导出 SVG，核对亮暗主题下的标签和标记。[渲染说明](references/render.md) |
| 尚待选择验证工具，或已有 JS 有限状态模型 | 由 `dev-formal-verify` 选择工具并维护模型与代码映射。普通流程图直接由当前学习或设计任务完成 |

## 运行

`SKILL_DIR` 为本技能所在目录，`RUN_DIR` 为目标项目根 `temp/skills-hub/dev/` 下本轮目录的绝对路径。每次给 `--out` 指定新目录或空目录。[工具准备与运行条件](references/runtime.md)

```sh
node "$SKILL_DIR/scripts/statechart.mjs" models/Reservation.tla --config models/Reservation.cfg --out "$RUN_DIR/tlc"
node "$SKILL_DIR/scripts/statechart.mjs" proofs/Example.lean Example.main --out "$RUN_DIR/lean"
```

- **TLC。** 区分状态不变量的最短违规路径与 TLC 给出的时序反例，后者保留前缀、循环或停顿。记录公平性、终态、投影、探索边界及未完成检查。模型描述代码时逐步回放，判断代码缺陷、模型错误或待查反例。[模型](assets/Reservation.tla) · [失败配置](assets/Reservation.cfg) · [修复配置](assets/Reservation.fixed.cfg) · [中文视图](assets/view.mjs)
- **Lean。** 记录定理完整名、文件、工具版本、公理与疑点路径。可信输入才执行 elaboration 和 JS 视图。纯项证明可以没有 tactic 树。以完整报告区分闭合证明、`sorry`、步骤失败、开放目标、原生计算和自定义公理。
- **交付。** 给出报告、适用的图与 Mermaid 文本、检查范围和复跑命令。退出 0 或 1 均有报告，2 表示输入、工具或证据无效。运行原件留在 `temp/skills-hub/dev/`，结论写入同名票据报告。
