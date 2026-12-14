# 一次完成项目升级

## 选择执行器

Node.js 22.14+，工作目录为核实后的项目主检出。只有显式指定本地源码时才使用该源码的 install.mjs。普通运行先在当前项目执行下面的命令，解析 npm latest，按输出版本固定后续复验。取不到可信版本时保留项目，说明阻塞。不要用全局旧安装器代替。

```sh
node .agents/skills/tools-doctor/scripts/run.mjs
```

已确认旧 Herdr 全部停止或完成交接才追加 `--herdr-stopped`。已明确允许一次项目级 Windows 提权才追加 `--repair-links`。可合并两个参数。外仓工作树只在已授权时追加 `--worktree-owner <主检出绝对路径>`。需要解决冲突重跑时用输出版本替换下方 VERSION。裸运行执行写入，明确只读时优先用本地盘点，避免启动 npm 或产生缓存。

```sh
npx --yes --ignore-scripts @namewta/skills-hub@VERSION doctor --dry-run
npx --yes --ignore-scripts @namewta/skills-hub@VERSION doctor
node /path/to/skills-hub/install.mjs doctor
```

## 执行前核实

- 对照最新分发清单、项目历史、Git 已删除和待提交内容，识别官方包与同名自建技能。已有官方包更新并补齐改名、拆分和必要依赖。已知旧部署入口核对 ops-deploy、ops-execute、ops-recover 和 dev-pr，旧工作流核对 dev-handoff，旧构建核对 dev-prototype。自定义内容先保全。遇到同名用户包或独有定制先按修复方法分离或合并，不能用整包替换抹掉当前项目能力。
- 核实旧领域目录确实属于本项目。早期 .agents 目录下 wtadev 子树 的 changes、archive、deploy、notes、project、context 归 dev，system 归主机。核实 .agents/worktrees/ 及 dev 下的 worktree。遇到无关的同名目录、仍在使用的路径或无法安全交由整项目命令处理的对象，改用限定范围逐项处理，保留该项。
- 先盘点入链、有效导航与附件，区分既有断链。旧导航有人工补充时，在可恢复副本外把独有内容合入项目对应入口，再依最新模板更新固定导航。Home 用户入口保留。已忽略的 Herdr 附件按用途分流，开发验证原件归 temp/skills-hub/dev/，原派发身份不变。
- 限定范围时使用同版本的 install --skill 选择已确认包，预检实际会移动的领域。超出范围时仅按修复方法整理授权对象。未获全项目授权不得扩大。

## 看懂结果并继续

[执行器](../scripts/doctor.mjs)随安装器调用。其[历史摘要](../scripts/history.mjs)取自发行标签，[文件核对](../scripts/files.mjs)、[引用重算](../scripts/paths.mjs)和[链接恢复](../scripts/links.mjs)只处理可确定的对象。

退出码 0 表示自动步骤通过，3 表示尚有缺口，1 表示执行错误，2 表示参数错误。执行失败先核实已落盘的副本与本次安装回滚边界，不能假定所有步骤已撤销。保留原始现场，使用同一版本继续。

1. 对同名差异、未知旧包、分阶段删除的 Git 入口及无法由脚本判断的路径，按[修复方法](repair.md)完成比对与合并。确认过的历史任务不重复询问。已发布派发、回执保持原文，补足交接指针。
2. 按实际项目检查根指令、自定义技能、脚本、测试、工作流和配置中的绝对路径、动态拼接及相对引用。核对源和目标身份，补修未被静态规则识别的引用。检查既有 notes 分类、归档索引及往返链接，按实际内容补齐，保留项目顺序和备注。
3. Windows 出现缺失链接时，先核实 Git 的 120000 索引及链接原文。若本次尚未提权，集中请求一次权限后按同版本追加 --repair-links。失败或拒绝则列出缺口，不循环请求。
4. 按[回读清理](verification.md)核对所有源文件去向、附件、工作树、忽略规则、固定导航与自定义技能。对已迁范围重新执行同版本 doctor --dry-run，要求技能 unchanged、无待迁移及未解决项。预览不会证明真实链接权限。对现有业务校验选取受影响测试，说明未验证项。
