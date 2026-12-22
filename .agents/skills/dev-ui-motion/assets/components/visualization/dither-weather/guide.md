# 抖色点阵天气卡

分类｜图表与数据
用途｜切换京都示例的六个预报时段，观察日照、云雨、日落和星月逐点变化。点击大号温度，在摄氏和华氏之间切换主读数、最高最低温和逐时温度。
检索｜天气卡 天气预报 天气组件 逐小时预报 小时切换 温度计 数字变化 像素天气 点阵天气 抖动着色 网点 半色调 dither weather forecast halftone
画幅｜4/3
适配｜天空、温度和小时选择可以拆开。原始数据以摄氏度保存，使用同一时段驱动场景、温度和降水概率。示例不联网，Back to live 回到 09h。

[试玩](index.html) · [样式](style.css) · [交互](script.js)

| 片段 | 局部效果与别名 | 依赖 | 最小接法 |
| --- | --- | --- | --- |
| weather-scene | 抖色天气 点阵换景 多云 晴天 太阳雨 彩虹 日落倒影 雷暴 闪电 雨滴 星月 流星 dither weather | - | 父级设宽。调用 const sky = mountWeatherScene(canvas) 挂载 .dw-sky，sky.show('shower') 显示太阳雨。卸载调用 sky.destroy()。 |
| dot-temperature | 点阵温度 点阵数字 摄氏 华氏 度数 金色闪点 dot matrix digits | - | 调用 const digits = mountDotTemperature(canvas) 挂载 .dw-digits，digits.show(19) 显示 19°。卸载调用 digits.destroy()。 |
| hourly-weather | 逐时天气 天气卡 切换时段 温度换算 单位切换 hourly forecast | weather-scene dot-temperature | 调用 const card = mountDitherWeather(node,{index,unit,onChange}) 挂载 .dw-card。用 --dw-width 调宽度。卸载调用 card.destroy()。 |

## 操作天气卡

初始 `index` 为 0，取值 0 至 5，依次对应 09、12、15、18、21 和次日 00 时。`unit` 默认为 C，可传 F。点击或轻触时段，或聚焦后用回车、空格、左右键、Home 和 End 选择。点击大号温度换算，Back to live 只重置时段。每次有效操作立即调用一次 `onChange({index,unit})`。

示例使用固定数据。接入项目时替换 `forecast`、城市名、最高最低温和三项指标，将返回按钮接到项目的当前时段。每次用原始摄氏温度换算华氏温度，避免多次取整。片段只绘制两位非负整数，超出范围时先扩展字形、画布与读屏文案。

独立页支持 `?embed` 隐藏工具栏、`?show` 使用演示节奏和 `?replay` 回放一次。手动操作默认用 250 毫秒换景、105 毫秒换字。给卡片设 `data-tempo="show"` 时分别用 470 和 145 毫秒。`card.replay()` 在约 19.73 秒内依次切换六个时段，返回多云，再换两次单位。按 Esc 或操作任一控件可接管。传入 onChange 时禁用回放。

## 单用点阵

`sky.show(name,ms)` 在 88 列、47 行网格上逐点过渡，默认 340 毫秒。可选 cloudy、sunny、shower、sunset、storm 和 night。初始为 cloudy。连续切换从当前网点亮度开始。`digits.show(value,ms)` 接受 0 至 99 的整数，初次直接显示，之后默认用 110 毫秒重组字形。用 `--dw-readout` 调宽度，默认 80px。无效参数保留当前场景或数字。两块画布只负责显示，单用时由宿主提供文字值和操作语义。

减少动效时直接换景和换字，停止云、雨、闪电和星光动画。复验连续切换和中途换单位。选 15h 时应显示太阳雨、30% 和 21°C，换算后为 70°F。返回 09h 时保留华氏，读数应为 66°F。
