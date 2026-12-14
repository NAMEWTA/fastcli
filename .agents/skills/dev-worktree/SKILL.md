---
name: dev-worktree
description: 在明确需要隔离时创建或接手 Git worktree，审计和回收已完成检出，将同一批子分支逐一合并回直接父分支并保留双亲提交。适用于并行实施、指定基线隔离和工作树清理。
---

# Git 工作树

沿用当前任务、代码基线和授权。用户明确要求隔离，或现有改动、并发写入需要独立检出时，按[创建与接手](references/lifecycle.md)核对仓库、路径和分支。普通单项任务可在现有工作区完成。

- 新检出放在主检出的 `temp/skills-hub/worktree/<任务名>/`。已有宿主工作树按 Git 登记的实际路径接手，核对归属及其保留策略。创建、初始化和新增集成树前，复用 `.agents/skills-hub/dev/context/environment.md` 或已有权威位置中有效的预算；缺失或失效时按目标主机的当前资源、已有占用与本次负载决定何时启动。
- 同一直接父分支的本批任务都交回后，按[逐个合并回父分支](references/parent-merge.md)在独立集成树验证双亲提交，再推进父分支。出现冲突时调用 `dev-merge-conflict`，沿用同一任务、操作和验证要求。
- 接到审计或清理任务时，读取[只读审计](references/worktree-audit.md)和[工作树清理](references/worktree-cleanup.md)。确认归属、写入权交回、实际直接父分支的落地证据和清理授权后，核实任务进程退出并回收检出。按复测结果归还资源额度。

在现有 change 记录检出位置、分支、基线与实际验证。每项合并保留父分支原提交、子分支提交和合并提交的 SHA，从 Git 读取提交图。托管 PR 由 `dev-pr` 接续，指定环境发布由 `ops-deploy` 接续。
