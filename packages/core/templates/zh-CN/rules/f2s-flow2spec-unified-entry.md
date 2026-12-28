---
description: Flow2Spec 统一知识库入口，按 .Knowledge 渐进式读取
alwaysApply: true
---

# Flow2Spec 统一入口规则

本项目知识库已统一到 `.Knowledge/`，请按以下顺序读取，避免无范围检索。

## 项目根 CLI 开关（必须按需读取）

业务仓库**项目根** `flow2spec.config.json`（`flow2spec init` 在文件缺失时补齐）含布尔字段 **`subAgent`**、**`switchAgentVerification`**（**切换 agent 校验**），默认 `false`。执行任意 **`f2s-*` 技能**或与 Flow2Spec 初始化相关的说明前，须读取该文件；技能或规则中凡写「仅当 `subAgent` / `switchAgentVerification` 为 true」的步骤，**必须按文件实际值决定是否执行**；缺失字段或文件不存在时均视为 `false`。

> **`init` 与择路**：**`flow2spec init`** 会把统一入口写入当前仓库；**Cursor / Claude** 读取配置根 **`rules/f2s-flow2spec-unified-entry.*`**，**Codex** 读取 **`.codex/topics/f2s-flow2spec-unified-entry.md`**。两处正文同源，按当前工具读取对应入口即可；技能引「统一入口」时，在 **Codex** 以 **`.codex/topics/f2s-flow2spec-unified-entry.md`** 为准。

### 两字段语义（模板约定）

- **`subAgent`**：`f2s-*` 技能若规定某步骤「用子 agent 执行」，则 **`true`** 时按技能使用子 agent，**`false`** 时在主 agent 内完成。用户可在对话中要求「**仅当**本项为 **`true`** 时，由主 agent **动态判断**哪些子任务适合交给子 agent」——**仅当配置为 `true` 时该要求有效**；配置为 `false` 时凡依赖拆子 agent 的该段说明**不生效**，全部在主 agent 完成。`subAgent=true` 时，主 agent 必须在技能正文前段显式判断本次是否拆子；即使判断不拆，也必须输出不拆原因。**各 `f2s-*` 在工作哪一阶段必须或建议使用子 agent** 由技能正文逐步约定；技能未写明时不默认拆子。
- **`switchAgentVerification`（切换 agent 校验）**：落盘或变更后的**验证/复核**（对照清单、diff、自检）**不是**「一律在主 agent」；默认以**落盘侧所在 agent 为「当前 agent」**，在该会话内完成校验（**子 agent 落盘的就在子 agent 内验，主 agent 落盘的就在主 agent 内验**）。**仅当**① 配置 **`switchAgentVerification` 为 `true`**，**且** ② **当前 `f2s-*` 技能正文**对该步骤**明确写出**「当 **`switchAgentVerification`** 为 **`true`**」时，才启用**交叉校验**：**子 agent 落盘的 → 由主 agent 校验**；**主 agent 落盘的 → 由子 agent 校验**（**须**已存在子 agent 会话，即 **`subAgent` 为 `true`** 且实际拆出子任务；若 **`subAgent` 为 `false`**，无子侧可承接，**「主落盘→子验」不发生**，校验**全部在主 agent 内**完成）。配置为 `false`、或技能未写依赖本项、或用户仅泛泛要求「给对方验」的：**不**启用交叉，仍在**落盘侧 agent**内完成验证。

### Git worktree 与子任务工作目录卫生（`subAgent: true` 或并行子任务时必读）

部分环境会为子 agent / 并行尝试创建 **独立 `git worktree`** 或等价隔离目录。规则如下：

1. **谁创建谁收尾**：子侧创建则子侧在返回前尽量清理；若子会话已结束无法清理，**主 agent 合并结果后**必须执行清理，**禁止**依赖「稍后自动回收」。
2. **收尾动作（必须）**：对**仅为本次子任务**添加的 worktree，在合并或丢弃该子任务结果后执行 `git worktree remove <path>`（工作区干净仍失败时再用 `git worktree remove --force <path>`，**须确认**该路径无他人未提交修改）；随后 `git worktree list` 自检，**禁止**留下已知孤儿路径。
3. **中断 / 用户换题前**：若本会话曾添加 worktree，在结束前**必须**完成上述移除或在 `task.md`「## 备注」写明残留路径与删除命令，并视情况写入 **`user-todos.md`** 请用户本地执行（见 `f2s-task`）。
4. **禁止**：子任务已结束、主分支已继续开发，仍长期保留仅用于尝试的 worktree 目录（易造成混淆提交、磁盘堆积）。

