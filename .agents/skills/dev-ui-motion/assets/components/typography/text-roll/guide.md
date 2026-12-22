# 逐字立体翻转

分类｜数字与文字
用途｜指针移入、键盘聚焦或点按时，上下两层字符错时翻转。
检索｜TextRoll Text Roll 翻牌 字母 翻滚 悬停 链接 roll 3D
画幅｜3/2
适配｜每个字符保留一个不动的宽度占位。翻转层不参与读屏和命中。

[试玩](index.html) · [样式](style.css) · [交互](script.js)

| 片段 | 局部效果与别名 | 依赖 | 最小接法 |
| --- | --- | --- | --- |
| text-roll | 逐字立体翻转 TextRoll | - | 对提取的 .mp-text-roll 调用 const demo = mountTextRoll(node)。卸载调用 demo.destroy()。 |

默认每字 500ms，相邻启动间隔 100ms，替代层比原层晚 200ms。用 `stagger` 缩短长词的等待时间，避免重复操作积累动画。

外层提供有宽高的容器并设置 `container-type: size`，也可改为项目字号。用 `demo.replay()` 试播，`demo.setTempo(true)` 放慢节奏。系统偏好减少动效时核对同一内容和操作结果。
