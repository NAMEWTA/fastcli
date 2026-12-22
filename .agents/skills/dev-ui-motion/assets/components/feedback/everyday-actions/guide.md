# 日常微交互 36 例

分类｜提示与反馈
用途｜逐格试玩点击、选择、输入和异步结果，或回放 6×6 动作对照。用编号找到需要的反馈。
检索｜日常微交互 按钮 反馈 状态切换 单色 线条 图标 微动效 micro interactions 6×6
画幅｜4/5
适配｜提取一格即可。对该格的 .mx 调用 mountMoment(el, options)，返回对象在卸载时调用 destroy()。异步操作必须传 run(signal) 并按业务结果兑现或拒绝，演示时钟不随片段导出。

[离线试玩](index.html) · [样式](style.css) · [交互与回放](script.js)

## 按动作取用

在技能根目录运行 `node scripts/motion.mjs search "第11格"`，或在画廊里搜“第11格”。已知名称时可直接搜“提交 等待”。同一位置的短语会优先匹配。

| 片段 | 局部效果与别名 | 依赖 | 最小接法 |
| --- | --- | --- | --- |
| orbit-pair | 双星轨道 双点环绕 轨迹 Orbit Pair | moment-loop | 第 01 格。按下按钮播放一次。 |
| stretch-switch | 拉伸开关 弹性滑块 变宽 Switch | moment-toggle | 第 02 格。按下切换，外部变更调用 set(boolean)。 |
| like-burst | 点赞 爱心 喜欢 计数联动 粒子 Like | moment-toggle number-roll | 第 03 格。value 为是否已赞，base 为不含本人点赞的计数，默认 128。 |
| play-pause | 播放暂停 图标变形 播放器 Play Pause | moment-toggle | 第 04 格。true 呈现暂停图标，接入播放器时跟随实际播放状态。 |
| check-mark | 记住选择 复选框 勾选 Checkbox | moment-toggle | 第 05 格。按下切换，外部变更调用 set(boolean)。 |
| dash-ring | 虚线圆环 加载 旋转 Dash Ring | moment-loop | 第 06 格。按下按钮播放一次。 |
| send-arrow | 发送 箭头飞出 Send Sent | moment-task label-roll | 第 07 格。run 等待发送结果。 |
| segment-glide | 分段选择 分段切换 列表 网格 Segmented | moment-choice | 第 08 格。value 为列表 0 或网格 1。 |
| bookmark-fill | 书签 收藏 填充 Bookmark | moment-toggle | 第 09 格。按下切换，外部变更调用 set(boolean)。 |
| search-expand | 展开搜索 搜索框 输入框 Search | moment-core | 第 10 格。onChange 接收文字，Esc 收起并还原焦点。 |
| submit-ring | 提交 按钮收缩 转圈 等待 成功 失败 Submit Done | moment-task | 第 11 格。run 返回提交操作的 Promise，拒绝后原位重试。 |
| menu-cross | 菜单 汉堡菜单 关闭 Menu | moment-toggle | 第 12 格。按下切换，外部变更调用 set(boolean)。 |
| copy-roll | 复制 复制成功 双纸片 上滚 Copy Copied | moment-task label-roll | 第 13 格。run 等待实际剪贴板写入。 |
| track-slider | 水平滑块 拖动 滑杆 Slider | moment-core | 第 14 格。value 为 0 到 100 的整数。 |
| sun-moon | 深色模式 日月切换 Dark Mode | moment-toggle | 第 15 格。按下切换，外部变更调用 set(boolean)。 |
| wire-cube | 线框立方体 旋转立方体 Wire Cube | moment-loop | 第 16 格。按下按钮播放一次。 |
| cart-drop | 加入购物车 加购 落袋 角标 Add to Cart | moment-task | 第 17 格。角标 1 仅演示单件加入。 |
| follow-tick | 关注 关注状态 Follow Following | moment-toggle label-roll | 第 18 格。按下切换，外部变更调用 set(boolean)。 |
| pendulum | 摆锤 单摆 Pendulum | moment-loop | 第 19 格。按下按钮播放一次。 |
| download-ring | 下载 完成环 下载进度 Download | moment-task | 第 20 格。等待期间环不表示百分比。 |
| twist-lines | 扭转线束 交叉 扭转 Twist Lines | moment-loop | 第 21 格。按下按钮播放一次。 |
| favorite-star | 收藏 星标 星形 收藏夹 Favorite | moment-toggle | 第 22 格。按下切换，外部变更调用 set(boolean)。 |
| dot-ring | 点状环 加载 追光 Dot Ring | moment-loop | 第 23 格。按下按钮播放一次。 |
| mute-wave | 静音 音量 声波 Mute | moment-toggle | 第 24 格。按下切换，外部变更调用 set(boolean)。 |
| count-stepper | 数量步进 步进器 加减 计数滚动 Stepper | moment-core number-roll | 第 25 格。value 为 0 到 99 的整数，默认 3。 |
| page-dots | 分页指示 轮播页码 指示点 Page Dots | moment-choice | 第 26 格。value 为 0 至 3 的页下标。 |
| star-trace | 星形描边 路径追踪 Star Trace | moment-loop | 第 27 格。按下按钮播放一次。 |
| bell-notify | 消息提醒 通知 铃铛 红点 角标 Notify | moment-toggle | 第 28 格。按下切换，外部变更调用 set(boolean)。 |
| refresh-turn | 刷新 重新加载 旋转箭头 Refresh | moment-task | 第 29 格。run 等待新数据提交。 |
| hinge-lock | 解锁 锁定 锁梁 Lock | moment-toggle | 第 30 格。true 呈现开锁，权限结果由宿主决定。 |
| dot-grid | 九点波纹 点阵 对角线 Dot Grid | moment-loop | 第 31 格。按下按钮播放一次。 |
| add-check | 添加 加号 对勾 Add | moment-toggle | 第 32 格。按下切换，外部变更调用 set(boolean)。 |
| constellation | 星座 节点连线 Constellation | moment-loop | 第 33 格。按下按钮播放一次。 |
| pin-lift | 置顶 图钉 固定 Pin | moment-toggle | 第 34 格。按下切换，外部变更调用 set(boolean)。 |
| thumb-plus | 赞同 大拇指 点赞 加一 Thumbs Up | moment-toggle | 第 35 格。按下切换，外部变更调用 set(boolean)。 |
| square-trace | 方框描边 圆角方形 沿边流动 Square Trace | moment-loop | 第 36 格。按下按钮播放一次。 |
| moment-core | 共享绘图和挂载 | - | 随具体片段提取。对外层 .mx 调用 mountMoment(el, options)，卸载调用返回对象的 destroy()。 |
| moment-toggle | 二态切换 | moment-core | 为开关和按压按钮接收 value、onChange，set(boolean) 只同步结果。 |
| moment-loop | 单次图形演示 | moment-core | 按下运行一轮，也可调用 play()。 |
| moment-task | 异步操作反馈 | moment-core | 传 run(signal)，成功时兑现，失败时拒绝。可调用 cancel()。 |
| moment-choice | 选项联动 | moment-core | 传 value 和 onChange，set(index) 同步选中下标。 |
| number-roll | 双行计数过渡 | moment-core | 在片段内部用 mxNumber(scene, 横坐标, 字号) 创建按当前显示值更新的函数。 |
| label-roll | 胶囊文案滚动 | moment-core | 在片段内部用 mxLabel(scene, 原文, 结果, 宽度)，调用 render(进度)。 |

