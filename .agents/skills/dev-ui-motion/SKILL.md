---
name: dev-ui-motion
description: 为具体 UI 控件和微交互检索、提取并适配独立离线 HTML、CSS、JS 示例（可迁入 React、Vue 或原生项目）。遇到按钮反馈、点赞计数、提交变形、像素粒子开关、拖动跟手、液滴玻璃导航、点阵涟漪、数字滚动、文字入场、弹窗变形、磁吸、图片对比、按图或录屏复刻局部动效、查找或试玩组件时主动使用。整页设计审计由 dev-ui-design 负责，完整确认原型由 dev-prototype 负责。
---

# UI 微动效组件库

每个组件都是零外部依赖的独立 HTML、CSS、JS 示例，可作为任意前端框架的复刻与迁移参考。写动效前先查库：明确目标控件、触发动作、前后状态与修改边界；仅查找或试玩时给出匹配路径与用法，需要落地时读取源码并按[复用与适配](references/integration.md)迁入当前项目。

| 需求 | 入口 |
| --- | --- |
| 按控件用途找完整组件 | [组件分类](references/catalog.md) |
| 只取一段局部动效或材质 | [局部动效](references/effects.md) |
| 离线浏览、操作、回放与复制命令 | [离线画廊](assets/gallery/index.html) |
| 命令行精确搜索或提取片段 | 用 Node.js 22.14+ 在本技能目录运行[检索工具](scripts/motion.mjs) |
| 对照录屏还原粒子、背光、飞滴或冲击，处理快速改向 | [单进度绘制与交互接管](references/motion-techniques.md) |
| 给宿主选技术、接入 AI 工具状态或映射主题 | [按交付物选实现](references/integration.md#按交付物选实现) |

```sh
node scripts/motion.mjs search "数字滚动"
node scripts/motion.mjs search "第11格"
node scripts/motion.mjs extract everyday-actions submit-ring
node scripts/motion.mjs search "液滴 玻璃导航"
node scripts/motion.mjs extract pixel-particle-switch particle-glyph
```

空格分隔的多个关键词需同时命中；提取按依赖自动合并并按文件输出真实代码。无 Node 时直接按索引打开组件目录的 `guide.md` 和源码，沿 `@part 名称` 至匹配的 `@end` 复制。

先选行为与状态相符的实现，再调整视觉参数与项目 token，避免把无关动画强加给高频操作。查无匹配时缩短关键词、换同义词或查局部动效；仍无匹配时说明差异，按现有项目与用户参考实现。使用者项目中的组件库保持只读，只移入所需代码；本仓收录或改库由 `skills-hub-ui-motion` 处理。交付时说明所用组件或片段、接入位置、参数调整、已验行为与剩余差异。
