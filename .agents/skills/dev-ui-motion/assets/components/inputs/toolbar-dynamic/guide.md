# 搜索工具栏变形

分类｜输入与表单
用途｜将两个紧凑按钮展开成搜索输入框，返回时收回并恢复焦点。
检索｜ToolbarDynamic Toolbar Dynamic 搜索框 展开 收起 工具条 输入 笔记 search input
画幅｜3/2
适配｜关联当前列表的真实查询。保留草稿并处理输入法合成，点击外部不抢回已转移的焦点。

[试玩](index.html) · [样式](style.css) · [交互](script.js)

| 片段 | 局部效果与别名 | 依赖 | 最小接法 |
| --- | --- | --- | --- |
| toolbar-dynamic | 搜索工具栏变形 ToolbarDynamic | - | 对提取的 .mp-toolbar-dynamic 调用 const demo = mountToolbarDynamic(node)。卸载调用 demo.destroy()。 |

默认 98px 到 300px，离线按字号折算并限制可见宽度。原过渡为 0.2s、bounce 0.1。点击放大镜输入文本，按 Esc 或返回键收起，重新打开核对草稿。示例的个人入口与原版一样禁用。

外层提供有宽高的容器并设置 `container-type: size`，也可改为项目字号。用 `demo.replay()` 试播，`demo.setTempo(true)` 放慢节奏。系统偏好减少动效时核对同一内容和操作结果。