## 读取顺序（必须）

1. 先读 `.Knowledge/manifest-routing.json`，优先按 `taskToTopicRules` 路由；初筛证据为每条规则的 `task` 名与 `summary`（一句话意图摘要）；按需根据 `matcherPath` 读取 matcher 分片获取词表(`includeAny` / `includeAll` 资格词、`excludeAny` / `excludeAll` 否决词;否决门恒胜,优先于 `task` 精确命中,详见 `topics/kb-routing-summary.md`);无法命中时进入补召回阶段。
   - 若命中主题在 `topicDependencies` 中存在依赖，先读依赖主题，再读主主题。
   - 路由清单仅通过 `f2s-*` 技能流程维护，不依赖额外 CLI 子命令。
2. `.Knowledge/index.md` 按需读取，仅用于确认主题语义与边界。
3. 再读 `.Knowledge/topics/<topic>.md`（**路由摘要**：主题 id、路径约定、下一步指针）；若主题为 **`implement-tech-design`** 或 **`f2s-doc-routing`**，**必须继续读取**配置根 **`rules/f2s-implement-tech-design.*` / `rules/f2s-stock-docs-vs-req-docs.*` 全文**作为执行依据（`.Knowledge/topics` 内同名文件不重复长文）。
4. 若需要背景，再读 `.Knowledge/stock-docs/<doc>.md`。
5. 仅在前四步不足时下钻业务源码。
6. 命中后必须执行 `match -> expand -> verify -> act`：
   - `match`：以规则的 `task` 名与 `summary` 做语义匹配取主候选；`summary` 与 `includeAny` 均为语义锚而非字面白名单，允许近义命中；
   - `expand`：展开 `topicDependencies`，并保留次高候选做补充校验；
   - `verify`：执行前做缺口检查（关键主题/边界/上下文是否缺失）；**若命中主题正文未覆盖用户问句的核心名词，必须并读次高候选的 `summary` 与 matcher 分片再定，不得直接作答**；
   - `act`：仅在置信度足够时执行；低置信度必须先澄清。
7. 仅在以下条件之一成立时，允许执行跨 matcher 全量补检索（top-k）：
   - `taskToTopicRules` 无命中；
   - 主候选与次候选分差过小（低置信度）；
   - 缺口检查失败（关键主题/依赖/上下文缺失）；
   - 用户明确要求“全量检查/不要遗漏”。

## 任务分流

- `f2s-doc-polish` 只处理对外展示、用户文档及相应页面的排版。保留原有信息，排除业务 UI、内部工作记录和知识库。
- 技术方案实现：先读 `.Knowledge/topics/f2s-implement-tech-design.md`（摘要），再读 **`rules/f2s-implement-tech-design.*` 全文**；需求文档默认位于 `.Knowledge/req-docs/`。
- 目录边界判断：先读 `.Knowledge/topics/f2s-stock-docs-vs-req-docs.md`（摘要），再读 **`rules/f2s-stock-docs-vs-req-docs.*` 全文**。

## 机读事实源口径（规则层）

- `taskToTopicRules`：任务路由第一优先级。
- `taskToTopicRules[].summary`：初筛召回字段（一句话意图摘要），由 `flow2spec kb build` 从 topic frontmatter `summary` 机械同步，不手写 manifest 侧；作语义锚参与 match 初筛。
- `taskToTopicRules[].matcherPath`：匹配词分片直链路径，按需读取单个 matcher 文件。
- `taskToTopicRules[].matcherId`：matcher 的稳定标识，需与 matcher 分片内 `id` 一致。
- `topicDependencies`：主主题命中后先加载依赖主题。
- `topicMetadata`：主题治理元数据，只影响阅读预期，不参与 matcher 命中，不决定是否读取 topic，不改变执行强制性；执行强制性始终以 `AGENTS.md`、rules、skills 与 topic 正文中的明确要求为准。读到 `topicMetadata[topicId].primary` / `tags` 时：`config` 关注配置项、开关、默认值、初始化参数；`policy` 优先检查正文中的必须/禁止/门禁/流程约束；`feature` 作为已落地业务/产品能力背景；`module` 作为目录、包、模块边界与工程结构背景。`confidence` 仅允许 `manual` / `inferred`；无明确分类证据时不写 metadata。
- `matcherPath(includeAny/includeAll/excludeAny/excludeAll)`：任务关键词匹配词表(前两者为资格门,后两者为否决门;详见 `topics/kb-routing-summary.md`)。
- `fallbackTopic`：任务与关键词都未命中时必须读取，但仅作低置信度兜底，不是最终执行依据。
- `.Knowledge/manifest-routing.json + matcherPath 分片文件` 是机读事实源（关键词仅在 `matchers/*.json`）。
- `.Knowledge/index.md` 不是机读事实源，仅作人读导航与语义边界校验。
- 进入 `fallbackTopic` 后，必须先补召回或澄清，再决定是否执行改动。

