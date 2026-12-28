[中文](./Flow2Spec基础介绍.md) | [English](./en/Flow2Spec-Introduction.md) · [项目首页](../README.md) | [Project home](../README.en.md)

# Flow2Spec 基础介绍

Flow2Spec 为 AI 编程助手维护一份随代码提交的项目知识库。助手在开发前查阅相关规则，代码验证通过后更新主题摘要。换个会话，或由另一位开发者接手，助手都可以查阅当前分支的规则。

假设你负责一个订单系统。同事查日志时发现，同一笔订单导出任务执行了 4 次。他记得上周刚把上限改成了 3 次。**这是一次多余的执行吗？**

<p><img src="./images/flow2spec-intro-cover.jpg" width="1600" height="1200" loading="eager" alt="项目知识库按主题关联接口、业务规则和开发约定" style="width:100%;max-width:640px;height:auto;margin-inline:auto;" /></p>

## 项目规则放在哪里

聊天记录能解释当初为什么做一个决定，却很难告诉你这个决定后来有没有改过。比如，旧需求写着“所有失败都要重试”，但线上遇到过权限错误，团队后来把重试范围收窄到了网络超时。

<p><img src="./images/flow2spec-intro-01-preface.jpg" width="1600" height="1200" loading="lazy" alt="项目规则的来源与维护方式" style="width:100%;max-width:640px;height:auto;margin-inline:auto;" /></p>

在 Flow2Spec 中，团队把当前实现支持的行为写进 `.Knowledge/topics/` 下的 Markdown 文件。重试策略可以单独成为一个主题，记录适用的任务、触发条件、上限和对应的测试。设计阶段讨论过的备选方案留在需求文档里。

把主题和代码放在同一个 Git 仓库里，评审时就能对照两份变更。切到旧分支排查故障时，助手读到的也是那个分支的知识。线上究竟部署了哪个版本，仍需核对发布记录。

<p><img src="./images/flow2spec-intro-02-memory.jpg" width="1600" height="1200" loading="lazy" alt="无关规则占用上下文时容易遗漏关键约束" style="width:100%;max-width:640px;height:auto;margin-inline:auto;" /></p>

## 订单导出超时后重试几次

在这个订单系统里，导出任务第一次超时后，调度器原先最多会再试 5 次。上周的需求是这样写的。

> 订单导出超时后最多再试 3 次。权限不足时立即失败。其他后台任务保持原样。

如果前 3 次都超时，第 4 次执行符合预期。**首次执行 1 次，加上最多 3 次重试，合计最多执行 4 次。** 如果第 1 次就返回权限错误，第 2 次执行便是缺陷。

| 测试场景 | 预期行为 |
| --- | --- |
| 首次执行成功 | 只执行 1 次 |
| 前两次超时，第 3 次成功 | 返回结果，不再调度 |
| 每次都超时 | 第 4 次执行失败后结束 |
| 首次执行就返回权限错误 | 立即结束，不重试 |

假设导出和对账共用一个任务调度器。直接修改调度器的默认值，导出测试可能全部通过，对账任务的行为却也变了。助手需要先查清哪个调用方提供重试参数，再给未改动的对账任务补一条回归检查。

验证通过后，导出主题可以这样写。

```text
订单导出仅在网络超时时重试，最多重试 3 次。
首次执行不计入重试次数。权限错误立即返回。
此限制仅适用于订单导出，对账任务沿用原配置。
```

新会话里再问“导出最多重试几次”，助手能从主题中读到“3 次”。如果问的是对账任务，还需要查对账配置。

## 自动同步

在项目根目录运行 `flow2spec init` 会安装客户端规则和技能，并创建缺失的知识库文件。初始化不会扫描整个仓库并推断所有业务规则。已有模块可以按需导入，之后由助手在完成开发时维护。

<p><img src="./images/flow2spec-intro-03-knowledge-graph.jpg" width="1600" height="1200" loading="lazy" alt="初始化、导入已有知识、开发验证与主题更新" style="width:100%;max-width:640px;height:auto;margin-inline:auto;" /></p>

### 验证后更新什么

助手对照本次改动、测试结果和已有主题，提取能被实现证实的变化。上例需要更新重试上限和例外条件。若只是把常量移到另一个文件，业务行为没有变化，助手还需检查主题里引用的路径是否仍然有效。

