---
name: f2s-git-commit
description: 提交前按文件指纹仅补录未同步变更，快捷提交跳过覆盖检查，展示首行后直接提交，拉取需授权；触发：f2s-git-commit、提交代码、快捷提交、git commit、帮我提交
---

> 执行口径：本技能代用户执行 git 操作；不使用 `git add -A` / `git add .`，不跳过 hooks（`--no-verify`），不自动 push。**`git pull` / `git fetch` 合并入本地前必须取得用户对「拉取」的明确确认**；`git commit` 不要求单独一轮「确认」交互（见步骤 3–4）。用户明确要求“快捷提交”时，仅跳过步骤 2 知识库覆盖检查，其余安全步骤照常执行。

## 编排（主 / 子 agent）

- `subAgent` / `switchAgentVerification` 语义以统一入口为唯一事实源：**Cursor/Claude** 读配置根 `rules/f2s-flow2spec-unified-entry.*`；**Codex** 读 `.codex/topics/f2s-flow2spec-unified-entry.md`。
- 本技能全程在主 agent 完成（**pull 的确认**不可下放子 agent；`git commit` 不要求单独一轮用户确认，见步骤 3–4）。

# f2s-git-commit（提交代码）

## 强制流程

### 快捷提交模式

当用户本轮明确说出 **“快捷提交”**、**“快速提交”** 或 **“quick commit”** 时，进入快捷提交模式：

- 跳过 **步骤 2：知识库覆盖检查**，不读取 `.Knowledge/topics/` / `.Knowledge/stock-docs/` 做覆盖判断。
- 不提示用户先运行 `f2s-kb-sync` / `f2s-kb-feat`。
- **不跳过**步骤 1 的变更读取与冲突标记检查。
- **不跳过**步骤 3 的提交信息生成与展示。
- **不跳过**步骤 4 的精确 `git add <文件列表>`、正常 `git commit` 与 git hooks。
- **不得**因快捷提交使用 `git add -A` / `git add .` / `--no-verify` / 自动 push。

### 步骤 1：读取变更（只读）

```bash
git status --short
git diff HEAD
```

- 从 `git status --short` 区分三类文件：
  - **Staged**：已 `git add`，前缀为 `M `、`A `、`D `（首列非空）
  - **Unstaged**：已追踪但未 add，前缀为 ` M`、` D`（次列非空）
  - **Untracked**：`??` 前缀，新文件尚未追踪
- 若三类均为空（nothing to commit），直接告知用户并结束。

**冲突检查（必须，先于一切）**：

扫描所有变更文件内容，若任意文件包含 `<<<<<<<`、`=======`、`>>>>>>>` 冲突标记，立即终止并提示：

```
❌ 检测到未解决的 merge conflict：
  - <文件路径>

请先解决冲突后再提交。
```

**任务文件同步与安全检查（仅当 pending 含 `.task/**`）**：

1. 读取 `flow2spec.config.json` 的 `collaboration.syncActiveTasks`（缺省 `true`）。若为 `false` 却仍出现 `.task/**` 变更，说明根 `.gitignore` 未生效；先停止提交并提示用户修正忽略规则，不要提交任务文件。
2. 对将提交的 `.task/**` 文件（重点 `user-todos.md` / `context.md` / `todo.json` / `kb-delta.json`）做敏感信息扫描：密码、token、secret、API key、私钥、数据库连接串、内网地址。命中即停止，列出文件与行号，要求用户移除或改为占位；不得直接提交。
3. 若检查通过，`.task/**` 与代码一起提交；归档任务产生的删除 diff 也要一并提交。收尾提示中说明同步了哪些任务文件。

### 步骤 2：知识库覆盖检查（默认必须；三种情况可跳过）

若处于**快捷提交模式**，本步骤直接跳过，并在步骤 5 收尾提示中说明“已按快捷提交跳过知识库覆盖检查”。

**先判断 `.Knowledge/` 是否存在：**

- 若 `.Knowledge/manifest-routing.json` 不存在：跳过本步骤，在步骤 5 收尾提示「项目尚未初始化 Flow2Spec 知识库，建议运行 flow2spec init」，继续步骤 3。

**跳过判定：改动纯文档 / 知识库自身**（进入覆盖检查前先判定）

若步骤 1 收集到的 pending 文件路径**全部**命中以下模式,直接跳过本步骤（在步骤 5 说明「本次改动纯文档,已跳过覆盖检查」）：

