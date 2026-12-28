# Flow2Spec

<p align="center">
  <strong>代码改完，知识库自动同步。</strong>
</p>

Flow2Spec 在仓库的 `.Knowledge/` 里维护项目规则。Agent 验证代码变更后，自动生成摘要并更新索引。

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

```bash
npm install -g @double-coding/flow2spec
flow2spec init

# 免安装
# npx @double-coding/flow2spec@latest init

# DeepSeek Harness · https://github.com/double-coding-lab/Flow2Spec-DeepSeek-Harness
# 未装插件时的项目级适配：
flow2spec init dsh
```

> 把订单导出的重试上限改为 3 次，补上边界测试。

## 核心能力

| 场景 | 行为 |
| --- | --- |
| 开发 | 按需求加载主题和依赖。验证通过后，只更新受影响的知识。 |
| 问答 | 读取最新摘要，普通问答不写入仓库。 |
| 提交 | `/f2s-git-commit` 按文件指纹检查未同步的变更。 |
| 协作 | 主题共享。开启 `collaboration.syncActiveTasks` 后，进行中的任务可跨设备续作。 |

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

<p align="center">
  <img src="./assets/readme/hero-zh.svg" width="100%" alt="Flow2Spec 将自然语言编码需求路由到紧凑项目事实后再修改代码">
</p>

## 文档

[目录与路径约定](./docs/目录与路径约定.md) · [体系与原理](./docs/体系与原理.md) · [团队协作](./docs/团队协作.md) · [设计说明](./docs/设计说明.md) · [项目里程碑](./docs/项目里程碑.md) · [Flow2Spec Introduction](./docs/en/Flow2Spec-Introduction.md)

## 协议

[MIT](./LICENSE)
