# 跨领域工具与流程辅助

业务决策、交付与验收留在原领域。

- 操作 Gitea 用 `tools-gitea`。
- 剧本用 `tools-playbook`。按名称查 `./playbooks/AGENTS.md` 后读正文，按路径直接读。通用规则查 `./playbooks/common/AGENTS.md`，执行时读当前步骤引用的规则。
- 没有原领域记录且确需接续时才读写 `./runs/<run-id>.md`。
- 点名 `tools-herdr-core` 时读 `./herdr-core/` 指定主题。旧 `./herdr/` 仅用于原任务交接。
- `tools-doctor` 升级技能、迁移资料、修链和清理已核实的旧目录。Home 诊断和仅检查均只读。
- 仅用户主动调用 `tools-prompt-audit` 时审计项目指令。

业务目录按需建立。工具运行原件归项目根 `temp/skills-hub/tools/`。
