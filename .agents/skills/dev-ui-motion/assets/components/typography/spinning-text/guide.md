# 环形旋转字

分类｜数字与文字
用途｜沿圆周等角分布文字，点击中心反转方向，点击下方控件暂停。
检索｜SpinningText Spinning Text 圆形印章 旋转 字环 圆周 reverse spinning
画幅｜3/2
适配｜调整环半径和文案长度，避免长文字互相覆盖。中间的图案保持静止。

[试玩](index.html) · [样式](style.css) · [交互](script.js)

| 片段 | 局部效果与别名 | 依赖 | 最小接法 |
| --- | --- | --- | --- |
| spinning-text | 环形旋转字 SpinningText | - | 对提取的 .mp-spinning-text 调用 const demo = mountSpinningText(node)。卸载调用 demo.destroy()。 |

`duration` 默认 10000ms，`radius` 以 ch 为单位。逐字先旋转再沿局部 Y 轴外移。反转时保留相位。减少动效时圆章静止。

外层提供有宽高的容器并设置 `container-type: size`，也可改为项目字号。用 `demo.replay()` 试播，`demo.setTempo(true)` 放慢节奏。系统偏好减少动效时核对同一内容和操作结果。
