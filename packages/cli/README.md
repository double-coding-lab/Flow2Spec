# Flow2Spec

<p align="center">
  <strong>代码改完，知识库自动同步。</strong>
</p>

Flow2Spec 为 AI 编程助手维护项目知识库 `.Knowledge/`。代码验证通过后，助手自动更新相关主题和索引。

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

## 快速开始

在项目根目录执行。

```bash
npm install -g @double-coding/flow2spec
flow2spec init
```

免安装可用 `npx @double-coding/flow2spec@latest init`。

DeepSeek Harness 可使用[原生插件](https://github.com/double-coding-lab/Flow2Spec-DeepSeek-Harness)。未安装插件时执行 `flow2spec init dsh`。

初始化时选择正在使用的编程助手。完成后，在项目根目录可以看到 `flow2spec.config.json` 和 `.Knowledge/manifest-routing.json`。运行 `flow2spec doctor` 检查当前项目的配置和知识库状态。

在已有订单导出功能的项目中，可以把下面这句话发给编程助手。

> 把订单导出超时后的重试上限从 5 次改为 3 次，权限错误立即失败。补上边界测试。

验证通过后，查看 `git diff -- .Knowledge/` 和 `git status --short`，核对更新的主题和新增文件。新开会话问「订单导出连续超时，最多执行几次？」预期回答是 **4 次**，包括首次执行和最多 3 次重试。再问「权限错误呢？」预期只执行 1 次。

## 核心能力

| 场景 | 行为 |
| --- | --- |
| 开发 | 按需求加载相关主题及其依赖。 |
| 问答 | 读取最新摘要，不写入仓库。 |
| 提交 | `/f2s-git-commit` 按文件指纹检查未同步的变更。 |
| 协作 | `collaboration.syncActiveTasks` 默认开启，可跨设备继续已提交的任务。 |

## 常用技能

| 命令 | 用途 |
| --- | --- |
| `/f2s-req-clarify` | 补齐缺失信息，直到变更目标没有明显歧义。 |
| `/f2s-req-tech` | 把已确认的需求整理成可实现的技术方案。 |
| `/f2s-kb-feat` | 新增能力，并同步项目知识。 |
| `/f2s-kb-fix` | 修复行为，并更正对应知识。 |
| `/f2s-kb-sync` | 手动补录已有能力到 `.Knowledge/`。 |
| `/f2s-kb-add <path>` | 导入已有模块或文档集。 |

项目结构可用 `/f2s-doc-arch` 扫描。已有模块可指定路径导入。

```text
/f2s-kb-add src/services/product-review src/functions/batch-rescore
```

## 知识路由

助手先按需求匹配主题，再展开前置规则。比如订单导出主题决定哪些错误允许重试，调度器主题解释次数是否包含首次执行。摘要缺少关键信息时，助手会继续核对原始文档或源码。

<p align="center">
  <img src="./assets/readme/hero-zh.svg" width="100%" alt="Flow2Spec 将自然语言编码需求路由到紧凑项目事实后再修改代码">
</p>

## 文档

[升级指南](./docs/升级指南.md) · [使用案例](./docs/使用案例-模拟对话.md) · [目录与路径约定](./docs/目录与路径约定.md) · [体系与原理](./docs/体系与原理.md) · [团队协作](./docs/团队协作.md) · [设计说明](./docs/设计说明.md) · [项目里程碑](./docs/项目里程碑.md) · [Flow2Spec Introduction](./docs/en/Flow2Spec-Introduction.md)

## 协议

[MIT](./LICENSE)