有知识变更时，助手生成结构化增量 `kb-delta.json`，核对主题版本后写入，按需更新索引和匹配词，再校验知识库。已覆盖的事实无需重复写入。普通问答、仅做规划或文档、尚未完成验证的实现都不会触发这一步。

### 提交时还要检查什么

假设助手已经核对了导出实现和测试，随后你又改了一个测试文件。用 `/f2s-git-commit` 提交时，助手先比对本地文件指纹。可以用下面的命令查看同样的分类，路径取自示例项目。

```bash
flow2spec kb pending --json -- src/export.ts tests/export.test.ts
```

| 结果字段 | 示例路径 | 助手的处理 |
| --- | --- | --- |
| `covered` | `src/export.ts` | 沿用上次的核对结果 |
| `pending` | `tests/export.test.ts` | 检查新断言是否改变了规则的适用范围 |

如果测试只是换了变量名，核实后记录新指纹即可。如果新增断言允许权限错误重试，助手需要查清测试与现有规则为何冲突。

指纹保存在当前工作树的 Git 元数据目录。切换或还原知识库、缓存缺失、检查期间文件再次变化，都可能需要重新比对。只提交暂存区内容时，检查和记录都使用 `--staged`。指纹全部匹配且没有当前开发者的待处理增量时，提交步骤跳过知识库全文分析。直接运行原生 `git commit` 不会调用这项技能。

## 知识路由

新会话里输入“订单导出超时后还会再试吗”，助手首先需要找到导出规则。仓库中可能还有支付回调重试、报表导出和连接池超时等相似主题。

<p><img src="./images/flow2spec-intro-04-routing-protocol.jpg" width="1600" height="1200" loading="lazy" alt="路由清单、匹配条件、主题和原始文档的关系" style="width:100%;max-width:640px;height:auto;margin-inline:auto;" /></p>

```text
.Knowledge/
  manifest-routing.json   任务、主题路径和依赖关系
  matchers/               各条路由的匹配条件
  topics/                 当前实现的规则摘要
  index.md                供人查阅的主题索引
  stock-docs/             现有系统的架构和参考资料
  req-docs/               需求与技术方案
```

助手先读 `manifest-routing.json`，再按 `matcherPath` 打开相关的匹配文件。比如，路由可以要求“订单”和“导出”同时出现，避免单凭“超时”就选中支付回调。

`includeAny` 要求至少命中一项，`includeAll` 要求全部命中。精确命中任务名可以免去包含词要求。`excludeAny` 命中任一项或 `excludeAll` 全部命中时，该候选仍会被排除。

### 什么时候需要读源码

<p><img src="./images/flow2spec-intro-05-progressive-reading.jpg" width="1600" height="1200" loading="lazy" alt="匹配任务、展开依赖、检查缺口，最后执行或澄清" style="width:100%;max-width:640px;height:auto;margin-inline:auto;" /></p>

如果问题是“第 3 次重试前要等多久”，次数上限并不能说明间隔。助手会展开相关依赖，按需查阅索引和长文档，仍有缺口再检查调度器实现和测试。

这套读取顺序称为 `match → expand → verify → act`。没有命中、候选难以区分或信息不足时，助手才扩大检索范围。若仍无法判断用户说的是订单导出还是报表导出，先确认业务范围。

## 主题依赖与校验

订单导出模块决定哪些错误能重试，调度器决定执行次数怎么计算，权限模块定义哪些错误代表拒绝访问。把它们都复制进导出文档，每次调度器改动都要查找多份副本。

<p><img src="./images/flow2spec-intro-06-dependencies.jpg" width="1600" height="1200" loading="lazy" alt="同一任务涉及多个主题时的前置依赖" style="width:100%;max-width:640px;height:auto;margin-inline:auto;" /></p>

用 `topicDependencies` 声明依赖后，命中导出主题的任务会一起读取前置规则。下面是这个示例项目的路由片段。

```json
{
  "topicDependencies": {
    "order-export": ["job-scheduler", "access-control"]
  }
}
```

