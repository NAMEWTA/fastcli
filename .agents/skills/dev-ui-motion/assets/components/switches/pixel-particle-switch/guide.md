# 像素粒子主题开关

分类｜开关与切换
用途｜点击切换昼夜，或拖动方形滑块。月牙散成星点再聚成太阳，底部冰青光沿凹槽转到左上方，变为暖金色。
检索｜像素粒子主题开关 暗黑模式 深浅色 明暗切换 日月变形 昼夜 拖拽 拖动跟手 双色背光 点阵 粒子重组 pixel particle light dark theme switch scrub
画幅｜248/150
适配｜保留按钮与方形滑块。按主题值初始化，舞台可以替换成局部容器。粒子与背光都读取同一个位置，避免再加位移过渡。

[试玩](index.html) · [样式](style.css) · [交互](script.js)

| 片段 | 局部效果与别名 | 依赖 | 最小接法 |
| --- | --- | --- | --- |
| squircle-track | 方形滑块 凹槽 磨砂金属 双色霓虹背光 squircle | - | 调用 const rail = mountSquircleTrack(button) 挂载 .pp-track，用 rail.draw(0.6) 控制材质和位置。宿主负责手势和语义，无监听。 |
| particle-glyph | 像素月牙 粒子打散重组 点阵太阳 微涡旋 Canvas | - | 在有宽度的父级调用 const glyph = mountParticleGlyph(canvas) 挂载 .pp-glyph。调用 glyph.draw(0.5) 看中段，卸载用 glyph.destroy()。 |
| pixel-theme-switch | 像素主题开关 点击反转 连续拖动 吸附 drag-to-scrub | squircle-track particle-glyph | 保留 .pp-scene，调用 const control = mountPixelThemeSwitch(button) 挂载 .pp-track。监听 change，卸载调用 control.destroy()。 |

## 接入主题值

浅色为开，深色为关。先设按钮的 `aria-checked`，再挂载。用户切换时读取事件目标的 `aria-checked`，只在值改变时收到一次冒泡的 `change`。宿主更新或写入失败回退时调用 `control.set(checked)`，传布尔值，不会回发事件。本例只更新局部舞台。用 `--pp-width` 调整最大宽，`--pp-night`、`--pp-day`、`--pp-ice`、`--pp-gold` 控制两端背景和背光。

两层绘制都接受 0 到 1 的进度。单用时由宿主控制输入，在减少动效时只画 0 或 1。完整开关支持点击、轻触、空格和回车切换，左右键直接选择。按下时接管当前进度，水平移动达到 4 CSS px 后跟手，按行程钳制。松手取最近端点，正中按方向。取消或丢失捕获时回到已提交值。减少动效时直接切换图形，强制颜色下看滑块位置与系统色。

## 复验

实用切换约 480ms，`control.setTempo(true)` 或 `?show` 改为约 660ms。连续点两次，确认从当前位置反转。拖到半途停住，检查图形散开且尚未写入。反拖到起点松手，计数不变。再拖出边界松手，检查端点、焦点与事件数。

独立页加 `?embed` 隐藏工具。用 `?replay` 或 `control.replay()` 从夜间开始演示约 8.43 秒，先快后慢各往返一次。回放只给演示页使用，模拟值不发送 change。按 Escape 停止，真实输入随时接管。
