# 无缝连续滚动

分类｜列表与内容
用途｜让标记按固定像素速度循环，悬停时减速，暂停时保持当前位置。
检索｜InfiniteSlider Infinite Slider 跑马灯 循环滚动 图片墙 跑带 悬停减速 marquee logo
画幅｜3/2
适配｜填满可见宽度再复制首组。仅复制非交互内容，副本不进入朗读或焦点顺序。

[试玩](index.html) · [样式](style.css) · [交互](script.js)

| 片段 | 局部效果与别名 | 依赖 | 最小接法 |
| --- | --- | --- | --- |
| infinite-slider | 无缝连续滚动 InfiniteSlider | - | 对提取的 .mp-infinite-slider 调用 const demo = mountInfiniteSlider(node)。卸载调用 demo.destroy()。 |

默认间隙 16px，速度 100px/s，悬停降为每秒 24px。周期等于首组实测宽度除以速度。`reverse` 可反转。减少动效时改手动滚动。

外层提供有宽高的容器并设置 `container-type: size`，也可改为项目字号。用 `demo.replay()` 试播，`demo.setTempo(true)` 放慢节奏。系统偏好减少动效时核对同一内容和操作结果。