假设调度器的 `maxAttempts` 包含首次执行，业务侧要求“最多重试 3 次”，调用时就应传入 `4`。如果接口参数叫 `maxRetries` 且只统计重试，则应传入 `3`。具体取值要看该项目的接口约定。

<p><img src="./images/flow2spec-intro-07-knowledge-validation.jpg" width="1600" height="1200" loading="lazy" alt="主题摘要与代码不一致时的核实路径" style="width:100%;max-width:640px;height:auto;margin-inline:auto;" /></p>

`flow2spec kb check` 可以检查路由、主题元数据和版本号。即使结构检查通过，仍可能有人把“执行 4 次”误写成“重试 4 次”。这种错误要对照实现和边界测试才能发现。

普通问答中查到摘要遗漏时，助手可以指出依据和缺口，知识库保持只读。需要保存这次查证的结论时，显式调用 `/f2s-kb-distill`。

## 工作流

开启 `intentRecognition` 后，助手根据请求选择技能。同一个业务问题，措辞不同，允许执行的操作也不同。

| 请求 | 处理方式 |
| --- | --- |
| “超时后为什么执行了 4 次？” | 查阅规则，必要时查源码，只回答问题 |
| “重试 3 次合适吗？” | 讨论等待时间、失败成本和约束 |
| “先确认哪些错误允许重试。” | 用 `/f2s-req-clarify` 澄清范围 |
| “给订单导出增加超时重试。” | 用 `/f2s-kb-feat` 新增功能 |
| “权限错误也重试了，修一下。” | 用 `/f2s-kb-fix` 修复并验证 |

<p><img src="./images/flow2spec-intro-08-intent-recognition.jpg" width="1600" height="1200" loading="lazy" alt="问题、讨论、需求澄清与实现请求的分流" style="width:100%;max-width:640px;height:auto;margin-inline:auto;" /></p>

关闭意图识别后，可以直接指定技能。该开关控制如何选择流程，代码验证后的自动同步独立执行。

### 需要技术方案的改动

如果要给所有后台任务增加重试策略，需要先确定哪些任务能安全重复执行、哪些需要防止重复写入。用 `/f2s-req-tech` 把这些决定写进 `req-docs/`，再按方案实现。`stock-docs/` 中的现状说明可用于核对背景，不能直接作为实施要求。

<p><img src="./images/flow2spec-intro-09-dev-loop.jpg" width="1600" height="1200" loading="lazy" alt="需求澄清、技术方案、实现验证、知识同步与提交" style="width:100%;max-width:640px;height:auto;margin-inline:auto;" /></p>

图中的 `f2s-kb-sync` 表示知识同步环节。日常开发验证通过后由助手自动完成。批量补录已实现的功能时，仍可单独调用 `/f2s-kb-sync`。

## 跨会话续作

假设你已经改好导出参数，但还没测权限错误。下次打开项目时，助手需要知道剩下哪条测试，也需要知道哪些规则已经验证过。两类信息分别保存在 `.task/` 和 `.Knowledge/`。

<p><img src="./images/flow2spec-intro-10-dev-closure.jpg" width="1600" height="1200" loading="lazy" alt="开发任务的记录、验证、提交和模板维护" style="width:100%;max-width:640px;height:auto;margin-inline:auto;" /></p>

`changeTracking` 按流程控制任务追踪。新项目默认开启 `feat` 和 `implement`，关闭 `fix`。开启时，助手在当前任务目录创建或续接清单，完成后归档。`/f2s-req-plan` 始终创建清单。

换台电脑继续开发时，两端要解析出相同的 `developerId`。`collaboration.syncActiveTasks` 默认开启，需提交并在另一端获取进行中的任务文件。`completed/` 归档留在本地。找不到任务时，运行 `flow2spec doctor` 查看身份来源和 `TASK_ROOT`。

## 协作与维护

Alice 修改订单导出的重试上限，Bob 补充权限错误的处理规则。两人的任务目录各自独立，但修改的是同一份导出主题。

<p><img src="./images/flow2spec-intro-11-team-collaboration.jpg" width="1600" height="1200" loading="lazy" alt="Alice 和 Bob 各自维护任务，在提交前检查共享主题版本" style="width:100%;max-width:640px;height:auto;margin-inline:auto;" /></p>

