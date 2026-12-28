[中文](./Flow2Spec基础介绍.md) | [English](./en/Flow2Spec-Introduction.md) · [项目首页](../README.md) | [Project home](../README.en.md)

# Flow2Spec 基础介绍

代码改了，旧会话里的规则就可能过期。Flow2Spec 将接口约定和业务限制写入 `.Knowledge/`，随代码提交到 Git。新会话按任务读取仓库里的最新规则。

## 自动同步

| 操作 | 结果 |
| --- | --- |
| 将失败重试上限由 5 次改为 3 次 | 验证通过后，Agent 自动更新主题摘要和索引。 |
| 新会话问“最多重试几次？” | 读取最新规则，回答“3 次”。普通问答只读。 |
| 用 Flow2Spec 提交 | 按文件指纹补查未同步的变更。知识库快照失效时重新核对。 |

## 知识路由

`topicDependencies` 指定前置规则。只有摘要信息不足时才查阅原文或源码。

```mermaid
flowchart LR
  subgraph entry["路由入口"]
    direction LR
    A["manifest-routing.json<br/>机读路由清单"] --> B["matchers<br/>关键词分片"]
  end

  B --> M["match<br/>主候选"]
  M --> E["expand<br/>先依赖 topic，再主 topic<br/>+ 次高候选"]
  E --> V{"verify<br/>缺口检查"}

  V -->|足够| H["act<br/>执行 / 澄清 / 补知识提示"]
  V -->|不足| F["stock-docs / req-docs<br/>长文档（按需）"]
  F --> V2{"仍不足?"}
  V2 -->|是| G["源码兜底"]
  V2 -->|足够| H
  G --> H

  entry ~~~ M
```

## 工作流

开启 `intentRecognition` 后，明确的操作请求会匹配技能。也可以直接指定技能。

```mermaid
flowchart TD
  A[用户提出需求] --> B{显式 f2s-* skill<br/>或 intentRecognition 辅助判断}
  B -->|需求不清| C[f2s-req-clarify<br/>需求澄清]
  B -->|新增能力| D[f2s-kb-feat<br/>新增能力]
  B -->|修复问题| E[f2s-kb-fix<br/>修复问题]
  B -->|大需求 / 需方案| F[f2s-req-tech<br/>技术方案]
  C --> F
  D --> G[渐进式读取<br/>match -> expand -> verify -> act]
  E --> G
  F --> G
  G --> H[代码实现 / 修复]
  H --> I[changeTracking<br/>任务进度落盘]
  H --> J[自动同步已验证事实]
  J --> K[.Knowledge<br/>知识图谱增量更新]
  I --> L[f2s-git-commit<br/>提交前检查]
  K --> L
  L --> M[下一次类似需求<br/>复用知识]
  M --> G
```

## 协作与维护

- **跨设备续作** 两端须解析到相同的 `developerId`。开启 `collaboration.syncActiveTasks` 后可提交进行中的任务，归档留在本地。
- **同一主题有并发修改** `flow2spec kb plan` 比较 `baseRevisions` 与磁盘版本。版本不一致时重读主题、合并差异，再生成增量。见[团队协作](./团队协作.md)。
- **主题过大** 按功能拆分，用 `topicDependencies` 关联。长文放在 `stock-docs/`，技术方案放在 `req-docs/`。
- **模块未收录** 用 `/f2s-kb-add <路径>` 导入已有代码。要保存问答中的事实，显式调用 `/f2s-kb-distill`。
- **存量项目** 用 `/f2s-doc-arch` 扫描架构。更新模板后，若 `projectRev` 与 `pkgRev` 不同，执行 `f2s-kb-upgrade`。

## 快速开始

```bash
npm install -g @double-coding/flow2spec
flow2spec init
```

```text
/f2s-req-clarify   需求澄清
/f2s-req-tech      生成技术方案
/f2s-kb-feat       新增能力并同步知识
/f2s-kb-fix        修复问题并修正知识
/f2s-kb-add <路径>  解析已有模块入库
/f2s-kb-sync       全局/批量同步已落地能力到知识库
/f2s-kb-distill    把本轮问答提取入库（自动判新主题或补充既有主题）
/f2s-git-commit    提交前检查并生成提交信息
```

[产品演示 PPT (中文)](https://double-coding-lab.github.io/Flow2Spec/presentations/flow2spec-intro-public/) · [Product deck (EN)](https://double-coding-lab.github.io/Flow2Spec/presentations/flow2spec-intro-public-en/)

https://github.com/double-coding-lab/Flow2Spec · https://double-coding-lab.github.io/Flow2Spec

<details>
<summary>项目配图</summary>

<p><img src="./images/flow2spec-intro-cover.jpg" alt="Flow2Spec 封面" style="max-width:720px;width:100%;" /></p>

<p><img src="./images/flow2spec-intro-01-preface.jpg" alt="前言" style="max-width:720px;width:100%;" /></p>

<p><img src="./images/flow2spec-intro-02-memory.jpg" alt="只做记忆为什么不够" style="max-width:720px;width:100%;" /></p>

<p><img src="./images/flow2spec-intro-03-knowledge-graph.jpg" alt="开发过程生成知识图谱" style="max-width:720px;width:100%;" /></p>

<p><img src="./images/flow2spec-intro-04-routing-protocol.jpg" alt="知识库路由协议" style="max-width:720px;width:100%;" /></p>

<p><img src="./images/flow2spec-intro-05-progressive-reading.jpg" alt="渐进式读取" style="max-width:720px;width:100%;" /></p>

<p><img src="./images/flow2spec-intro-06-dependencies.jpg" alt="多依赖能力" style="max-width:720px;width:100%;" /></p>

<p><img src="./images/flow2spec-intro-07-knowledge-validation.jpg" alt="知识库正确性" style="max-width:720px;width:100%;" /></p>

<p><img src="./images/flow2spec-intro-08-intent-recognition.jpg" alt="用户意图识别" style="max-width:720px;width:100%;" /></p>

<p><img src="./images/flow2spec-intro-09-dev-loop.jpg" alt="开发流程" style="max-width:720px;width:100%;" /></p>

<p><img src="./images/flow2spec-intro-10-dev-closure.jpg" alt="开发过程管理" style="max-width:720px;width:100%;" /></p>

<p><img src="./images/flow2spec-intro-11-team-collaboration.jpg" alt="两个人用同一份知识库：任务分开，知识合流" style="max-width:720px;width:100%;" /></p>

<p><img src="./images/flow2spec-intro-11-vs-ordinary-kb.jpg" alt="与普通知识库的区别" style="max-width:720px;width:100%;" /></p>

<p><img src="./images/flow2spec-intro-12-faq.jpg" alt="常见问题" style="max-width:720px;width:100%;" /></p>

<p><img src="./images/flow2spec-intro-13-quick-start.jpg" alt="适合什么项目与快速体验" style="max-width:720px;width:100%;" /></p>

</details>
