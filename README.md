# Flow2Spec

<p align="center">
  <strong>代码改完，知识库自动跟上。</strong>
</p>

<p align="center">
  <a href="./README.en.md">English</a> ·
  <a href="https://double-coding-lab.github.io/Flow2Spec">在线演示</a> ·
  <a href="https://double-coding-lab.github.io/Flow2Spec/presentations/flow2spec-intro-public/">产品演示 PPT</a> ·
  <a href="./docs/Flow2Spec基础介绍.md">基础介绍</a> ·
  <a href="./docs/使用说明.md">使用说明</a> ·
  <a href="./docs/命令说明.md">命令说明</a> ·
  <a href="https://github.com/orgs/double-coding-lab/projects/2/views/1">路线图</a>
</p>

<p align="center">
  <img alt="npm latest" src="https://img.shields.io/npm/v/@double-coding/flow2spec?label=latest">
  <img alt="node version" src="https://img.shields.io/node/v/@double-coding/flow2spec">
  <img alt="license" src="https://img.shields.io/npm/l/@double-coding/flow2spec">
</p>

用 Flow2Spec 开发时，Agent 完成代码变更并验证通过后，会在同一轮**自动提炼变更摘要、同步项目知识库**。下次会话就能读到新规则，无需再喊一次“同步”，也不用逐条复核文案。

### 把失败重试上限从 5 次改到 3 次，会发生什么？

| 时机 | Agent 自动完成的工作 |
| --- | --- |
| 开发验证通过 | 将“任务失败后最多重试 3 次”写入 `.Knowledge/` 的相关主题，并更新索引。 |
| 新会话问“最多重试几次？” | 直接读取最新摘要，回答“3 次”。普通问答保持只读。 |
| 用 Flow2Spec 提交 | 按文件指纹找出尚未同步的变更。如果同步后只改了一个文件，就只核对这个文件的知识缺口。 |

```bash
# 推荐：全局安装后初始化（保留 flow2spec 命令，便于后续知识库维护与升级）
npm install -g @double-coding/flow2spec
flow2spec init

# 免安装一次性体验（始终解析最新版）：
# npx @double-coding/flow2spec@latest init

# DeepSeek Harness 原生插件：
# https://github.com/double-coding-lab/Flow2Spec-DeepSeek-Harness
# 未装插件时的项目级适配：
flow2spec init dsh
```

## 新会话怎样找到更新后的规则

Flow2Spec 先把需求匹配到相关主题，再读取摘要和依赖的规则。需要更多细节时，Agent 可以沿着主题里的来源找到具体实现。

<p align="center">
  <img src="./assets/readme/hero-zh.svg" width="100%" alt="Flow2Spec 将自然语言编码需求路由到紧凑项目事实后再修改代码">
</p>

## 它提供什么

| 层 | 作用 | 文件 |
| --- | --- | --- |
| 知识路由 | 把一次需求映射到 agent 需要读取的少量 topics。 | `.Knowledge/manifest-routing.json`, `.Knowledge/matchers/*.json` |
| 主题分片 | 保存 API、上限、锁、数据规则、业务流程等项目事实。 | `.Knowledge/topics/*.md` |
| Agent 入口 | 为选中的 AI 编程客户端安装规则和技能。 | 客户端配置根、`.dsh/`、`AGENTS.md` |
| 技能工作流 | 澄清需求、编写方案、实现、修复、同步知识、提交。 | `f2s-*` skills |
| 团队协作 | 进行中任务可随代码同步以跨电脑续作，completed 归档留在本地；确认后的知识通过结构化 delta 与 topic revision 合入共享仓库。 | `.task/<developerId>/`, `.Knowledge/` |

## 多人共用一份知识库

Flow2Spec 按所有权拆分协作状态。checklist、会话上下文和用户代办保存在每名开发者自己的 `TASK_ROOT`；`collaboration.syncActiveTasks=true`（默认）时进行中任务可随代码提交，`completed/` 归档留在本地；已经确认的项目知识统一进入 `.Knowledge/`。

知识类技能先生成结构化 `kb-delta.json`，不直接改 topic。真正 apply 前，CLI 会比较 delta 的 `baseRevisions` 与磁盘上的 topic revision。修改不同 topic 可以分别合入；两个人同时修改同一 topic 时，后合入的一方需要先拉取最新版本、重读语义，再改写 delta。

完整流程见 [团队协作](./docs/团队协作.md)。

## 第一次怎么用