1. 两人开始时都读到 `revision: 7`。各自生成的增量在 `baseRevisions` 中记录版本 7。
2. Alice 先应用增量，主题版本变为 8。Bob 获取这份更新后，再对本地增量运行 `flow2spec kb plan <delta.json>`。
3. 版本不一致，预演返回 `mergeable: false`。Bob 重读版本 8，保留新的重试上限，只补入权限规则，重新生成增量并预演。
4. 预演通过后再执行 `flow2spec kb apply <delta.json>`，检查最终差异和知识库校验结果。

版本检查以本地磁盘上的主题为准。两人若一直在独立分支上工作，都可能在本地通过检查，合并分支时仍需处理 Git 冲突。详见[团队协作](./团队协作.md)。

## 与文档检索的区别

<p><img src="./images/flow2spec-intro-11-vs-ordinary-kb.jpg" width="1600" height="1200" loading="lazy" alt="文档检索与按任务读取、更新知识主题的流程对比" style="width:100%;max-width:640px;height:auto;margin-inline:auto;" /></p>

| 方式 | 面对“失败后重试几次”时如何找答案 | 规则变化后要维护什么 |
| --- | --- | --- |
| 项目说明或规则文件 | 查阅约定的文档 | 修改对应段落，检查是否有重复说明 |
| 检索增强生成（RAG） | 检索相关片段，交给模型回答 | 更新源文档和检索索引，具体取决于实现 |
| Flow2Spec | 按任务匹配主题，展开依赖，核对缺口 | 开发验证后更新主题，提交时检查遗漏 |

几种方式可以一起使用。例如，团队用全文或向量检索查历史方案，再用当前分支的主题和测试核对哪些决定已经生效。Flow2Spec 的主题路由只需要仓库内的 JSON 和 Markdown，无需部署向量数据库。

## 常见问题

<p><img src="./images/flow2spec-intro-12-faq.jpg" width="1600" height="1200" loading="lazy" alt="主题覆盖范围、知识缺口和主题拆分" style="width:100%;max-width:640px;height:auto;margin-inline:auto;" /></p>

### 已有项目要先整理全部文档吗？

可以先选一个经常改动的模块，用 `/f2s-kb-add <路径>` 导入已有实现。若已有架构资料，可以先用 `/f2s-doc-arch` 生成初稿，再用 `/f2s-doc-final` 整理并通过 `/f2s-kb-build` 构建主题。

### 一个主题越来越长怎么办？

按独立变化的规则拆分。比如让调度器主题负责次数和间隔的计算，导出主题只记录调用方的业务限制。用 `topicDependencies` 关联两者，长篇设计取舍放回原始文档。

### 更新模板会改掉业务规则吗？

常规 `flow2spec init` 会补齐模板和目录。若 `projectRev` 与 `pkgRev` 不同，按[升级指南](./升级指南.md)执行 `f2s-kb-upgrade`。`--reset-knowledge` 会覆盖模板管理的知识库文件，保留现有内容时请省略该参数。

## 快速开始

如果团队反复解释相同的业务约束，或经常在不同会话间交接需求，可以先在一个模块试用。一次性脚本若只需几行说明，直接写进 README 即可。

<p><img src="./images/flow2spec-intro-13-quick-start.jpg" width="1600" height="1200" loading="lazy" alt="适用项目与首次初始化步骤" style="width:100%;max-width:640px;height:auto;margin-inline:auto;" /></p>

在项目根目录运行以下命令。

```bash
npm install -g @double-coding/flow2spec
flow2spec init
```

在编程助手里选一个已有模块，先问它当前的规则，再提出一项可以测试的小改动。验证通过后，查看 `.Knowledge/` 的 Git 差异。新开一个会话，重复最初的问题，核对回答引用的规则和测试。

[使用说明](./使用说明.md) · [命令说明](./命令说明.md) · [体系与原理](./体系与原理.md)

[产品演示 PPT (中文)](https://double-coding-lab.github.io/Flow2Spec/presentations/flow2spec-intro-public/) · [Product deck (EN)](https://double-coding-lab.github.io/Flow2Spec/presentations/flow2spec-intro-public-en/) · [GitHub](https://github.com/double-coding-lab/Flow2Spec) · [官网](https://double-coding-lab.github.io/Flow2Spec)
