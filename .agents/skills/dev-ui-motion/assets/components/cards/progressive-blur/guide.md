# 分层渐进模糊

分类｜卡片与面板
用途｜让图片沿一个方向逐层虚化，保留前景文字的清晰度。
检索｜ProgressiveBlur Progressive Blur 模糊蒙版 渐变毛玻璃 图片边缘 渐进虚化 mask backdrop filter
画幅｜3/2
适配｜把模糊层放在底图和图注之间。降低层数后检查遮罩接缝和小屏绘制成本。

[试玩](index.html) · [样式](style.css) · [交互](script.js)

| 片段 | 局部效果与别名 | 依赖 | 最小接法 |
| --- | --- | --- | --- |
| progressive-blur | 分层渐进模糊 ProgressiveBlur | - | 对提取的 .mp-progressive-blur 调用 const demo = mountProgressiveBlur(node)。卸载调用 demo.destroy()。 |

方向 direction 支持 top、right、bottom、left。blurLayers 默认 8 层，至少两层。第 i 层半径为 i × blurIntensity 像素。滑动强度检查字边，不能使用背景模糊时仍保留渐变衬底。

外层提供有宽高的容器并设置 `container-type: size`，也可改为项目字号。用 `demo.replay()` 试播，`demo.setTempo(true)` 放慢节奏。系统偏好减少动效时核对同一内容和操作结果。
