---
id: f2s-req-plan
revision: 0
summary: "需求/变更的任务规划拆解与并行实现流程"
dependsOn: [f2s-task]
primary: policy
confidence: manual
---
# f2s-req-plan（路由摘要）

> 长文见配置根 **`skills/f2s-req-plan/SKILL.md`**。  
> **`.task/` 真值源**：配置根 **`rules/f2s-task.*`**（Codex：`.codex/topics/f2s-task.md`）。  
> 设计背景（可选）：[任务清单与变更追踪](../stock-docs/<任务清单说明>.md)。

## 依赖

执行本主题前须先读依赖主题 **`f2s-task`**（`manifest-routing.topicDependencies`）。

## 作用

从技术方案或需求描述出发，依次完成续作分诊、规划落盘、实现、自动同步知识库与归档。

1. 步骤 0：`flow2spec.config.json` + **`f2s-task` 全文**
2. `f2s-task`「任务开始」：检查 `todo.json` / keywords 续作
3. 主 agent 自检草稿后同轮落盘
4. 落盘 `task.md` / `context.md` / `user-todos.md` / `todo.json`（`linkedSkill: f2s-req-plan`）
5. 实现并按步打钩；用户代办写 `user-todos.md`。验证后按统一入口自动同步知识库。
6. 满足归档门禁后移入 `completed/<YYYYMMDD>-<task-name>/`

不依赖 `changeTracking`，但 **始终** 服从 `f2s-task`。

## 下一步

- 技能全文：`skills/f2s-req-plan/SKILL.md`
- 任务规则：`rules/f2s-task.*` 或 `.codex/topics/f2s-task.md`
