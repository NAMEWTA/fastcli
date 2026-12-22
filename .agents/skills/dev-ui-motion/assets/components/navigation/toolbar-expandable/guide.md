# 工具栏展开面板

分类｜导航与标签
用途｜按下图标展开标签和对应面板，切换时按内容高度调整外框。
检索｜ToolbarExpandable Toolbar Expandable 展开菜单 工具条 面板 自适应高度 导航 expandable menu
画幅｜3/2
适配｜只保持一个面板展开。内容可能异步到达时观察实际尺寸，收回后隐藏交互元素。

[试玩](index.html) · [样式](style.css) · [交互](script.js)

| 片段 | 局部效果与别名 | 依赖 | 最小接法 |
| --- | --- | --- | --- |
| toolbar-expandable | 工具栏展开面板 ToolbarExpandable | - | 对提取的 .mp-toolbar-expandable 调用 const demo = mountToolbarExpandable(node)。卸载调用 demo.destroy()。 |

原过渡为 0.25s、bounce 0.1。依次试用户、消息、文件和钱包，验证不同高度。重复点击同项、按 Esc 或点击外部收起。demo.select(2) 选文件，传 -1 收起。

外层提供有宽高的容器并设置 `container-type: size`，也可改为项目字号。用 `demo.replay()` 试播，`demo.setTempo(true)` 放慢节奏。系统偏好减少动效时核对同一内容和操作结果。