## 知识缺口与对策（分场景）

| 情况 | 对策 |
| --- | --- |
| **1a 库里有文档但未配路由** | 用 `f2s-kb-build` / `f2s-kb-sync` / `f2s-kb-add` 补 `taskToTopicRules`、`matcherPath` 分片、`topicPaths`；扩充 `includeAny` / `includeAll` 覆盖用户常用说法,必要时用 `excludeAny` 排除误路由。Agent 侧：走 `fallbackTopic` 分诊并提示「需补路由」，**不**靠全仓扫文件代替配置。 |
| **1b 命中了但上下文不够** | 先 `expand`（`topicDependencies` + 次高候选），再 `verify` 点名缺哪份 `stock-docs`/`req-docs` 或哪段 topic；仍不足则 **向用户要文档或路径**，不要无门槛跨 matcher 全量补检索。**Agent 若需下钻源码**：须先对用户做**可见的缺口说明**（已读 KB、缺什么、拟读哪 1～2 个文件），见 **`f2s-knowledge-preflight`**「缺口闸门」；**禁止**无说明地连续 `Grep`/乱序探源。 |
| **2 库里没有对应文档** | 一次读完 routing + 已命中 matcher + 相关 topic 后，在回复中 **明确承认知识库无覆盖**，再选：下钻业务代码 / 请用户补充 `req-docs` 或 PRD。**禁止**用反复读清单假装「再找一遍就会有」。**下钻源码前**同样须满足 **`f2s-knowledge-preflight`**「缺口闸门」的可见说明。 |
| **2a 反复读清单耗 token** | **同一任务线内** `manifest-routing.json` 视为稳定快照：再次全文读取须说明理由（例如用户声明已通过 `f2s-kb-build` / `f2s-kb-sync` / `f2s-kb-add` 等更新路由或知识、或**手动编辑**了 manifest/matcher）。**勿将**仅执行 **`flow2spec init`** 等同于「业务知识库已更新」：`init` 以配置根落盘、目录补齐与包级路由结构对齐为主；**stock-docs / req-docs、topics 路由摘要、matchers 词条**由 **`f2s-*` 技能流程**维护；`init` 会把规则写入配置根 **`rules/*`**（或等价扩展名），并为 Codex 写入 **`.codex/topics/*.md`**。只读 **当前规则对应的单个** `matcherPath`；不要为枚举而遍历整个 `matchers/` 目录。`index.md` 仅在需核对主题语义时打开，禁止与 manifest 交替「刷清单」。 |

### 知识缺口的执行层要点（避免「表里有写、行为没做」）

- **「向用户说明」「明确承认无覆盖」必须是用户可见的自然语言**，不得仅在内部分析或工具链中隐含带过；细则与停步条件见 **`f2s-knowledge-preflight`**（缺口闸门、探索次数上限）。
- **禁止**在命中 **1b / 2** 后，未做上述可见说明便进入「多文件 + 依赖目录」的链式探源；每出现一个新的「入口符号」就再 `Grep` 一轮，属于典型反模式。
- **HTTP 状态、错误正文、重定向与否**等事实，**不得以训练数据或他库经验代答**；须以当前仓库内**本次已读到的实现**为准。
- 普通问答下钻源码并据此补答时，先按 **`f2s-knowledge-preflight`** 完成首读与缺口闸门，再按 **`f2s-kb-feedback-closing`** 完成最终知识库补充建议收口；只提示，不自动落盘。

