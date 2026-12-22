# 诊断与修复路由

「Home 为什么找不到入口」「项目路径不对」「导出的地图过期了吗」等请求只检查 Home。正常定位用 `home-route`，修改导航语义用 `home-knowledge`，编辑登记或重新导出地图用 `home-setup`。

## 运行与回报

1. 核实实际 Home 根和本次所需能力。尝试读取该根的 `.agents/skills-hub/home/AGENTS.md`。同一上下文已读同版本可复用。新会话、压缩后缺失、入口变化或 Home 根改变时重读。读取失败直接做最小只读检查，核对根、路径、文件类型与安装状态。
2. 使用 Node.js 22.14+ 在本机运行[诊断脚本](../scripts/home.mjs)。下面首行检查 Home 结构，第二行另查明确要求的技能。已安装 CLI 时也可使用第三行，任选一条即可。

   ```sh
   node "<本技能目录>/scripts/home.mjs" --home "<Home 根>"
   node "<本技能目录>/scripts/home.mjs" --home "<Home 根>" --require-skill home-route --require-skill home-setup
   skills-hub doctor --home "<Home 根>"
   ```

   只给出已存在的真实根。CLI 与本包 `scripts/run.mjs` 带 `--home` 时均走本地只读分支，可重复使用 `--require-skill`，可加 `--dry-run`。遗漏根或混用 `--repair-links`、`--herdr-stopped`、`--worktree-owner` 都应以参数错误结束。不要省略范围改跑裸命令，后者会升级当前项目。
3. 读 JSON 的 `checked`、`complete` 和 `findings`，报告实际范围、具体路径、问题、影响、归属与未知项。存在错误级问题退出 1，包括可定位的入口缺失、不可读或结构错误。输入、Home 根或无法继续的读取错误退出 2。其他情况退出 0，仍要报告警告和缺少的覆盖。
4. 按需调用 `home-setup` 的只读完整 schema 与地图核查，以及 `home-route` 对相关 ID 的实际 Git 身份、路径和 worktree 核查。结构脚本不读取项目知识，不复制这些方法。缺少 owner 只限制对应核查与修复。

同仓技能软链接的文件系统核查不证明 Claude 已发现并调用。资料路径存在不证明 Agent 已读取，终端存在也不证明 Agent 就绪。需要验证时使用相应实际方法。

## 有界只读检查

从用户实际问题选择范围，读取有关 Home 记录。工具在 `.agents/skills-hub/home/` 检查普通 Markdown 的链接、项目日志与贡献 JSON 的结构。数据目录符号链接只报告路径，网站的 `node_modules/`、`dist/`、`.cache/` 和刷新锁跳过。单文件超过 1 MiB 时报告未检查。结构遍历最多读取 2000 个文件、总计 8 MiB，深度 10、目录 1000 个。达到预算时返回 `complete: false` 和具体未覆盖项。

对 Home 外的 Markdown 指针只记录为外部入口，不能用文件存在或摘要替代项目证据。项目路径/身份按 `home-route` 取得，只检查登记范围，不遍历磁盘发现项目。技术事实或当前代码关系由项目当地 Agent 返回。

没有 Home 资料、也未在同仓安装 Home 技能的目录，可以保持未初始化状态。已有 `.agents/skills-hub/home/`，或 `.agents/skills/home-*/SKILL.md` 是实际同仓普通文件时，必读 `AGENTS.md` 必须可读。只存在相似目录名、未选用的其他 domain 或外部符号链接不作为已安装 Home 技能的证据。工具不会因此创建入口或其他资料。

主入口缺失、没有正文、不可读或路径类型异常都报告具体 findings。扫描正文时支持 LF、CRLF 和文件开头的 BOM，旧安装标记按普通 HTML 注释处理。使用正文的实际相对路径检查已有指针。

缺文件可由实际安装方法补齐，已有入口内容由 `home-knowledge` 按明确授权维护。可选 profile、SOUL、历史和登记按需建立；正文中已写入的真实文档指针失效时报告断链。

## 检查项与 owner

