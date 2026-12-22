# 点阵粒子上传进度

分类｜加载与进度
用途｜按 Upload 点亮蓝色点阵，前沿拖出粒子。确认成功后面板展开，光点写出青色对勾。再次按进度数字可取消模拟上传。
检索｜点阵上传 文件上传 进度条 传输速度 剩余时间 完成 成功反馈 点击 取消 重试 粒子拖尾 upload progress bar file transfer particle burst
画幅｜1/1
适配｜保留进度、文件大小和成功事件的对应关系。允许光晕越出面板。单用点阵时移除文件信息、按钮和模拟时间线。

[试玩](index.html) · [样式](style.css) · [交互](script.js)

| 片段 | 局部效果与别名 | 依赖 | 最小接法 |
| --- | --- | --- | --- |
| dot-progress | 点阵进度条 上传粒子拖尾 发光前沿 扩展面板 dot matrix progress | matrix-check | 给父级设宽度，调用 const dots = mountDotProgress(grid) 挂载 .mu-grid。用 dots.draw(.68,5.2) 绘制进度，卸载调用 dots.destroy()。 |
| matrix-check | 点阵打勾 成功勾选 青色波纹 checkmark ripple | - | 将画布原点移到中心，宽度缩放到 64 个单位。清屏后调用 drawMatrixCheck(ctx,seconds)，时间用确认成功后的秒数。 |
| upload-card | 上传卡片 取消 重试 文件大小 传输速度 upload retry | dot-progress | 给 .mu-card 的父级设 --mu-width。调用 const task = mountMatrixUpload(node,{sizeMB,run})，取消用 task.cancel()，卸载用 task.destroy()。 |

## 接入文件传输

替换文件名和格式说明。sizeMB 是总量，默认 2400，按 1000 MB 换算为 1 GB。传入 `run(signal, report)`，返回代表本次上传的 Promise。传输中用 `report(已传MB, 每秒MB)` 更新进度和估算剩余时间。速度未知时省略第二个参数。报告总量只进入 Finalizing，Promise 成功后才出现勾。拒绝时按 Retry 重试。再次点击百分比、用空格或回车激活按钮、在按钮上按 Esc 都能中止。将 signal 传给底层请求以实际取消传输。已取消或已卸载的请求迟到时不更新画面。

没有 run 时按样本插值做本地模拟。实用节奏约 2.36 秒传完，演示节奏 6.2 秒。通过 `data-tempo="show"` 选择后者。传入 run 后只用节奏控制完成动画。手动操作保留成功结果，点 Uploaded 可再次上传。调用 `task.replay()` 播放约 10 秒的演示，最后回到 Ready。回放不调用 run，真实请求未结束时忽略回放。独立页支持 `?embed`、`?show`、`?replay`。

## 单独绘制点阵

`dots.draw(fraction, elapsed, completed, quiet)` 的前两个值为 0 至 1 的进度和经过秒数。第三项默认 -1，确认成功后从 0 递增到 2.2，按同一时间展开点阵、散开粒子、写勾和扩散波纹。第四项传 true 可关闭拖尾，静态完成直接传 `dots.draw(1,0,3,true)`。单用勾时给画布留至少 20 个单位的高度，2.2 秒后停在完整图形。

核对实用与演示节奏、连按取消再重试、100% 等待、失败和销毁后旧结果。减少动效时模拟上传直接完成，真实上传仍等请求确认。
