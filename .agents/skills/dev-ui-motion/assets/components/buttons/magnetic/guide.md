# 磁吸按钮

分类｜按钮与操作
用途｜指针靠近时按钮轻移，离开后回到原来的命中区域。
检索｜Magnetic 鼠标吸附 跟手 回弹 磁力 悬停 magnetic pull
画幅｜3/2
适配｜外层接收点击，内层只移动视觉。适用于孤立的主按钮，密集工具条保持位置稳定。

[试玩](index.html) · [样式](style.css) · [交互](script.js)

| 片段 | 局部效果与别名 | 依赖 | 最小接法 |
| --- | --- | --- | --- |
| magnetic | 磁吸按钮 Magnetic | - | 对提取的 .mp-magnetic 调用 const demo = mountMagnetic(node)。卸载调用 demo.destroy()。 |

位移等于坐标差乘以 intensity 再乘以 1 − 距离 / range，范围外归零。默认强度 0.6、范围 100px。按原刚度 26.7、阻尼 4.1、质量 0.2 积分。点击切换收藏，键盘操作无需追逐位移。

外层提供有宽高的容器并设置 `container-type: size`，也可改为项目字号。用 `demo.replay()` 试播，`demo.setTempo(true)` 放慢节奏。系统偏好减少动效时核对同一内容和操作结果。
