# 透视倾斜卡片

分类｜卡片与面板
用途｜指针从不同边缘进入时，卡片围绕中心沿两个轴转动，离开复位。
检索｜Tilt 悬停 倾斜 立体卡 旋转 视差 3D perspective
画幅｜3/2
适配｜在外框测量坐标，内卡执行旋转。宿主若已有拖动排序，请把倾斜限制在预览状态。

[试玩](index.html) · [样式](style.css) · [交互](script.js)

| 片段 | 局部效果与别名 | 依赖 | 最小接法 |
| --- | --- | --- | --- |
| tilt | 透视倾斜卡片 Tilt | - | 对提取的 .mp-tilt 调用 const demo = mountTilt(node)。卸载调用 demo.destroy()。 |

透视 1000px，沿两轴最大旋转各 15°，`rotationFactor` 可调，`reverse` 可反向。触摸和键盘可点按试播，减动效时保持正面。

外层提供有宽高的容器并设置 `container-type: size`，也可改为项目字号。用 `demo.replay()` 试播，`demo.setTempo(true)` 放慢节奏。系统偏好减少动效时核对同一内容和操作结果。