## 在项目中接入一格

把提取结果的 HTML、CSS 和 JS 分别放进宿主。脚本在元素存在后挂载。以提交为例，传入项目已有的提交函数，约定业务失败时拒绝。挂载函数不访问网络。不要直接把仍可能返回失败响应的请求当作成功信号。

菜单、播放、锁和分页仅演示图标或选中状态。接入时让菜单的真实展开状态、播放器事件、权限结果和当前页决定显示。保留宿主的语义控件和键盘操作。轨道、线框和描边用按钮触发一次便于比较，纯装饰使用时去掉演示按钮和焦点。

```js
const el = document.querySelector('[data-mx="submit-ring"]')
const ui = mountMoment(el, { run: signal => saveDraft({ signal }) })
// 在宿主对应的生命周期中调用
function onRecordChange() { ui.cancel() }
function onUnmount() { ui.destroy() }
```

- 操作类使用同一个按钮保持焦点。等待中重复激活只保留当前请求。失败可重试，取消会中止信号并忽略失效结果。取消不能保证服务端回滚。按钮显示完成后可再次操作。示例中的发送、加购、提交、复制、下载和刷新只有本机模拟，提取后缺少 `run` 会显示失败。等待环只表达忙碌。
- 开关、选择、滑块和数量用 `{value, onChange}`。外部更新调用 `set(value)`，不会再回调。点赞的 128、购物车和通知的 1 是样例数据。接入真实计数时用权威值替换常数并同步可访问文本。高频加减保留每次操作，连续反转从当前画面接续。多格合用时合并同名依赖一次，或分别放进独立模块。
- 容器宽度决定画面比例。保留 SVG 坐标系和固定命中区。用 `--mx-surface`、`--mx-ink` 和 `--mx-focus` 分别匹配背景、图文和焦点。背景色还用于月牙、袋口和反白勾线。替换长文字时一起检查字宽、边框及相邻动作，必要时改用宿主的自适应文字布局。
- 手动切换默认约 180ms，`setTempo(true)` 改用较慢的演示参数。图形类按自身周期播放一次。整组回放从多个完成态开始，按约 12 秒的时间表采样，仅改变图形。用户操作时恢复原值并停止回放。真实业务页面只保留当前对象需要的变化。

## 复验

检查点赞两次是否回到原数，步进连按是否按次数累计，搜索输入后按 Esc 能否回到按钮。用慢请求、拒绝、重试和取消后迟到的结果检查提交。改变系统动效偏好时应停止回放，直接显示当前状态，等待和失败仍能分辨。检查窄屏重排、每个控件的焦点与触摸范围，重复挂载前先销毁旧实例。
