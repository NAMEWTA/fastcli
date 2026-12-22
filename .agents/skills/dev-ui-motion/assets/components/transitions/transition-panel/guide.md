# 内容面板换场

分类｜局部过渡
用途｜切换章节，旧面板退出，新内容从选择方向进入。顶部操作栏保持原位。
检索｜TransitionPanel Transition Panel Tab 切换面板 方向感 内容过渡 淡入淡出 transition panel
画幅｜3/2
适配｜用稳定下标确定方向。旧面板只作退出绘制，不重复暴露给键盘和读屏。

[试玩](index.html) · [样式](style.css) · [交互](script.js)

| 片段 | 局部效果与别名 | 依赖 | 最小接法 |
| --- | --- | --- | --- |
| transition-panel | 内容面板换场 TransitionPanel | - | 对提取的 .mp-transition-panel 调用 const demo = mountTransitionPanel(node)。卸载调用 demo.destroy()。 |

调用 `demo.select(1)` 选择章节。快速反向时先清除旧动画。将内容放在同一个网格区域，较短的章节不会拉动标题。

外层提供有宽高的容器并设置 `container-type: size`，也可改为项目字号。用 `demo.replay()` 试播，`demo.setTempo(true)` 放慢节奏。系统偏好减少动效时核对同一内容和操作结果。
