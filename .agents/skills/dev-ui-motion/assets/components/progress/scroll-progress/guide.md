# 阅读进度线

分类｜加载与进度
用途｜阅读时让细线跟随实际滚动距离，向上回看时同步缩短。
检索｜ScrollProgress Scroll Progress 滚动进度 顶部进度条 文章阅读 scroll indicator
画幅｜3/2
适配｜将容器换成项目内真正滚动的元素，内容增减或窗口缩放时重新计算。

[试玩](index.html) · [样式](style.css) · [交互](script.js)

| 片段 | 局部效果与别名 | 依赖 | 最小接法 |
| --- | --- | --- | --- |
| scroll-progress | 阅读进度线 ScrollProgress | - | 对提取的 .mp-scroll-progress 调用 const demo = mountScrollProgress(node)。卸载调用 demo.destroy()。 |

进度为 scrollTop 除以滚动总长与可见高度之差，范围 0 至 1。没有溢出时归零。原弹簧刚度 200、阻尼 50、静止差 0.001，离线用短缓动。重播在页首和后一段之间切换。

外层提供有宽高的容器并设置 `container-type: size`，也可改为项目字号。用 `demo.replay()` 试播，`demo.setTempo(true)` 放慢节奏。系统偏好减少动效时核对同一内容和操作结果。
