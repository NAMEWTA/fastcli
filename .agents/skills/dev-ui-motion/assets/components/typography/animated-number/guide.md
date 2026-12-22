# 弹簧数值

分类｜数字与文字
用途｜调整步长时数值连续追向最新目标，越过千位自动分组。
检索｜AnimatedNumber Animated Number 计数器 统计 金额 补间 千分位 spring counter
画幅｜3/2
适配｜用真实数值作为目标。中间的取整值只负责显示，读屏名称直接给出目标。

[试玩](index.html) · [样式](style.css) · [交互](script.js)

| 片段 | 局部效果与别名 | 依赖 | 最小接法 |
| --- | --- | --- | --- |
| animated-number | 弹簧数值 AnimatedNumber | - | 对提取的 .mp-animated-number 调用 const demo = mountAnimatedNumber(node)。卸载调用 demo.destroy()。 |

调用 `demo.set(12580)`。用阻尼弹簧的位移和速度从上次绘制处接管，实用版不改变数字节点的数量。试快速交替加减，再传入负整数。货币小数请更换格式函数。

外层提供有宽高的容器并设置 `container-type: size`，也可改为项目字号。用 `demo.replay()` 试播，`demo.setTempo(true)` 放慢节奏。系统偏好减少动效时核对同一内容和操作结果。
