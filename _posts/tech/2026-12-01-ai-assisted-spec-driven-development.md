---
layout: post
title: "AI 辅助的规格驱动开发：从一个业务例子到可验收的代码"
description: "AI 能把代码写完，但测试全绿不一定说明业务做对了。以多租户导出为例，区分 SBE、BDD、ATDD 和 TDD，把需求、实施计划与验收证据连起来，并说明如何把同一份规格交给 Codex、Claude Code 或 Antigravity。"
date: 2026-12-01 09:00:00 +0800
modified_date: 2026-12-01 13:08:18 +0800
update_note: "补充可复测的多租户导出验收用例和 Claude Code 的项目指令加载方式，统一图文的计时口径。"
categories: [tech]
tags: [AI, 软件工程, Codex, 需求工程, 测试]
article_type: guide
difficulty: intermediate
content_score: 8.0
score_basis: "用一个贯穿始终的例子给出可复用的开工和验收做法，并对照官方工具文档；示例未用生产环境实测，不用于判断性能或工具优劣。"
permalink: /tech/ai-assisted-spec-driven-development/
---

AI 把两个租户的导出任务分开存了，调度测试也通过了。可租户 A 一积压，租户 B 的任务还是迟迟不开始。这算完成了「导出任务隔离」吗？

**先把业务上的通过条件定下来，再让同一份规格指导实现和验收。** 复杂改动先确认技术方案有没有覆盖关键场景；交付时，看对应版本实际跑出了什么结果，而不是只看「测试通过」。这就是本文所说的 AI 辅助规格驱动开发（Spec-Driven Development，SDD）。AI 可以帮忙整理、设计和写代码；规格仍由团队确认。

[打开关系图原图]({{ '/assets/images/ai-assisted-spec-driven-development.svg' | relative_url }})

<img
  src="{{ '/assets/images/ai-assisted-spec-driven-development.svg' | relative_url }}"
  alt="AI 辅助规格驱动开发关系图：用业务例子澄清规则，开工前定验收用例；需求和用例交给任一编程助手实现，再按原用例验收。29148 是质量参考，项目管理平台、代码仓库和规格工作流可以独立选择。"
  width="1760"
  height="1801"
  loading="lazy">

## 同一个例子，为什么会用到三种实践？

拿一个示意场景来说：租户 A 有导出积压，租户 B 提交新任务。有人认为“能提交”就算隔离，有人认为“必须及时开始处理”才算。两个解释都能写出全绿的测试，却对应不同的系统行为。