- `.Knowledge/**`（改的就是知识库自己,检自己无意义）
- `docs/**` / `docs/en/**`
- `README*.md` / `LICENSE` / `CHANGELOG*`
- `.claude/**` / `.cursor/**` / `.codex/**`（agent 配置根,由 flow2spec init 分发,与业务能力覆盖无关）
- `.task/**`（个人任务过程状态；是否随代码同步由 `collaboration.syncActiveTasks` 决定）
- `presentations/**` / `assets/**` / 其他纯静态资源

**任一**文件落在 `src/` / `lib/` / `cli.js` / `templates/` / 业务代码目录时,本捷径**不生效**,继续走覆盖检查。

**按文件指纹筛选变更**

1. 先执行 `flow2spec kb pending --json`，限定提交范围时追加 `-- <项目相对路径...>`。默认视图对应即将完整暂存的工作区内容。仅提交暂存区或部分暂存时用 `--staged`，对照 `git diff --cached`。混合范围分批比对。确保相关知识文件随代码提交。
2. `pending` 为空且 `hasDeltas=false` 时直接进入步骤 3，跳过知识库全量校验、topic 读取和语义分析。Git 差异、冲突与 hooks 照常检查。旧 CLI、异常或无法判断时按本次实际差异检查，禁止当作命中。
3. 有待处理项时执行 `flow2spec kb status --json`，检查 validation、routingDrift 和当前任务的 delta。仅处理归属明确且未应用的本次增量。仅对 `pending` 文件分析知识缺口，跳过 `covered`。保留本次 token，无需再次扫描全量。
4. 按 `f2s-flow2spec-unified-entry`「代码完成后的知识库自动同步」执行 `plan → apply → build → check` 或确认事实已覆盖。按同一视图执行 `flow2spec kb record <token> [--staged] -- <pending 路径...>`。暂存视图需先精确暂存相关知识变更。快照失效时复查变化，归属不明、冲突或校验失败时停止提交。
5. 补录后刷新提交范围并复查冲突。部分暂存或提交内容发生变化时，以最终暂存内容重新运行 `kb pending --staged --json`，处理新增差异，保留无关工作区改动。

### 步骤 3：生成提交信息草稿（必须）

按实际提交范围生成提交信息，部分暂存时以 `git diff --cached` 为准。

#### 首行格式（必须）：类型图标 + Conventional Commits

**首行**须同时满足：

1. **以一个 emoji 开头**（与下表 `type` 对应，**禁止**用多个装饰 emoji 堆叠）。
2. 紧跟 **一个 ASCII 空格**，再写 **小写 `type`**、英文冒号 `:`、**一个空格**、**中文或英文简述**。
3. **可选 scope**：使用 Conventional 的 `type(scope):`，紧跟在 `type` 之后、冒号之前，例如 `🐛 fix(auth): 修复登录态丢失`。
4. 首行总长度建议 **≤ 72 个字符**（含 emoji；过宽时优先缩短描述）。

**推荐模板（单行）**：

```text
<emoji> <type>[(scope)]: <简述>
```

无 scope 时省略括号段，例如：`🚀 feat: 简述`。

**`type` → 首字符 emoji（固定选用下表，便于检索与发布说明）**：

| `type` | emoji | 典型场景 |
|--------|--------|----------|
| `feat` | 🚀 | 新功能、对用户可见的能力增量 |
| `fix` | 🐛 | 缺陷修复、线上/测试问题 |
| `docs` | 📚 | 仅文档、注释、README、知识库正文类 |
| `style` | 💄 | 纯格式、缩进、分号等不改变行为的排版 |
| `refactor` | ♻️ | 重构、改名、无行为变化的结构调整 |
| `perf` | ⚡ | 性能优化 |
| `test` | 🧪 | 测试用例、测试桩、快照 |
| `build` | 🏗️ | 打包、依赖、编译脚本、artifact |
| `ci` | 👷 | CI 配置、流水线、自动化脚本 |
| `chore` | 🔧 | 杂项、工具脚本、非 build/ci 的维护性改动 |
| `revert` | ↩️ | 回滚某次提交 |

**示例**：

```text
🚀 feat: 支持xxx活动缓存预热
🐛 fix(coupon): 领券窗口边界条件错误
📚 docs: 补充公共模块 QConfig 说明
♻️ refactor: 提取拼团校验为独立函数
🔧 chore: 升级 ESLint 配置
```

**正文（可选）**：第二行起可为列表或段落，**不要求**每行再加 emoji；若需条目，用 `- ` 即可。

**用户已给出首行时**：若已含上表之一且 emoji 与 `type` 一致，**尊重用户文案**；若仅有 `type:` 无 emoji，**须补全 emoji** 再进入步骤 4。

**与 `git commit` 的确认策略（必须）**：

