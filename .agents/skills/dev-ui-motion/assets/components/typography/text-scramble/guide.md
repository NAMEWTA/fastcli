# 字符解码

分类｜数字与文字
用途｜点击终端标题，随机符号从左到右稳定为目标文字。
检索｜TextScramble Text Scramble 乱码 随机字母 黑客 解密 打字 揭示 scramble
画幅｜3/2
适配｜字符集只用于绘制噪声。按钮始终用完整目标作为可访问名称。

[试玩](index.html) · [样式](style.css) · [交互](script.js)

| 片段 | 局部效果与别名 | 依赖 | 最小接法 |
| --- | --- | --- | --- |
| text-scramble | 字符解码 TextScramble | - | 对提取的 .mp-text-scramble 调用 const demo = mountTextScramble(node)。卸载调用 demo.destroy()。 |

调用 `demo.set('今日简报')`。默认 800ms 内每 40ms 更新。输入按字素拆分，保留空格。连续切换时停止旧序列，用最新文案结束。

外层提供有宽高的容器并设置 `container-type: size`，也可改为项目字号。用 `demo.replay()` 试播，`demo.setTempo(true)` 放慢节奏。系统偏好减少动效时核对同一内容和操作结果。