1. **实例化规格（Specification by Example，SBE）**用例子来发现并解决这个分歧。拿“B 已成功入队，但一直没开始处理”来问：算通过吗？如果答案是不算，这个例子就改变了规格，需求必须写清 B 最晚什么时候开始，而不只是“提交成功”。
2. **行为驱动开发（Behavior-Driven Development，BDD）**让产品、研发、测试一起把行为谈清楚，记成可观察的场景，合适时自动化并用于回归。[Cucumber 的说明](https://cucumber.io/docs/bdd/)把这些活动称为发现、表达和自动化。
3. **验收测试驱动开发（Acceptance Test-Driven Development，ATDD）**把商定的场景在开工前定成验收测试，用它约束实现，再用同一个用例验证交付。只入队不算开始，方案就不能只拆队列而不考虑处理资源受谁占用。[Agile Alliance](https://agilealliance.org/glossary/atdd/)也把这些做法视为有重叠、侧重点不同的实践。

同一个场景就能服务这三种实践，不用分别写三份文档。项目管理平台记录需求与验收标准，用例可以直接关联。**规则写“应该怎样”，用例写“怎么观察它是否真的做到”。**

例如，用 Given / When / Then 写一个场景：

- **假如** A 有约定规模的导出积压；
- **当**系统受理 B 的一笔导出请求；
- **那么** B 的任务应在约定上限内开始业务处理，成功入队本身不算开始。

这是用于讨论的例子，积压量、上限和计时事件要由团队确认。对规则，可用 [EARS（Easy Approach to Requirements Syntax）](https://alistairmavin.com/ears/)区分已有条件、触发事件和系统响应。对需求工程整体，可参考 [ISO/IEC/IEEE 29148:2018](https://www.iso.org/standard/72089.html) 来审需求过程与产物的质量。两者的作用不同：前者帮助组织句子，后者是需求工程标准，都不能替团队决定阈值。

## 开工时给 AI 哪些材料？

项目管理平台（如 Jira、Azure Boards）保留需求编号、规则和验收用例链接。代码管理平台（如 GitHub、GitLab）保留仓库、目标分支和变更记录。开工时，把以下内容交给一个编程助手即可：

- **要做什么**：需求编号、助手可读的需求正文或链接，以及关联的验收用例。
- **去哪里做**：仓库、分支基线和仓库通用约定。单次需求不要重复写进项目规则文件。
- **哪些决定已确认**：复杂改动附实施计划，注明改动范围、不改什么、怎么验证。缺少业务约定时，先指出缺项，不让助手替业务方填阈值。

Codex 和 Google Antigravity 可从仓库读取 `AGENTS.md`。 [Codex 项目指令](https://learn.chatgpt.com/docs/agent-configuration/agents-md) · [Antigravity 项目规则](https://antigravity.google/docs/rules/)

Claude Code 从 v2.1.277 起支持直接读取 `AGENTS.md`。工作目录及上级目录都没有 `CLAUDE.md`、`.claude/CLAUDE.md` 或 `CLAUDE.local.md` 时，默认直接加载 `AGENTS.md`。已有这些文件时，可在 `CLAUDE.md` 中按相对路径导入（同目录单独写一行 `@AGENTS.md`），也可在 `/config` 的 `Project instructions` 中选择 `claude-md-and-agents-md`，同时加载两类文件。 [Claude Code 项目指令](https://code.claude.com/docs/en/memory#agentsmd)

助手仍需具备项目管理平台的读取权限。链接无法打开时，提供获准分享的正文或摘要。

实现中，可以用[测试驱动开发（Test-Driven Development，TDD）](https://agilealliance.org/glossary/tdd/)推进小步代码设计：先写一个会因缺少预期行为而失败的调度测试，通过后再重构。契约式设计（Design by Contract，DbC）则明确组件的前置条件、后置条件和不变量。例如，更新任务时不得改动其他租户的任务状态。**这些检查有价值，但调度选中了 B，不代表 B 在实际负载下已按时开始处理。**

## 什么时候才需要规格工具？

先把需求、方案和验收串起来即可。只有在同一个问题反复出现时，才值得用工具把对应做法固定下来。

| 工具 | 它最强调什么 | 何时优先考虑 |
| --- | --- | --- |
| [AWS Kiro](https://kiro.dev/docs/specs/quick-plan/) | 产品内串联需求、设计和任务；原生文件为 `requirements.md`、`design.md`、`tasks.md` | 团队希望在同一个产品里审阅和执行 |
| [GitHub Spec Kit](https://github.github.io/spec-kit/quickstart.html) | 在仓库管理 `spec.md`、`plan.md`、`tasks.md`，用模板和工作流组织任务 | 团队希望统一仓库工作流，但不只用一种助手 |
| [OpenSpec](https://github.com/Fission-AI/OpenSpec/blob/main/docs/concepts.md) | 分开记录现行规格与本次变更；按新增、修改、删除等合回现行规格 | 存量系统频繁改版，需要清楚区分本来怎样和这次改了什么 |
| [BMad Method](https://docs.bmad-method.org/reference/ticket-tree/) | 以任务树、`tickets.toml` 和故事文档组织工作，强调角色协作与依赖 | 工作需要跨产品、设计、架构与研发协商 |

[Spec Kit 可以集成不同编程助手](https://github.github.io/spec-kit/integrations/index.html)。这表示同一套仓库工作流可以换执行助手，不表示 Kiro 的原生规格或 OpenSpec 的变更文件能自动互换。迁往 OpenSpec 时，仍要区分既有行为与本次改动；批注、批准和任务状态也不能只靠复制正文来迁移。

## 复测多租户导出用例

下面把同一个场景写成 `EXPORT-01 v1`。任务数、时限和记录均为示意。实际使用时先由团队确认这些条件。

1. **准备负载。** 在清空队列的测试环境部署候选版，启动 2 个导出工作线程，先暂停其中一个领取任务。提交租户 A 的任务，等第一个线程开始读取数据后，用测试夹具将其阻塞。再提交 20 个 A 的导出任务，确认它们都在排队。测试期间，任何开始处理 A 任务的线程都在此处阻塞，直到 B 的请求被受理后第 8 秒统一放行。
2. **触发并计时。** 提交租户 B 的 1 个导出任务。在系统受理请求时记录 `accepted`，由测试夹具在 100 ms 内恢复第二个线程领取任务并记录恢复时间。B 的工作线程实际开始读取待导出数据时记录 `export_started`。用同一个单调时钟记录事件，按任务 ID 配对，从 `accepted` 开始计时。
3. **判定并复测。** 若缺少受理时间、第二个线程未在 100 ms 内恢复，或观测不足以判定，记录为未验证。等待不超过 2 秒为通过。超过 2 秒才开始，或持续观测到超过 2 秒仍未开始，均为失败。复测前清空队列并重置测试夹具，保持线程数、积压量和用例版本一致。

示例记录使用候选版 `rc.3` 和用例 `EXPORT-01 v1`。以任务 `B-01` 的受理时刻为 `0 ms`，第二个线程在 `12 ms` 恢复领取任务，B 在 `480 ms` 开始读取数据。等待 `480 ms`，低于 `2000 ms` 的上限，判定通过。

把**需求编号、代码变更链接、验收证据**关联起来。记录候选版本、用例版本、测试环境和原始事件，方便团队用同样的口径复测。

第一次试用，选一个容易误解的边界场景就够了。验证这条链能不能跑通，再决定是否要增加模板或工具。
