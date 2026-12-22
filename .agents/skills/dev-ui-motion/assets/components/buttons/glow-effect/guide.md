# 多色光晕

分类｜按钮与操作
用途｜在实心按钮背后柔化多色光，切换六种变化方式并暂停比较。
检索｜GlowEffect Glow Effect 辉光 发光按钮 呼吸 脉冲 旋转 横向流动 glow pulse breathe
画幅｜3/2
适配｜把光层放在不裁切阴影的容器里，正文与背景保持稳定对比。避免用持续光晕传达唯一状态。

[试玩](index.html) · [样式](style.css) · [交互](script.js)

| 片段 | 局部效果与别名 | 依赖 | 最小接法 |
| --- | --- | --- | --- |
| glow-effect | 多色光晕 GlowEffect | - | 对提取的 .mp-glow-effect 调用 const demo = mountGlowEffect(node)。卸载调用 demo.destroy()。 |

选择 rotate、pulse、breathe、colorShift、flowHorizontal、static。单轮默认 5000ms，脉冲峰值放大到 1.1，呼吸放大到 1.05。离线版以分层旋转和色相变化模拟渐变色插值。调用 demo.select("static") 停止循环。

外层提供有宽高的容器并设置 `container-type: size`，也可改为项目字号。用 `demo.replay()` 试播，`demo.setTempo(true)` 放慢节奏。系统偏好减少动效时核对同一内容和操作结果。