## 代码完成后的知识库自动同步

单独执行 `f2s-doc-polish` 时，对外展示与用户文档的内容和排版改动跳过以下自动同步，知识库只读。其他实现任务仍按原流程核对事实。

所有 `f2s-*` 技能由 agent 核对来源、措辞、格式与输出路径，同轮完成交付，无需用户复核文案、大纲、草稿或分组。用户明确要求预览或只读时尊重其范围。缺失关键业务输入、互斥事实及破坏性操作授权按各技能处理。

代码变更完成并验证后，主 agent 在归档或答复前执行一次下述同步，包括直接改代码、按方案实现及任务续作。此步骤属于当前流程，独立于 `intentRecognition` 和 `changeTracking.*`，无需用户发出同步指令。

1. 读 `flow2spec.config.json`。以任务开始时的文件内容和本次实际改动（含新增、删除）为界，排除无关改动。仅记录实现证实的行为、契约、配置和边界。普通问答、排查、解释对知识库只读，路由漏匹配也只提示。只做规划或文档、实现未完成、知识库未初始化或用户明确要求跳过时，结束自动同步。显式知识维护依用户指定范围执行。
2. 自动同步前执行 `flow2spec kb pending --json -- <本次文件...>`（项目相对路径，含删除路径），保留 `pending` 和 `token`。只分析 `pending`，已记录的 `covered` 跳过。显式补录存量能力仍按指定范围执行。文件若混有未核实的他人改动，只同步本任务事实，勿将整个文件标记为已覆盖。无 Git、旧 CLI 或命令失败时按实际差异核对，保留未记录状态。
   主 agent 汇总后对照主题正文和路由。事实已覆盖或没有知识增量时跳到步骤 6。知识库写入本身不触发同步。
3. 写前读 `f2s-topic-authoring`，优先原位修订。生成含 `taskId`、`developerId`、`baseRevisions`、`changes` 与证据的 `kb-delta`，复用当前任务的 `kb-delta.json`，无任务目录时使用临时文件。按需使用 `appendBody`、`replaceBody`、`updateFrontmatter` 或 `createTopic`（含 `taskRule`、`matcher`）。
4. 主 agent 执行 `flow2spec kb plan <delta>`，可合并才执行 `flow2spec kb apply <delta>`，按需同步索引、来源文档与匹配词，再执行 `flow2spec kb build` 和 `flow2spec kb check`，也可用等价内置能力。revision 冲突先重读，保留并发改动，重新计算剩余差异再预演。重试前核对已应用内容，避免重复追加。
5. 语义冲突、校验失败或无法确定归属时停止相关写入，报告路径、原因及已应用范围，保留未完成任务。仅实际写入且校验通过才报告已同步。 通过校验后归档已应用的 delta 或清理临时文件。
6. 对整批已核实的 `pending` 执行 `flow2spec kb record <token> -- <pending 路径...>`，包括核实后无需写知识的情况。空批次、未完成、冲突、校验失败均不记录。部分成功时仅对成功文件重新取快照并核对后记录。快照失效时重新比对变动，禁止直接用新 token 覆盖。指纹失败只影响后续复用，报告原因。仅实际写入并验证后更新 `.Knowledge/.last-sync.json`（ISO `syncedAt`、`skill`、可选 `developerId`），仅供追溯。

## 知识库落盘文风（全局，写 stock-docs / topics / index 时适用）

**肯定式优先**：表述正确信息时，直接说"是什么 / 在哪里 / 怎么做"，禁止用"不是 X / 非 X / 不再是 X"来传达——即使旧描述是错的，否定旧版也会让读者在脑中锚定错误前提。

- 错：`随包 import，非 window 注入`
- 对：`通过 import { <符号> } from '<包名>' 引入`

**例外（应显式否定）**：A、B 两种做法在逻辑上均正确，但项目已做出**排他性选择**时，须写出「不用 B」——不说清楚，读者无法判断 B 是否仍可选。

## 知识库版本自检（hook 自动触发；每日首次，仅 updateCheck.enabled=true 时）