初始化以后，不需要先把整个项目文档补齐。更推荐的方式是从当前要处理的需求开始，让 Agent 在开发过程中读取真实代码和已有文档，再把确认过的项目事实沉淀下来。

如果这是一个已有项目，可以先让 Agent 整理一次项目结构：

```text
/f2s-doc-arch
```

这一步会帮助 Agent 理解主要目录、模块边界和已有约定。它不是必选步骤；如果只是处理一个很小的修改，也可以直接从需求开始。

跑完 `/f2s-doc-arch` 之后，如果你已经知道**当前需求会动到哪些模块**，可以顺手让 Agent 把这几个模块的存量说明也提前入库，例如：

```text
/f2s-kb-add src/services/product-review src/functions/batch-rescore
```

这样第一次真正开发前，`.Knowledge` 里就已经有：项目全景（`f2s-doc-arch` 出的架构文档）+ 命中模块的内部约束（`f2s-kb-add` 生成的 topic + matcher）。Agent 在后续对话里读到的是聚焦的项目事实，而不是零散的源码。

## 日常开发怎么用

大多数时候，直接用自然语言说明要处理的事情即可：

```text
帮我新增一个批量重算功能，需要支持失败重试，并且不要重复执行同一批任务。
```

Agent 会先根据规则查找相关项目知识。如果信息不够，它应该先说明缺口，再读取必要代码或反问你。实现过程中确认下来的接口、限制、锁、数据规则等事实，会在变更验证通过后自动同步到 `.Knowledge`。

较大的需求通常按这个顺序推进：

```text
说明需求
  → Agent 补齐缺失信息
  → 生成或复核技术方案
  → 实现 / 修复
  → 同步已验证的项目事实
  → 提交前只补录未同步的变更
```

如果你已经知道要走哪个流程，可以直接输入下面的显式入口。

## 知识库会怎么增长

Flow2Spec 的知识库不是一次性整理完的。它会随着开发逐步变完整：

1. `init` 先生成基础骨架。
2. 第一次处理某个模块时，Agent 读取相关代码和文档。
3. 开发过程中确认下来的事实，会被整理成可路由的主题。
4. 后续再处理相似需求时，Agent 可以直接命中这些主题，不需要重新翻完整个仓库。

目录可以简单理解为：

- `req-docs/`：某次具体变更的技术方案和实现计划。
- `stock-docs/`：稳定的项目背景、架构说明和导入材料。
- `topics/`：Agent 实际会读取的精简事实。
- `matchers/`：把用户需求路由到对应 topics 的匹配规则。

## 显式技能入口

开启意图识别后，自然语言需求可以自动选择这些工作流。下面这些入口适合在你想明确指定流程时使用。

| 命令 | 用途 |
| --- | --- |
| `/f2s-req-clarify` | 补齐缺失信息，直到变更目标没有明显歧义。 |
| `/f2s-req-tech` | 把已确认的需求整理成可实现的技术方案。 |
| `/f2s-kb-feat` | 新增能力，并同步项目知识。 |
| `/f2s-kb-fix` | 修复行为，并更正对应知识。 |
| `/f2s-kb-sync` | 手动补录已有能力到 `.Knowledge/`。 |
| `/f2s-kb-add <path>` | 导入已有模块或文档集。 |
| `/f2s-git-commit` | 提交前检查变更文件和知识覆盖情况。 |

完整参考：

- [使用说明](./docs/使用说明.md)
- [命令说明](./docs/命令说明.md)
- [目录与路径约定](./docs/目录与路径约定.md)
- [体系与原理](./docs/体系与原理.md)
- [团队协作](./docs/团队协作.md)
- [设计说明](./docs/设计说明.md)
- [项目里程碑](./docs/项目里程碑.md)

## 什么时候不适合

Flow2Spec 适合上下文漂移成本较高的项目。下面这些场景可能不需要它：

- 写完就删的一次性脚本；
- 很小的个人项目，一份 `CLAUDE.md` 已经够用；
- 团队不愿意让 `.Knowledge/` 和代码保持同步。

## 继续了解

- [Flow2Spec 基础介绍](./docs/Flow2Spec基础介绍.md) — 产品叙事、配图、与普通项目记忆的区别。
- [Flow2Spec Introduction](./docs/en/Flow2Spec-Introduction.md) — 英文长文介绍。
- [在线产品介绍](https://double-coding-lab.github.io/Flow2Spec) — 网站式产品导览，快速了解核心能力与使用路径。

## 协议

[MIT](./LICENSE)
