# 按钮展开编辑浮层

分类｜弹窗与浮层
用途｜将触发按钮展开为可编辑的小浮层，收回后保留草稿。
检索｜MorphingPopover Morphing Popover 弹出框 变形气泡 反馈输入 弹层 编辑器 popover
画幅｜3/2
适配｜非模态表单保留页面操作，关闭后不应清空未提交内容。将保存事件接到项目的数据层。

[试玩](index.html) · [样式](style.css) · [交互](script.js)

| 片段 | 局部效果与别名 | 依赖 | 最小接法 |
| --- | --- | --- | --- |
| morphing-popover | 按钮展开编辑浮层 MorphingPopover | - | 对提取的 .mp-morphing-popover 调用 const demo = mountMorphingPopover(node)。卸载调用 demo.destroy()。 |

原弹簧时长 0.4s、bounce 0.1。用面板宽高、圆角和标题位置近似共用布局。按 Esc、点外部或取消均可收起。示例保存只保留在当前实例中。

外层提供有宽高的容器并设置 `container-type: size`，也可改为项目字号。用 `demo.replay()` 试播，`demo.setTempo(true)` 放慢节奏。系统偏好减少动效时核对同一内容和操作结果。
