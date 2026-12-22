---
name: dev-ui-design
description: 设计、审计或精修产品页面与组件，从现有 UI 提取设计规范。适用于去掉 AI 味、按参考图或录屏改界面、调整信息密度与对齐、补齐缺位和交互状态、排查布局跳动、焦点与中文输入误提交。也用于界面微文案与 UX writing、中英术语统一、按钮和链接命名、改写报错、空状态、Toast、删除确认及 Agent 工具审批。完整可交互确认原型交给 dev-prototype。
---

# 项目 UI 设计与优化

## 选定任务

找出用户处理的对象、动作和完成信号。核对实际入口、现有组件及有效原型。保留用户指定的布局、功能和品牌。按任务选读。

| 请求 | 做到哪里 |
| --- | --- |
| 提取规范 | 按[设计系统](references/design-system.md)从组件追到[变量与主题](references/design-tokens.md)，交付实际值、调用方、推断和缺口。 |
| 写或审查界面文案、术语表、国际化词条 | 按[界面文案](references/ux-writing.md)核实后果，按角色给出改稿和例外。复查运行页、可访问名称与长译文。 |
| 设计 AI 助手的等待、工具调用和人工审批 | 按[工具调用与审批](references/product-ui.md#工具调用与审批)区分提议、授权与执行。逐项核对用户可见的进度、决定与结果。 |
| 审计或精修 | 在相同数据和窗口下复现症状，按[精修方法](references/visual-refinement.md)定位。只审计时交付[问题与建议](assets/ui-audit.md)。要求修复时改对应调用方或共享组件并复验。 |
| 设计页面、组件或局部预览 | 按[产品任务](references/product-ui.md)选容器和状态，营销页改读[落地页](references/landing-page-guide.md)。用[设计记录](assets/design.md)说明关键取舍与验收条件。 |

## 产品界面的设计与复验

设计新页面或去掉 AI 味时，先按[整屏判断](references/workspace-review.md)走一次真实任务。说清用户此刻看哪个对象、凭什么判断、接着做什么。新设计先排真实内容。精修先保留原主题和数据，单独对比布局，再看强调和用词。只改局部时复查受影响的同组控件。

1. **删掉冗余。** 去掉复述操作的文字、重复小标题、无信息的分区标签、装饰中圆点和箭头。保留字段标签、真实状态、风险与恢复入口。
2. **按操作关系布局。** 字段或结果与直接作用于它的按钮优先同行相邻，如 `[ A7X92K ][ 生成随机码 ]`。框伸缩，按钮按内容定宽。空间不足或妨碍阅读、操作时再换行。按[布局审查](references/layout-review.md)处理缺位、间距、混排和跳动。
3. **统一视觉。** 复用项目规范，变量按用途命名。无基线或指定[极简预设](references/minimal-style.md)时，用一套无衬线字体、三档字号、常规字重和中性色，少用紫色，用[一套图标替换 Lucide](references/design-system.md#按用途替换图标)。
4. **走完可达状态。** 新设计列出[各状态与恢复路径](references/product-ui.md#状态与可达性)。有运行入口时实测等待、失败和恢复，比较同一控件的位置、命中和焦点，再试窄屏、长内容和放大。说明实际结果、证据和未验项。

菜单、浮层、键盘和输入法读[交互审查](references/interaction-review.md)，过渡与中断读[动效](references/motion.md)，有视频读[录屏取证](references/recording-review.md)。具体控件优先查已安装的 `dev-ui-motion`，核对源码再适配。无匹配时沿用本包。离线练习可选[整屏批注](assets/visual-refinement/workspace.html)或[局部对照](assets/visual-refinement/index.html)。

沿用当前任务的记录和授权范围。已有 Change 时，决定写入设计记录，验收更新同名 `evidences/` 报告，过程截图和轨迹放 `temp/skills-hub/dev/` 下对应目录。
