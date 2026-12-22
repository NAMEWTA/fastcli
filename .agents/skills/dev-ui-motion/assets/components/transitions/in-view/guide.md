# 滚入视口显现

分类｜局部过渡
用途｜当列表条目进入阅读区时淡入，滚出后可再次触发。
检索｜InView In View 滚动触发 入场 进入视野 可见性 淡入 reveal scroll
画幅｜3/2
适配｜把观察目标放在不移动的外框，改变内层透明度，保持原有占位和阅读顺序。

[试玩](index.html) · [样式](style.css) · [交互](script.js)

| 片段 | 局部效果与别名 | 依赖 | 最小接法 |
| --- | --- | --- | --- |
| in-view | 滚入视口显现 InView | - | 对提取的 .mp-in-view 调用 const demo = mountInView(node)。卸载调用 demo.destroy()。 |

once 默认为 false，开启后已出现过的项目保持显示。离线示例观察内层滚动窗口；宿主以整页滚动时改用对应观察根。回放可转到另一段。减少动效时直接显示全部内容。

外层提供有宽高的容器并设置 `container-type: size`，也可改为项目字号。用 `demo.replay()` 试播，`demo.setTempo(true)` 放慢节奏。系统偏好减少动效时核对同一内容和操作结果。
