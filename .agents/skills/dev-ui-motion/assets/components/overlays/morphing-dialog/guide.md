# 共享元素详情弹窗

分类｜弹窗与浮层
用途｜让同一张封面和标题从小卡片展开为详情，关闭时回到原处。
检索｜MorphingDialog Morphing Dialog 卡片放大 共享元素 图片展开 弹窗 变形 layoutId shared element
画幅｜3/2
适配｜图像与标题在两个状态间保持同一对象。内容增长时限制正文高度，关闭后焦点回到卡片。

[试玩](index.html) · [样式](style.css) · [交互](script.js)

| 片段 | 局部效果与别名 | 依赖 | 最小接法 |
| --- | --- | --- | --- |
| morphing-dialog | 共享元素详情弹窗 MorphingDialog | - | 对提取的 .mp-morphing-dialog 调用 const demo = mountMorphingDialog(node)。卸载调用 demo.destroy()。 |

预览用同一张图、同一标题的尺寸和圆角过渡代替跨节点 layoutId，详情延迟淡入。打开后按 Esc、关闭或点遮罩返回，快速反向不应出现两张封面。正式模态层应接入宿主的焦点和滚动管理。

外层提供有宽高的容器并设置 `container-type: size`，也可改为项目字号。用 `demo.replay()` 试播，`demo.setTempo(true)` 放慢节奏。系统偏好减少动效时核对同一内容和操作结果。
