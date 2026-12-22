# 淡入缩放弹窗

分类｜弹窗与浮层
用途｜需要用户确认时淡入遮罩和对话框，关闭后焦点回到触发按钮。
检索｜Dialog 对话框 弹窗 模态确认 遮罩 焦点 modal dialog
画幅｜3/2
适配｜预览把遮罩和键盘操作限制在当前画幅。接入整页时用项目已有的模态容器管理背景惯性、滚动锁和焦点。

[试玩](index.html) · [样式](style.css) · [交互](script.js)

| 片段 | 局部效果与别名 | 依赖 | 最小接法 |
| --- | --- | --- | --- |
| dialog | 淡入缩放弹窗 Dialog | - | 对提取的 .mp-dialog 调用 const demo = mountDialog(node)。卸载调用 demo.destroy()。 |

原过渡为 200ms，透明度 0 到 1，缩放 0.9 到 1。用 Tab、Shift+Tab 循环检查两个操作，按 Esc 或点遮罩放弃。确认仅改变本地收藏状态，实际保存应由项目响应决定。

外层提供有宽高的容器并设置 `container-type: size`，也可改为项目字号。用 `demo.replay()` 试播，`demo.setTempo(true)` 放慢节奏。系统偏好减少动效时核对同一内容和操作结果。