| 问题 | 核查方式 | 修复 owner |
| --- | --- | --- |
| repos JSON、未知版本、重复 ID、非法 local 覆盖 | 结构报告后由 setup 完整 validate | home-setup |
| 已导出 repos 地图的来源 revision 不同或目标由用户维护 | 结构脚本读生成标记，setup inspect 比较完整派生内容；没有导出地图是正常状态 | home-setup |
| 默认路径、真实 checkout、remote、worktree 不符 | route 的实际只读 Git 核查 | home-setup 维护登记，home-route 提供解析依据 |
| 必读入口缺失 | 核对 Home 根和实际安装状态 | 用户所选安装方法 |
| 入口没有正文 | 核对原状态和实际资料，按授权补写 | home-knowledge |
| 入口不可读或路径类型异常 | 核对文件类型与读取条件，保留现场 | 用户所选安装方法 |
| 导航或 SOUL 的语义与引用 | 按所在文件解析相对路径，保留有用的用户约定 | home-knowledge |
| profile/preferences、派遣方式或 team 的配置引用失效 | 核对配置 owner 与实际相对引用 | home-setup |
| notes、inbox、exclusions 的断链 | 只报路径与影响，不判结论真假 | home-knowledge |
| history/归档的断链或接续线索缺失 | 只报结构；时间、去重与语义回查交 owner | home-history |
| 贡献明细异常或过期 | 对已有 `website/contributions/<repo-id>.json` 检查校验值、项目 ID、成功节点和条数。无明细的旧站仍可读取日志 | home-project-changelog |
| 身份表格式错误或重复 | 核对 `website/contributors.json` 中的 ID、规则和重复项。完整重叠检查、公开范围和统计口径用 `node .agents/skills-hub/home/website/scripts/site.mjs audit`，报告中省略邮箱与作者原名 | home-website |
| 项目日志文件异常、写入锁或旧目录 | 检查 `website/changelogs/<repo-id>.json` 的文件类型、版本、项目身份和成功区间引用。发现旧 `changelogs/` 时提示由日志技能核对并迁移。日志目录可缺省 | home-project-changelog |
| relations 证据引用不可达 | 报结构位置；当前关系由项目取得新证据 | home-map |
| coordination 主题目录引用缺失或待重建的状态视图 | 核对编号文件与原件，不用旧视图推断派遣状态 | home-tasks |
| 旧协调页引用缺失或责任入口不清 | 核对当前目标与直接负责人入口 | home-workflow |
| 本次必要技能本体/发现别名异常 | 检查 canonical、lstat/readlink/realpath 和同仓目标 | 用户所选安装方法 |
| 投递、就绪、恢复、回收不明 | 使用原派遣记录与原方法 | 实际选用的当地派遣技能 |

生成索引和地图是派生资料，不通过手写第二套权威内容“修好”。索引缺失时原正文仍可查询；重建不刷新事实核查时间，也不从 archive 自动恢复当前规则。

## 链接与同仓技能检查

`--require-skill` 只接受当前明确需要的准确技能名，检查 Home 的 `.agents/skills/<name>/SKILL.md` 与 `.claude/skills/<name>`。标准本体是同仓普通目录，Claude 别名是逐技能目录 symlink，真实目标必须等于该本体。

同名普通目录/文件、错误链接、错向断链或链接父目录都是具体冲突，保留原内容。不要用 `--replace` 绕过链接保护，不创建整目录 symlink，不把链接改到另一仓库或 npm 缓存。升级、补链或删除依所选安装方法的原有事务处理；doctor 不重复实现安装器。

用户要验证实际工具发现时，让实际选定的 CLI 执行最小读取并记录来源；单纯 realpath 相等只证明文件系统关系。Home 只检查本次实际需要的能力，不维护固定的全 CLI 测试矩阵。

## 修复与复验

先给出具体文件/ID、观察、影响和建议 owner。主入口缺失时仍能运行本包的最小诊断，不要求先加载缺失文件或安装其他 owner。默认只诊断；当前任务已授权修复时，直接把基线、原件位置和范围交 owner，保留已有决定，不重复征求相同许可。修改由 owner 先读、合并、写后回读；不批量删除历史或自动迁移知识。

对未取得新项目证据的问题保持待核实，不能把文件时间或生成时间当事实验证时间。只复验受影响项，并报告已修复、仍受阻和未检查范围。不得把诊断脚本退出 0 或没有结构错误写成项目功能、Agent 生命周期或所有知识均健康。
