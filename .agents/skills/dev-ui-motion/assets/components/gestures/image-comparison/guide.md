# 拖动对比图

分类｜拖拽与手势
用途｜拖动同一画面上的竖线，逐步显示处理前后的差异。
检索｜ImageComparison Image Comparison 前后对比 图片分割 滑块 修图 before after slider
画幅｜3/2
适配｜使用相同尺寸和裁切位置。将两张图的差异写入滑块名称，保留方向键和端点。

[试玩](index.html) · [样式](style.css) · [交互](script.js)

| 片段 | 局部效果与别名 | 依赖 | 最小接法 |
| --- | --- | --- | --- |
| image-comparison | 拖动对比图 ImageComparison | - | 对提取的 .mp-image-comparison 调用 const demo = mountImageComparison(node)。卸载调用 demo.destroy()。 |

初始位置 50%，限制在 0 至 100。用 demo.set(25) 切换到四分之一，enableHover 为 true 时鼠标移动也能预览。拖动直接跟手，回放仅演示分界线来回移动。

外层提供有宽高的容器并设置 `container-type: size`，也可改为项目字号。用 `demo.replay()` 试播，`demo.setTempo(true)` 放慢节奏。系统偏好减少动效时核对同一内容和操作结果。