- 在**同一条 assistant 回复**中：**先**展示拟提交说明的**首行**（及可选正文），**随后立即**执行步骤 4（`git add` 逐项 + `git commit`）。**不要求**用户再回复「确认」才允许 commit。
- 若用户在该轮对话中**已先写明**提交说明且合规，可直接使用并进入步骤 4，仍须在执行前**复述首行**再 commit。
- 用户若明确表示「改提交说明 / 换一个 type」：改稿后仍在本策略下**展示即提交**，不增加「请回复确认」门槛。

### 步骤 4：执行提交（展示说明后立即执行）

按步骤 2 后刷新过的提交清单分别处理三类文件。

```bash
# 1. Unstaged 文件：需先 add
git add <unstaged 文件列表>

# 2. Untracked 文件：需先 add
git add <untracked 文件列表>

# 3. Staged 文件：已 add，无需重复操作

# 执行提交
git commit -m "<步骤 3 定稿的完整提交信息>"
```

- 只暂存步骤 1 的提交范围及步骤 2 新增的相关知识变更。文件含无关修改时只暂存相关部分，禁止 `git add -A` / `git add .`。
- 若 pre-commit hook 失败：输出完整错误信息，提示用户修复后重新触发本技能，**不**使用 `--no-verify` 绕过。
- 若 commit 成功：读取 commit hash（`git rev-parse --short HEAD`）并进入步骤 5。

### 步骤 5：收尾提示

```
✅ commit <hash> 完成
   <提交信息首行>

[执行了覆盖检查时] 知识库已同步或已覆盖，列出涉及的主题。

[若跳过了步骤 2（.Knowledge 不存在）]
💡 项目尚未初始化 Flow2Spec 知识库，如需接入可运行：flow2spec init

[若快捷提交跳过了步骤 2]
⚡ 已按快捷提交跳过知识库覆盖检查。

[若命中跳过判定：改动纯文档]
📄 本次改动纯文档 / 知识库自身,已跳过覆盖检查。

[若本次提交包含 .task/ 文件]
📌 已同步 <N> 个进行中任务文件。另一台电脑拉取后，用相同 developerId 解析结果续作；凭据不得写入任务文件。
```

## 约束

- 禁止使用 `git add -A` / `git add .`，只 add 已确认的变更文件。
- 禁止 `--no-verify`，hook 失败须修复后重试。
- 禁止 `--amend` 已推送的 commit，除非用户明确要求。
- 禁止自动 push，commit 完成后停止。
- 默认自动补录并继续提交，快捷提交跳过覆盖检查。
- **`git pull` / `git pull --rebase` / 会改写当前分支工作区内容的 `git fetch` 后续合并操作**：**必须**先向用户说明目的与风险，**取得用户对「拉取」的明确确认**（如用户回复「确认 pull」）后再执行；**禁止**为 commit 而顺带静默 pull。
- **`git commit`**：**不要求**用户单独回复「确认」；但**禁止完全不展示**拟提交首行就执行 commit（须在当条回复中可见首行后再执行）。
- 提交信息**首行**须符合步骤 3 的 **emoji + type** 格式（用户已合规给出时可保留）。
- 存在 merge conflict 标记时必须终止，不得继续。
- `.task/**` 是否进入提交由 `collaboration.syncActiveTasks` 决定；该开关为 `false` 时禁止提交 `.task/`。提交前必须完成敏感信息扫描。

## 完成后自检

1. 步骤 1 是否检查了 merge conflict（必须为是）。
2. 是否区分了 staged / unstaged / untracked 三类文件（必须为是）。
3. 是否用了 `git add -A` / `git add .`（必须为否）。
4. 是否按实际变更检查覆盖，或记录了跳过原因（快捷提交、未初始化、纯文档）？
5. 步骤 3 是否基于 `git diff` 实际内容生成提交信息（必须为是，而非仅 `--stat`）。
6. 执行 commit 前是否在当条回复中**展示了拟提交首行**（必须为是）；**不得**要求用户单独「确认 commit」才执行（与策略一致）。
7. 提交信息**首行**是否为 `<emoji> <type>[(scope)]: <简述>` 且 emoji 与 type 与上表一致（合并 revert 等例外须在展示中说明）。
8. 若 pre-commit 失败，是否跳过了 hook（必须为否）。
9. 若 pending 含 `.task/**`，是否检查了 `syncActiveTasks`、完成敏感信息扫描，并在收尾提示中说明同步的任务文件？
10. 补录后是否刷新了提交范围并包含相关知识变更？
11. 若本流程中曾需要 `git pull`：是否在执行前取得用户对 **pull** 的明确确认（必须为是）；未涉及 pull 则标 N/A。