各已初始化客户端在支持时使用自身的启动 / 更新机制，具体以生成的客户端入口为准。不提供 hooks 的客户端继续通过生成的 rules、skills、`AGENTS.md` 或 topics 镜像工作。版本检查脚本在客户端支持时完成版本比对并注入升级提示；项目级技能发现客户端通过 `flow2spec init dsh` 使用 `.dsh/skills/` 与 `.dsh/topics/`。

普通问答期间只展示已有更新提示，延后会写文件的检测、更新与初始化。

**规则层双保险**（与脚本缓存互为备份）：

1. 读 `flow2spec.config.json` → 若 `updateCheck.enabled` 不为 `true`，跳过，不做任何提示。
2. 读 `.Knowledge/update-check.json` → 若文件存在且 `checkedAt` 与今日为同一自然日，不重复查 npm。按两种场景分别处理：
   - **`coreUpdateAvailable=true` 且 `templateUpdateAvailable=false`**（Core-only 更新）：Agent **必须**在本轮回复开头**主动代跑** `flow2spec update --cli`（若全局 CLI 缺失，fallback `npx @double-coding/flow2spec update --cli`；仍失败则一行报告，不阻塞）+ 幂等 `flow2spec init <已初始化的 agents>` 刷新 Hook，跑前告知用户一行"正在自动更新 CLI/Core，不涉及知识库主题变更"，跑完删除 `.Knowledge/update-check.json`，**不进入** `f2s-kb-upgrade`，**无需征询用户**（Core-only 不影响知识库主题）。
   - **`templateUpdateAvailable=true`**（Template 变更，可能同时 Core 也变）：Agent **必须**在本轮回复开头转告用户提示，**并询问用户是否代跑**；用户同意后代跑 `flow2spec update --cli` + init，然后按 `projectRev` / `pkgRev` 判定：相等则删除缓存结束；不等则进入 `f2s-kb-upgrade` skill（可从其步骤 2c 起继续）。
   - `.Knowledge/manifest-routing.json.version` 表示 Template Version，禁止与 Core Version 直接比较。
3. 上述两步均未跳过时：执行当前 agent 配置根下的更新检测脚本（Claude：`node .claude/hooks/f2s-update-check.js`；Cursor：`node .cursor/hooks/f2s-update-check.js`；Codex：`node .codex/hooks/f2s-update-check.js`），解析标准输出的 JSON：
   - 若含 `hookSpecificOutput.additionalContext`：**告知用户**该内容，并按其中 agent-instruction 分别处理 Core-only 与 Template 更新。
   - 无输出或解析失败：静默，不提示。
4. 以上步骤出现任何错误，静默跳过，不影响正常对话。

## 主题创作（Topic Authoring）指针

新增或修改 `.Knowledge/topics/<topic>.md`、调整 `manifest-routing.topicDependencies`、删除 / 迁移 topic 时，**创作侧** 准则以 **`rules/f2s-topic-authoring.*`** 为单一事实源（**Cursor/Claude**：`rules/f2s-topic-authoring.mdc`；**Codex**：`.codex/topics/f2s-topic-authoring.md`）。本入口为**消费侧**（如何按已有 topic 路由 / 读取 / 兜底），与之并存；硬冲突时以本入口为准。`f2s-kb-build` / `f2s-kb-add` / `f2s-kb-feat` / `f2s-kb-fix` / `f2s-kb-sync` / `f2s-kb-rm` 在涉及 topic 落盘前须 Read 该条全文。

## 禁止项

- **下发内容中性约束**：技能、规则、知识正文中的示例须**中性**——勿写特定业务域名称、单一组织 npm 包名、仅 Flow2Spec 产品仓存在的 `docs/` 路径；用 `<能力>`、`src/<模块>/` 等占位。
- 使用 `git worktree` 或隔离目录跑子任务后，**禁止**在未 `git worktree remove` / 未交接删除命令的情况下结束会话（见上文「Git worktree 与子任务工作目录卫生」）。
- 未查看 `.Knowledge/manifest-routing.json` 前，禁止进行全仓无范围扫描；`.Knowledge/index.md` 在需确认主题语义时再读，禁止与 manifest 交替重复读取以代替决策。
- 禁止把 `stock-docs` 作为直接编码输入文档；按方案实现应使用 `req-docs`。
- 禁止把 `fallbackTopic` 当作最终命中直接实施改动。
- 禁止在不满足触发门槛时执行跨 matcher 全量补检索。
