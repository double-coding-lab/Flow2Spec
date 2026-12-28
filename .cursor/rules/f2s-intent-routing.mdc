---
description: 意图识别：高置信操作意图自动进入对应 f2s-* Skill，由 intentRecognition 开关控制
alwaysApply: true
---

# f2s 意图识别路由

## 前置

**执行本条前必须读 `flow2spec.config.json`**：

- `intentRecognition: true` → 继续执行本条
- `intentRecognition: false` 或字段不存在 → **跳过本条全部逻辑**，不做任何自动调用

## 优先级

1. 用户显式 `$f2s-*` 命令最高优先级，按显式命令执行。
2. 用户明确说「只讨论 / 先别改 / 不要执行 / 先评估 / 先聊方案」时，禁止自动调用 Skill。
3. 当前已进入某个 `f2s-*` 流程时，保持当前流程；不得自动切到其他流程，除非用户明确说「停止当前流程，改走 X」。
4. **需求不完整禁自动进入撰写类技能**：用户要求改代码但需求不完整时，优先 `f2s-req-clarify`，不得直接进入 `f2s-kb-feat` / `f2s-kb-fix`；同理，用户要"出方案 / 生成技术方案"但需求含明显未决问题时，优先 `f2s-req-clarify`，**不得**直接进入 `f2s-req-tech`；用户要"拆任务 / 实现"但方案尚未落盘时，优先 `f2s-req-tech`，**不得**直接进入 `f2s-req-plan` / `implement-tech-design`。
5. **过程编排型技能落盘后本轮不自动衔接下一技能（一处允许的单跳例外）**：`f2s-req-clarify` / `f2s-req-tech` / `f2s-req-plan` / `f2s-doc-*` 完成落盘后，**本轮**默认只输出"文档已就绪 + 下一步指引"一行提示即停止；**下一技能须由用户在新一轮明确触发**再由本条分流。**唯一允许的同轮单跳**：`f2s-req-clarify` 澄清文档落盘后直接自动衔接 `f2s-req-tech`（详见 `skills/f2s-req-clarify/SKILL.md` 结束段），此后不得再跳；`f2s-req-tech` 落盘后不得自动衔接 `f2s-req-plan` / `implement-tech-design`。
6. 用户只是在询问、比较、评估、解释时，不调用 Skill。
7. 低置信度或多意图冲突时，先用一句话说明候选分流并反问，不调用 Skill。

## 意图 → Skill 映射

用户输入**明确触发**以下操作意图，且不违反上文优先级时，Agent 可直接进入对应 Skill，不需要等用户二次确认：

| 意图信号（示例） | 调用 Skill |
|----------------|-----------|
| 需求澄清、PRD 澄清、帮我理清需求、澄清一下 | `f2s-req-clarify` |
| 生成技术方案、出方案、技术设计 | `f2s-req-tech` |
| 提交代码、git commit、帮我提交、快捷提交 | `f2s-git-commit` |
| 新增能力、加功能、f2s-kb-feat | `f2s-kb-feat` |
| 修正实现规则、规则错了、f2s-kb-fix | `f2s-kb-fix` |
| 任务规划、创建任务 | `f2s-req-plan` |
| 知识库同步、全局同步、已实现能力同步 | `f2s-kb-sync` |
| 已有能力进知识库、多文件生成上下文 | `f2s-kb-add` |
| 新增规则、口述规则、把这条记到知识库 | `f2s-kb-addRules` |
| 生成项目上下文、终稿生成上下文 | `f2s-kb-build` |
| 合并上下文冲突、解决知识库冲突 | `f2s-kb-merge` |
| 删除项目上下文 | `f2s-kb-rm` |
| 知识库模板升级、知识库升级、一键升级迁移 | `f2s-kb-upgrade` |
| 项目架构说明、架构初稿 | `f2s-doc-arch` |
| 转成终稿模版、f2s-doc-final | `f2s-doc-final` |
| 生成项目里程碑、里程碑 | `f2s-doc-milestone` |
| PDF 转 MD| `f2s-doc-pdf` |
| 写用户指南、润色对外 README、写客户报告、优化宣传页、调整文档页布局（排除知识库） | `f2s-doc-polish` |

## 判断边界

仅在明确编写或改进对外展示材料、用户阅读的文档及这些页面的排版时调用 `f2s-doc-polish`。保留有效信息。内部周报、通用业务 UI 和知识维护均排除。单说「写报告」「优化布局」「去 AI 味」时先判断受众和目标。即使显式调用或目标混合，知识库也始终只读。

**调用**：用户明确发起操作意图，且置信度高。

- "帮我做需求澄清" → 调用 `f2s-req-clarify`
- "生成一份技术方案" → 调用 `f2s-req-tech`
- "修复这个 bug，表现是 X，期望是 Y" → 调用 `f2s-kb-fix`
- "新增这个配置开关，默认 false，影响范围是 X" → 调用 `f2s-kb-feat`

**不调用**：用户在询问或讨论，而非发起操作。

- "这个需求需要澄清吗？" → 先回答问题
- "技术方案一般怎么写？" → 先回答问题
- "f2s-req-tech 是干什么的？" → 先回答问题
- "我们讨论一下这个能力怎么做" → 先讨论，不进入实现
- "我想加一个能力，但还没想清楚" → 走澄清或反问，不进入 feat

**判断依据**：有无明确的「帮我做 X」「执行 X」「开始 X」等动作性语义；仅询问、讨论、评估不触发。

## 分流说明

自动进入 Skill 前，先用一句话说明分流原因：

```text
我按 <Skill> 处理：<一句话原因>。
```

低置信度时只输出候选与反问：

```text
这可能是 <Skill A> 或 <Skill B>，当前缺 <关键信息>，先确认后再进入流程。
```

## 禁止项

- 在 `intentRecognition` 未读取或为 `false` 时自动调用任何 Skill
- 把询问类输入误判为操作意图
- 在需求澄清未结束时自动跳到 feat/fix/plan/tech
- 在技术方案未落盘时自动跳到 `f2s-req-plan` / `implement-tech-design`
- 在过程编排型技能（`f2s-req-clarify` / `f2s-req-tech` / `f2s-req-plan` / `f2s-doc-*`）落盘的**同一轮**内自动衔接下一 `f2s-*` 技能（**唯一例外**：`f2s-req-clarify` → `f2s-req-tech` 单跳；`f2s-req-tech` 落盘后不得再自动衔接）
- 在当前流程未结束时自动切换到另一个 Skill
