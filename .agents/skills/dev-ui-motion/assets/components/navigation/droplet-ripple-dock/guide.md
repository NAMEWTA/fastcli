# 液滴跃迁玻璃导航栏

分类｜导航与标签
用途｜在 5 个页面间切换。液滴沿弧线换色，落下时灌满图标，玻璃栏随落点倾斜回弹，彩色波纹扫过背景。
检索｜液滴点阵波纹底栏 玻璃导航 胶囊 底部导航 跨项 切换 中途转向 抛物线 水滴 飞溅 彗尾 半调点阵 图标矩阵 涟漪 指南针 心跳 摇铃 头像 droplet ripple dock glass tab bar
画幅｜1080/1350
适配｜用页面下标接业务，保留图标、玻璃和液滴的相对坐标。只需一次反馈时可单独取飞滴或光晕。背景仅折射自身绘制的图标。

[试玩](index.html) · [样式](style.css) · [交互](script.js)

| 片段 | 局部效果与别名 | 依赖 | 最小接法 |
| --- | --- | --- | --- |
| icon-ripple-bg | 图标矩阵 背景场 环形波前 柱面折射 ripple field | - | 调用 const bg = mountIconRippleBg(canvas) 挂载 .dr-grid。调用 bg.draw({x:172,radius:360,color:'#38bdf8'}) 画一帧，卸载用 bg.destroy()。 |
| halftone-glow | 正交半调圆点 光晕收放 halftone dots | - | 调用 const glow = mountHalftoneGlow(canvas) 挂载 .dr-dots，再调用 glow.draw(2,'#fb7185',1)。无监听。 |
| droplet-arc | 抛物线飞滴 渐变彗尾 串珠 溅射 中途改向 | - | 调用 const arc = mountDropletArc(canvas) 挂载 .dr-arc。用 arc.draw(from,to,0.5) 画到半途，arc.clear() 清屏。无监听。 |
| droplet-dock | 液态灌注 玻璃底栏 冲击倾斜 回弹 导航切换 | icon-ripple-bg halftone-glow droplet-arc | 调用 const dock = mountDropletDock(scene,{index,onChange}) 挂载 .dr-scene。用 dock.select(3) 切到通知，卸载调用 dock.destroy()。 |

## 页面选择与回放

`index` 从 0 到 4，依次为首页、探索、收藏、通知和个人，默认 0。单击、触摸、Enter 或 Space 选中该项。左右键循环切换，Home 和 End 选中首尾并移动焦点。有效变化立即更新唯一的 `aria-current="page"` 并调用一次 `onChange(index)`。重复选择和越界不通知。页面内容与路由由宿主提供。需要支持浏览器打开新标签时保留宿主链接及其默认行为。

实用节奏相邻飞行约 320ms，跨全栏约 457ms，另有约 53ms 起跳。用 `dock.setTempo(true)` 或 `?show` 看约 520 至 737ms 的飞行。落点触发图标的局部动作和玻璃回弹，动画不阻塞下一次选择。减少动效时直接显示实心目标，强制颜色下补系统色轮廓。

`?embed` 隐藏工具栏。`?replay` 或 `dock.replay()` 按演示节奏播放一次。起点在从个人页飞向首页的弧顶，相邻落点约隔 1.25 秒，约 6.52 秒后停在个人页。传入业务回调时停用回放。真实输入立即接管，Escape 收束到当前页。

## 局部接法

- 背景画布铺满给定区域。波心在水平中心偏移 `x`、高度的 19/30 处。默认画幅按宽 1080、格距 120 计算，短宽容器按可用高度等比缩小。`radius` 同单位，取非负数，`color` 用六位十六进制。用 `bg.draw()` 恢复暗色，若要折射，在每次绘制后调用 `bg.refract(另一块画布)`，把输出放进宽高比 940 比 208 的胶囊。
- 点阵使用 940×208，按下标选中心，强度 0 清空、1 展开。飞滴使用 1080×680，`from` 和 `to` 形如 `{x:196,y:576,color:'#9b87f5'}`。每格横移 172，颜色用六位十六进制。进度从 0 到 1。取 `arc.draw` 的返回值作为改向的新起点。撞击后用 `arc.splash(to,t)` 画飞溅，t 到 1 清屏。
- 单用画布由宿主逐帧调用并负责减少动效。完整组件对照初态、起跳、弧顶、灌注和余波。由首项点末项，半途改点第二项，确认没有在末项落地。再点正中检查垂直下沉，按左右键检查转向、焦点和回调顺序。
