# 分段显现

分类｜数字与文字
用途｜选择按字、词或行显现，点击标题重播同一段内容。
检索｜TextEffect Text Effect 打字 逐字入场 逐词 逐行 模糊 渐入 stagger reveal
画幅｜3/2
适配｜短句按字素拆分，词按语言分段，行以显式换行为准。文案仍可完整读取。

[试玩](index.html) · [样式](style.css) · [交互](script.js)

| 片段 | 局部效果与别名 | 依赖 | 最小接法 |
| --- | --- | --- | --- |
| text-effect | 分段显现 TextEffect | - | 对提取的 .mp-text-effect 调用 const demo = mountTextEffect(node)。卸载调用 demo.destroy()。 |

`demo.reveal("word")` 切换单位。字、词、行默认错开 30、50、100ms，每段 300ms。示例有模糊上移、缩放和淡入三种预设。`speedReveal` 影响间隔，`speedSegment` 影响单段时长。

外层提供有宽高的容器并设置 `container-type: size`，也可改为项目字号。用 `demo.replay()` 试播，`demo.setTempo(true)` 放慢节奏。系统偏好减少动效时核对同一内容和操作结果。
