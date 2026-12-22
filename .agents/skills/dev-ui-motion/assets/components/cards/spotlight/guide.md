# 指针聚光

分类｜卡片与面板
用途｜让光斑随指针在卡片上移动，离开时淡出。
检索｜Spotlight 鼠标跟随 探照灯 聚光灯 悬停高光 radial gradient hover
画幅｜3/2
适配｜坐标以卡片为原点。光层不接收事件，信息和点击区域独立于光斑。

[试玩](index.html) · [样式](style.css) · [交互](script.js)

| 片段 | 局部效果与别名 | 依赖 | 最小接法 |
| --- | --- | --- | --- |
| spotlight | 指针聚光 Spotlight | - | 对提取的 .mp-spotlight 调用 const demo = mountSpotlight(node)。卸载调用 demo.destroy()。 |

size 为光斑直径，默认 200px。进入与离开约 200ms。触摸或按 Enter 可固定中心光，减少动效时不跟随指针。光斑裁切在卡片内，嵌入多张时互不影响。

外层提供有宽高的容器并设置 `container-type: size`，也可改为项目字号。用 `demo.replay()` 试播，`demo.setTempo(true)` 放慢节奏。系统偏好减少动效时核对同一内容和操作结果。
