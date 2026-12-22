# 识别现行规则与诊断范围

只检查 Home 时，直接按 [Home 诊断](home.md)核实指定根和本次需要的技能。缺少入口或技能也在此分支报告，不启动下方的项目盘点、升级或安装。

## 先确定依据

1. 核对本次目标的真实工作根、当前位置和工作树。Home 管理根、目标仓库、运维根或远程共享盘可能不同。根目录不明确时先定位，不能拿当前技能安装位置代替。
2. 在不跟随未知链接的前提下，读取项目根 `AGENTS.md`、已有的 `.agents/skills-hub/AGENTS.md` 与实际涉及的领域入口。某个入口缺失就注明缺口，继续从已安装包和本页核实。避免全盘扫描。
3. 对照该根 `.agents/skills/<安装名>/SKILL.md`、实际使用的方法和有效业务指针，核实安装名、职责和项目采用的约定。`.claude/skills/<安装名>` 只应指向同仓本体。用户自建同名目录、孤立链接和另一个工作区的安装都不足以认领资料。独立中文上游包不建立业务域。
4. 对照当前随包规则、目标项目明确约定和已安装方法。`.agents/skills-hub/version.json` 只记录上次成功安装所用的包版本，部分升级可混用不同版本。文件缺失、损坏或技能规则相互冲突时，给出具体来源及不确定项。先从已有可信分发和项目事实核实当前目标，完整升级按 npm latest 或用户指定源码核实版本，依据不足时保留现场。
5. 对已确认安装或使用的领域，逐项检查必需目录及固定导航。旧位置命中只说明有候选，检查业务身份后再决定归属。未使用的域无需补建。缺少业务记录不能靠空文件修复。

## 只读盘点

可在任意目录用 Node.js 22.14+ 运行本包的[盘点脚本](../scripts/inspect.mjs)。第一个参数必须是已核实的项目根绝对路径，后面逐个给已确认的领域名，可选 `dev`、`home`、`ops`、`system`、`tools`、`offices`、`learning`。已安装 `offices-poster` 或已有海报资料时才检查 `offices`。例中替换两处绝对路径。若目标只安装本技能，传 `tools` 即可。

```sh
node "/当前包/scripts/inspect.mjs" "/目标项目" tools dev
```

输出到标准输出，`root` 为解析后的实际根。`navigation` 只比对统一导航和给定领域的固定模板，未传领域时只比对统一导航。`previous` 列出四个旧域与原 system 下两类终端资料的候选路径或不可访问位置，仅查看路径类型。窄范围请求若不允许探测其他域，改为手动检查指定路径。脚本不读取业务正文、不联网、不写文件。退出码 0 表示已返回清单，即使有缺口也需判断。退出码 1 表示参数、根或模板读取有误，先核实原因。

| 状态 | 判断 |
| --- | --- |
| `missing` | 目标或祖先不存在。先找原件和旧入口，再判断是否补齐 |
| `present` | 固定入口字节相同，或候选目录存在。另查真实入链与业务归属 |
| `different` | 文件不同。核实版本、换行、人工补充与适用规则，保留独有内容 |
| `user` | 现有 Home 入口不同，保留原字节和修改时间 |
| `blocked` | 查看位置和原因，链接、硬链接、拒读或类型冲突均保留现场 |

脚本不判定安装归属、Git 登记、忽略效果、终端占用和内容安全。每次修复仍要完成[操作前核对](repair.md)。无 Node 环境按下表手动逐件检查。只读模式报告现场、依据、风险、建议动作和未核实范围，至此停止。

## 固定入口的完整集合

表内位置以 `.agents/skills-hub/` 为根，各目录的入口名均为 `AGENTS.md`，区分大小写。模板保存的是要放入目标目录的正文，其中相对路径一律按目标文件位置解释。

| 适用范围 | 目录与随包模板 |
| --- | --- |
| 统一导航 | [统一根](../assets/navigation/skills-hub.md) |
| dev | [dev](../assets/navigation/dev.md)、[dev/changes](../assets/navigation/dev/changes.md)、[dev/notes](../assets/navigation/dev/notes.md)、[dev/project](../assets/navigation/dev/project.md)、[dev/context](../assets/navigation/dev/context.md)、[dev/deploy](../assets/navigation/dev/deploy.md)、[dev/archive](../assets/navigation/dev/archive.md)、[dev/archive/changes/implemented](../assets/navigation/dev/archive/changes/implemented.md)、[dev/archive/changes/rejected](../assets/navigation/dev/archive/changes/rejected.md) |
| home | [home](../assets/navigation/home.md)，只在不存在并且没有待恢复原件时补齐 |
| ops | [ops](../assets/navigation/ops.md) |
| system | [system](../assets/navigation/system.md) |
| tools | [tools](../assets/navigation/tools.md) |
| offices | [offices](../assets/navigation/offices.md)，海报系列索引与知识由 `offices-poster` 按需维护 |
| learning | [learning](../assets/navigation/learning.md)，保护索引、文章、反馈、计划与课次，保留旧阅读档案，不改写文档内的路径示例 |

项目根 `AGENTS.md` 由项目维护。有效业务指针变化时，在授权范围内只改受影响的链接。Home 结构可按 [Home 诊断](home.md)只读核对，知识语义和登记由 `home-knowledge` 或 `home-setup` 按职责处理。剧本索引 `tools/playbooks/AGENTS.md` 和项目知识分类索引由原方法随实际内容维护。没有真实内容时不预建剧本、Change、报告、运行、主机、知识分类或临时目录。

正式项目资料归各自领域，临时原件归项目根 `temp/skills-hub/<领域>/`。对旧位置，优先将 `.agents/<领域>/` 和 `temp/<领域>/` 下的 dev、home、ops、system 资料作为历史候选。识别原 system 的 Herdr 两类子树时按[交接方法](herdr.md)拆分。不要接管偶然同名的第三方工具目录。
