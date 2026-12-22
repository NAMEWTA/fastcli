# 拖拽轮播

分类｜导航与标签
用途｜在有限组图片中拖动翻页，按钮和圆点同步指向当前页。
检索｜Carousel 轮播图 幻灯片 滑动 分页 swipe gallery
画幅｜3/2
适配｜每屏一张图。替换图注和圆点的无障碍名称，保持首尾边界。

[试玩](index.html) · [样式](style.css) · [交互](script.js)

| 片段 | 局部效果与别名 | 依赖 | 最小接法 |
| --- | --- | --- | --- |
| carousel | 拖拽轮播 Carousel | - | 对提取的 .mp-carousel 调用 const demo = mountCarousel(node)。卸载调用 demo.destroy()。 |

拖动超过 10px 后松手翻一张，短拖或取消回到原页。左右方向键、按钮、圆点和 demo.select(1) 共用零起的页码。disableDrag 可单独关掉拖动。原弹簧阻尼 18、刚度 90，离线用缓出近似。

外层提供有宽高的容器并设置 `container-type: size`，也可改为项目字号。用 `demo.replay()` 试播，`demo.setTempo(true)` 放慢节奏。系统偏好减少动效时核对同一内容和操作结果。
