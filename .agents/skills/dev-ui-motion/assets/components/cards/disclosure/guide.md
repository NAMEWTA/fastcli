# 详情展收卡

分类｜卡片与面板
用途｜点击订单明细，展开价格分项。收起后仍然能看到总额。
检索｜Disclosure 展开详情 折叠 收据 disclosure
画幅｜3/2
适配｜触发器与内容相邻。变高的卡片顶端固定，展开不会改变总额或篡改输入。

[试玩](index.html) · [样式](style.css) · [交互](script.js)

| 片段 | 局部效果与别名 | 依赖 | 最小接法 |
| --- | --- | --- | --- |
| disclosure | 详情展收卡 Disclosure | - | 对提取的 .mp-disclosure 调用 const demo = mountDisclosure(node)。卸载调用 demo.destroy()。 |

`demo.set(true)` 展开，`demo.set(false)` 收起。内容区按真实高度显露并淡入。动作与内容在卡片内共用一份展开状态。

外层提供有宽高的容器并设置 `container-type: size`，也可改为项目字号。用 `demo.replay()` 试播，`demo.setTempo(true)` 放慢节奏。系统偏好减少动效时核对同一内容和操作结果。
