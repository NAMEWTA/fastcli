# 日出弧形时间选择器

分类｜日期与时间
用途｜沿日出曲线拖动发光节点，数字逐位滚动，窗帘、床头灯与铃声时间同步变化。
检索｜日期 时间 闹钟 卡片 智能家居 滑块 拖拽 拖动 跟手 曲线 调节器 辉光 渐变 暂停 呼吸 计数 价格 倒计时 滚动数字 sunrise alarm range slider time picker
画幅｜1016/956
适配｜用分钟数驱动显示和设备时间。数字滚动可独立取用，调节器可以换成音量、亮度或进度。

[直接试玩](index.html) · [样式](style.css) · [交互](script.js)

| 片段 | 局部效果与别名 | 依赖 | 最小接法 |
| --- | --- | --- | --- |
| shell | 卡片布局 字号 间距 | - | 保留 section.wake 作为容器，设置 --wake-width。仅取某部分时用对应片段名。 |
| rolling-digits | 数字滚动 数字翻滚 价格变化 计数器 odometer | - | 调用 rollDigits(node, '129.00', 0) 初始化，再调用 rollDigits(node, '135.00', 1, 220)。方向按总值增减传 1 或 -1，字号由 --digits-size 控制。 |
| glowing-orb | 发光节点 光晕 光点 呼吸 | - | 放进已定位的容器，给 --x、--y 传百分比，--slope 传角度，--orb-gold 控制主光色。 |
| arc-slider | 弧形滑块 拖动吸附 刻度 跟手 | glowing-orb | 设置父容器定位和尺寸，调用 mountArc(arc, onValue)，回调接收分钟数。返回对象的 draw(value) 控制显示，destroy() 清理监听。 |
| light-sweep | 扫光 流光 分隔线 | - | 将 .wake-beam 放入定位容器，父级添加 is-active 启动扫光，去掉即可停止。 |
| linked-values | 多值联动 设备时间 | - | 调用 linkWakeValues(root, 435, true)，data-offset 是提前的分钟数。关闭时传 false。 |
| resting-transition | 暂停恢复 启停联动 状态切换 | shell rolling-digits arc-slider light-sweep linked-values | 调用 mountWake(root)，返回 replay() 和 destroy()。开关在暂停时禁用调节，保留原值。 |

## 迁移和交互

整件复制 `section.wake`、组件样式与五个函数，挂载 `mountWake`。保留范围输入的键盘行为，监听其 input 事件读取分钟值，开关由 aria-checked 表达。预览控制栏、背景和页面居中样式可以丢弃。示例用 05–09 时四小时刻度，步长 5 分钟。改变范围时同时修改刻度、时制、设备偏移及回放轨迹。设备及声波仅作视觉展示。

左右拖动直接定位，数值舍入到最近刻度，松手吸附。输入被取消时保留最后一个有效值。底部按提前 30 分、15 分和准点显示。演示依次经过 7:15、6:15、7:00 暂停和恢复、7:50、7:15、6:15。实用节奏用 155ms 数字滚动、230ms 状态过渡，`data-tempo="show"` 改为 260ms 和 470ms。减少动效保留控件、数值及状态，停止回放与装饰动画。

独立复用数字时，固定小数位以减少宽度跳变。长度变化时直接换位。给容器提供可读的最终值，不播报中间数字。复验增减、跨小时、拖出边界、键盘 Home 和 End、快速关闭再开启。
