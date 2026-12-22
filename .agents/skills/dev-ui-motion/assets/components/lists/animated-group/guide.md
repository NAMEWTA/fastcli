# 分组错峰入场

分类｜列表与内容
用途｜一排封面依次入场。切换动效，比较平移、翻折与弹跳。
检索｜AnimatedGroup Animated Group 网格 列表 依次进场 翻转 弹跳 stagger group
画幅｜3/2
适配｜内容按文档顺序入场，结束后不再占用动画。缩短长列表延时，保留实际阅读顺序。

[试玩](index.html) · [样式](style.css) · [交互](script.js)

| 片段 | 局部效果与别名 | 依赖 | 最小接法 |
| --- | --- | --- | --- |
| animated-group | 分组错峰入场 AnimatedGroup | - | 对提取的 .mp-animated-group 调用 const demo = mountAnimatedGroup(node)。卸载调用 demo.destroy()。 |

`demo.reveal('flip')` 播放翻折，`slide` 和 `bounce` 对应上移与弹跳。相邻项默认错开 100ms。弹跳由上方 50px 落入，翻折从负 90° 起步。

外层提供有宽高的容器并设置 `container-type: size`，也可改为项目字号。用 `demo.replay()` 试播，`demo.setTempo(true)` 放慢节奏。系统偏好减少动效时核对同一内容和操作结果。
