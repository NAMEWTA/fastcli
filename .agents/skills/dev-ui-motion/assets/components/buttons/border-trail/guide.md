# 环绕描边流光

分类｜按钮与操作
用途｜让一段高光沿按钮边界循环，点击可暂停。
检索｜BorderTrail Border Trail 流光边框 发光按钮 边缘光线 轨迹 border light outline
画幅｜3/2
适配｜保持按钮本身可读，高光层不接收事件。加载完成时停止循环，由业务状态更新文案。

[试玩](index.html) · [样式](style.css) · [交互](script.js)

| 片段 | 局部效果与别名 | 依赖 | 最小接法 |
| --- | --- | --- | --- |
| border-trail | 环绕描边流光 BorderTrail | - | 对提取的 .mp-border-trail 调用 const demo = mountBorderTrail(node)。卸载调用 demo.destroy()。 |

路径贴合圆角矩形，光斑默认 60px，线性绕行一圈 5000ms。用 size 和 duration 调节。核对光线在圆角转弯时仍局限于边缘，减动效时保留静态描边。

外层提供有宽高的容器并设置 `container-type: size`，也可改为项目字号。用 `demo.replay()` 试播，`demo.setTempo(true)` 放慢节奏。系统偏好减少动效时核对同一内容和操作结果。
