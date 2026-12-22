# 光感场景调灯面板

分类｜滑块与调节
用途｜上下拖动五路灯光，看光束落在起伏的液面上。左右拖动色温光点，或点选场景，让五路亮度依次变化。
检索｜灯光面板 智能家居 调光器 亮度滑块 光感 玻璃 液态 滑杆 推子 混音器 控制台 场景预设 色温 灯光控制 触摸 拖拽 反向 错峰 lighting panel dimmer fader brightness vertical slider smart home
画幅｜1800/1200
适配｜保留光束、液面、读数与滑块的同一取值。单路可改作音量推子。场景保存只在当前实例有效，黑底与演示工具栏可以去掉。

[直接试玩](index.html) · [样式](style.css) · [交互](script.js)

| 片段 | 局部效果与别名 | 依赖 | 最小接法 |
| --- | --- | --- | --- |
| glass-rim | 玻璃边缘 冷暖反光 glass | - | 给有尺寸和圆角的元素加 lc-glass，可用 --lc-tint 叠加渐变。 |
| light-drag | 拖动捕获 指针取消 键盘调节 | - | mountLightRange(node, config, onInput) 连接子元素 canvas、span 和 range。config 提供 width、height、unit、project(x,y) 和 paint(ctx,value,glow,wave,phase)。卸载调用 destroy()。 |
| light-beam | 锥形光束 聚光灯 光锥 spotlight beam | - | 在 224×592 坐标系调用 drawLightBeam(ctx,'#91c5ff',196,1)。后两项为落点高度和光强。每帧先清屏。 |
| liquid-level | 液面波纹 水波 反射高光 liquid fill | - | 在 224×592 坐标系调用 drawLiquidLevel(ctx,'#91c5ff',196,1,.7,2)。后三项是光强、振幅和弧度相位。 |
| light-fader | 垂直亮度滑块 单路调光 音量推子 | glass-rim light-drag light-beam liquid-level | 用有宽度的容器包住 .lc-fader。调用 const lamp = mountLightFader(node, onInput)，用 lamp.draw(65) 设亮度，卸载调用 lamp.destroy()。 |
| kelvin-arc | 弧形色温条 冷暖渐变 发光滑块 color temperature kelvin | glass-rim light-drag | 给 .lc-kelvin 的父级设宽度。调用 const arc = mountKelvinArc(node, onInput)，用 arc.draw(4500) 设色温，卸载调用 arc.destroy()。 |
| scene-switch | 场景切换 多路联动 错峰回弹 总开关 保存反馈 lighting scenes | light-fader kelvin-arc | 调用 const panel = mountLighting(section) 挂载 .lc-panel。用 panel.replay() 回放，卸载调用 panel.destroy()。 |

## 移植一个滑块

按片段名提取代码，保留 range 的范围、步长与可访问名称。挂载会读取初值并跟踪容器大小。传给 onInput 的是数值。用 draw(value, glow, wave, phase) 更新画面与输入值，程序更新不会再次触发 onInput。光强和振幅取 0 至 1，相位用弧度。后三个参数默认均为 0。单独移植画布效果时，按实际像素宽高缩放上下文，先画光束，再画液面。

- 竖向推子使用 0 至 100 的百分比。用六位十六进制的 data-light 控制各路颜色。液面纵坐标为 504 减去亮度的 4.14 倍，两端为灯具和读数留白。改动坐标时同步修改指针投影。
- 色温默认 2000 至 6500 K，每步 50 K。按横坐标在弧线上定位，光点的高度由同一条二次曲线决定。换范围时修改 range 并校准预设和回放。
- 拖出热区时限制在端点。取消触摸保留最后有效值。用方向键微调，Home 和 End 到达两端。

## 接入场景

在父容器设置 `--lc-width` 控制面板宽度。Dawn、Read、Sleep 用五路亮度和一个色温值切换。实用节奏每路 300ms，间隔 27ms。给面板设 `data-tempo="show"` 后改为 1080ms 和 145ms。独立页用 `?show` 选择演示节奏，`?embed` 隐藏工具栏，`?replay` 播放一次 12 秒的演示。手动输入可随时接管。系统要求减少动效时立即显示结果。

点房间名轮换 Studio、Office、Loft。点 **Save scene** 将目标值记在当前房间和场景，换场景后再切回来可取回。回放里的 Saved 只演示反馈。刷新、卸载或关闭放大窗口会丢弃该实例的保存。总开关关闭时保留目标亮度，仍可调色温。点场景会开灯。加号整体调亮 5 个百分点，更多菜单可调暗或重置当前场景。这些操作只改变本地示例，未连接设备。

复验连续切换、关灯途中重新开灯、回放中拖动及保存后换房间。两个实例的预设和回放应互不影响。
