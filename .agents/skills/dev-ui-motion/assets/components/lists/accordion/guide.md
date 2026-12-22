# 手风琴问答

分类｜列表与内容
用途｜选择一条问题展开答案，上一条自动收起。再次点击同一条可全部收起。
检索｜Accordion 折叠列表 互斥 展开 FAQ accordion
画幅｜3/2
适配｜保留一组标题和答案的相邻关系。面板从零过渡到内容高度，折叠时禁用内部交互。

[试玩](index.html) · [样式](style.css) · [交互](script.js)

| 片段 | 局部效果与别名 | 依赖 | 最小接法 |
| --- | --- | --- | --- |
| accordion | 手风琴问答 Accordion | - | 对提取的 .mp-accordion 调用 const demo = mountAccordion(node)。卸载调用 demo.destroy()。 |

调用 `demo.select(1)` 打开第二项，`demo.select(-1)` 全部关闭。Enter 和空格切换，方向键、Home、End 在题目间移动。试在高度变化期间连续换项。

外层提供有宽高的容器并设置 `container-type: size`，也可改为项目字号。用 `demo.replay()` 试播，`demo.setTempo(true)` 放慢节奏。系统偏好减少动效时核对同一内容和操作结果。
