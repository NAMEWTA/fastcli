# 像素饮水记录卡

分类｜图表与数据
用途｜每次记入或撤销 250 ml。水柱落到水面，读数随波倾斜并翻动，达到 2 L 时一条鱼跃出水面。左右晃动卡片只改变波形。
检索｜喝水 饮水量 打卡 水杯 用水量 进度卡 水位图 数据可视化 目标完成 连按 加水 撤销 拖动 像素风 hydration water tracker pixel art
画幅｜1/1
适配｜保留 9 比 10 卡面、每杯刻度和按钮下方的注水点。替换容量单位时同步修改刻度与读数。可单独移植水箱或鱼跃。

[试玩](index.html) · [样式](style.css) · [交互](script.js)

| 片段 | 局部效果与别名 | 依赖 | 最小接法 |
| --- | --- | --- | --- |
| pixel-tank | 像素水位 水面波浪 注水 水柱 漏斗 回吸 抖色 pixel water | waterline-digits | 给父级设宽度。调用 const tank = mountPixelTank(canvas) 挂载 .pw-tank，tank.draw(1.25) 设置升数，卸载调用 tank.destroy()。 |
| waterline-digits | 水线分色 水下反色 数字翻滚 漂浮读数 rolling digits | - | 在 900×1000 坐标系中调用 drawWaterDigits(ctx,liters,line,clip)。line 是 90 列水面高度，每格 10 单位。clip 为水下的 Path2D。 |
| fish-jump | 小鱼跃出水面 像素鱼 达标庆祝 鱼跃 水花 fish jump | - | 调用 drawFishJump(canvas,t) 在 .pw-fish 上绘制第 t 秒。0 至 2.4 秒为一次跳跃，传 -1 清屏。 |
| water-tracker | 饮水记录 加杯 撤销 晃动卡片 达标反馈 hydration tracker | pixel-tank fish-jump | 用 const tracker = mountWaterTracker(node,{cups,onChange}) 挂载 .pw-card。父级用 --pw-width 调宽度，卸载调用 tracker.destroy()。 |

## 使用饮水卡

初始 cups 为 5，范围为 0 至 8 的整数。点加号或撤销，或在对应按钮上按回车或空格。每次有效输入立即以新杯数调用一次 onChange。连续操作从当前水位转向最新杯数。边界保留焦点并设置 aria-disabled。达标触发一次鱼跃，撤销会中断。卡片不保存记录。

在水面上水平拖动，松手或取消触摸后回到原位。聚焦按钮时用左右方向键晃动，按 Esc 可结束拖动或回放。给卡片左右留出约一成宽度。水位与目标读数由杯数决定，倾斜不改变杯数。

独立页支持 `?embed`、`?show` 和 `?replay`。演示节奏首杯约 1.05 秒，撤销约 0.48 秒。实用节奏为上述时长的 52%。给卡片设 `data-tempo="show"` 可切换手动节奏。调用 `tracker.replay()` 从 5 杯开始，分次达标再撤销，约 10.78 秒后回到 5 杯。手动输入可接管。传了 onChange 的实例忽略回放。

## 单用画布

`tank.draw(liters, options)` 接收 0 至 2 升。可选的 time 是秒数，tilt 是水面两端相对中心的偏移格数，建议 ±9 以内。pour、impact、drain、splash 分别控制水柱长度、落水、回吸和鱼入水的强度，范围 0 至 1。静止时省去 options。鱼跃使用独立的 90×100 透明画布，按原比例覆盖水箱。复用画布时在宿主提供可访问的数值。

减少动效时杯数和水面直接到位，停用晃动和鱼跃。单用绘制函数时由宿主控制时间。复验连按、鱼跃途中撤销、回放接管、拖动取消、两端越界及两个独立实例。
