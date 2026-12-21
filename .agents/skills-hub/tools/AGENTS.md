# 跨领域工具与流程辅助

业务决策、交付与验收留在原领域。

- 操作 Gitea 用 `tools-gitea`。
- 创建、查找、检查或接续剧本用 `tools-playbook`。按名称先读 `./playbooks/AGENTS.md`，再读选中正文。按路径直接读指定文件。项目通用规则按需查 `./playbooks/common/AGENTS.md`，执行时读当前步骤引用的规则。
- 没有原领域记录且确需接续时才读写 `./runs/<run-id>.md`。
- 明确选择 `tools-herdr-core` 时读取 `./herdr-core/` 的指定主题。历史 `./herdr/` 仅用于原任务交接。
- 运行 `tools-doctor` 自动升级已有技能、迁移资料、修复引用并清理已核实的旧目录。明确只检查时不写入。

业务目录按需建立。工具运行原件归项目根 `temp/skills-hub/tools/`。
