# 逐位数字滚轮

分类｜数字与文字
用途｜拖动数值条。各位沿最近方向翻滚，跨零、进位和固定小数同时更新。
检索｜SlidingNumber Sliding Number 数字滚动 里程表 倒计时 补零 价格 odometer
画幅｜3/2
适配｜按数位复用单独的轨道，符号和小数点不参与滚动。

[试玩](index.html) · [样式](style.css) · [交互](script.js)

| 片段 | 局部效果与别名 | 依赖 | 最小接法 |
| --- | --- | --- | --- |
| sliding-number | 逐位数字滚轮 SlidingNumber | - | 对提取的 .mp-sliding-number 调用 const demo = mountSlidingNumber(node)。卸载调用 demo.destroy()。 |

`demo.set(-9.9)` 和 `demo.set(10)` 可检查跨零与进位。默认保留一位小数，整数至少两位。按数字差对 10 取模，超过半圈时反向。滑杆只用于演示，接入时调整范围和精度。

外层提供有宽高的容器并设置 `container-type: size`，也可改为项目字号。用 `demo.replay()` 试播，`demo.setTempo(true)` 放慢节奏。系统偏好减少动效时核对同一内容和操作结果。
