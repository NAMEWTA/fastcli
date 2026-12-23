# 昼夜弧形时间选择器

分类｜日期与时间
用途｜沿全天刻度拖动日月光点，天空随时段换色，只有变化的数字滚动。点读数输入精确时间，或按预览一步调到目标时间。
检索｜添加提醒 任务 时间选择器 日出弧形时间选择器 24小时 闹钟 卡片 滑块 拖拽 拖动 跟手 曲线 吸附 辉光 渐变 呼吸 月亮 星光 日落 计数 价格 倒计时 滚动数字 sunrise alarm reminder range slider time picker
画幅｜422/338
适配｜整件提取 shell，调用 mountWake(card)。时间按当天分钟数 0–1439 表示。宿主提供初值，日期、时区、保存和通知由宿主处理。

[直接试玩](index.html) · [样式](style.css) · [交互](script.js)

| 片段 | 局部效果与别名 | 依赖 | 最小接法 |
| --- | --- | --- | --- |
| shell | 昼夜弧形时间选择器 添加提醒 精确输入 时段换色 | rolling-digits arc-slider snap-switch light-sweep linked-values | 给 section.wake 内的 range 设置初始分钟值，再调用 const picker = mountWake(card)。用 --wake-width 控制卡宽。picker.replay() 演示一次，卸载调用 picker.destroy()。 |
| rolling-digits | 数字滚动 数字翻滚 价格变化 计数器 odometer | - | 调用 rollDigits(node, '129.00', 0) 初始化，再调用 rollDigits(node, '135.00', 1, 155)。传总值变化方向和毫秒数，用 --digits-size 设字号。 |
| glowing-orb | 日月光点 月牙 太阳 发光节点 光晕 呼吸 | - | 在有定位和 container-type: inline-size 的暗色容器内放入 .wake-point。给它设置 data-phase 为 night、morning、day 或 evening，--x 和 --y 传百分比，--slope 传切线角。父级加 is-active 放大。 |
| arc-slider | 全天弧形滑块 刻度 拖动吸附 跟手 指针取消 | glowing-orb | 在深色、浅文字的行内容器中调用 mountArc(arc, onValue, () => 5)。回调接收分钟数、变化量、时段键和中文名。draw(435) 回填 07:15，commit(435) 模拟用户选择，destroy() 释放捕获和监听。 |
| snap-switch | 五分钟吸附 分钟步长 开关 | - | 调用 const snap = mountSnap(label)，把 snap.step 作为 mountArc 第三个参数。开为 5，关为 1；卸载调用 snap.destroy()。 |
| light-sweep | 单次扫光 流光 分隔线 | - | 将 .wake-beam 放进裁切溢出的深色容器。父级添加 is-active 扫过一次，交互结束后移除。用 --wake-sweep 调时长。 |
| linked-values | 快捷时间预览 多值联动 整点 提前 推后 | - | 调用 linkWakeValues(root, 140)。按钮 data-by 为分钟偏移或 hour，点击时取 Number(button.dataset.target)，每次变更后刷新预览。 |

## 全天调时的交互标准

- **位置跟手，读数吸附。** 横轴按 24 小时等分，不按弧长分配时间。拖动中光点、切线光晕和垂直引线紧跟指针，读数按 5 分钟或 1 分钟取整。松手才把光点对齐读数。取消触摸或失去捕获时恢复按下前的值。切换步长不改变已选时间。
- **时段来自同一个分钟值。** 06:00 进入上午，12:00 进入下午，17:00 进入傍晚，19:00 回到夜间。时段图标、底色、星光和日月同步更新。`24` 只标记右边界，最晚选到 `23:59`，不跳到次日。
- **每个入口都能精调。** 点大数字输入 `HH:mm`，有效值立即生效，回车回到滑块。方向键调 1 分钟，PageUp / PageDown 调 1 小时，Home / End 到首末分钟。左右按钮调 1 小时。底部显示提前 15 分钟、本小时整点和推后 15 分钟的结果；超出当天显示 `—` 并禁用。
- **反馈不阻塞输入。** 只有变位滚动，快速改向不排队。活动时光点放大、波条跳动、分隔线扫过一次，停止后收束。实用节奏为滚字 155 ms、缩放 180 ms、收束 850 ms；`data-tempo="show"` 对应 260 / 310 / 1450 ms。减少动效时直接显示结果，强制颜色模式使用原生滑块。

## 接入和复验

整件只需 `shell` 的提取结果，不带演示工具栏。宿主提交时先检查 `.wake-time input` 的 `reportValidity()`，再取 `.wake-arc input` 的 `valueAsNumber`。无效草稿不会覆盖上次有效分钟。滑块的 `input` 用于预览，拖动确认才发 `change`；精确输入监听文本框自己的事件。回放不发输入事件，实际操作会中断回放。只取数字时用固定小数位，长度变化直接换位，不把中间帧当读数播报。

从 `02:20` 核对 `02:05 / 02:00 / 02:35`。拖过四个时段边界后反向，再试越界松手、滚动取消、键盘微调、输入 `24:00` 后改成 `23:59`。在窄屏、减少动效、双实例和卸载重挂后重复操作。
