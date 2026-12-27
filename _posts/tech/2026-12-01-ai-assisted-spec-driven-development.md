---
layout: post
title: "规格驱动开发"
description: "规格驱动开发用同一份可验证的规格指导实现和验收。以多租户导出为例，说明规格怎样约束 AI 给出的方案、不同测试各自检查什么，以及规格怎样成为持续维护的业务约定或生成代码的依据。"
date: 2026-12-01 09:00:00 +0800
modified_date: 2026-12-27 13:41:31 +0800
update_note: "补充多租户导出任务的等待时长计算和 2 秒验收示例，并在脚注中引用 IEEE 对软件工程的定义。"
categories: [tech]
tags: [AI, 软件工程, 需求工程, 测试]
article_type: concept
difficulty: beginner
content_score: 8.0
score_basis: "用一个示意案例、关系图和原始论文说明规格怎样驱动实现与验收，演化判断主要依据研究原型和评测。"
permalink: /tech/ai-assisted-spec-driven-development/
---

租户 A 的导出任务有积压，系统还有空闲工作线程。租户 B 的任务成功入队，系统受理后 3 秒才开始读取数据。这算隔离成功吗？

假如团队事先约定「租户 A 有积压、系统仍有空闲工作线程时，B 的任务必须在请求受理后 2 秒内开始读取数据」，这个结果就不通过。**规格驱动开发（Spec-Driven Development，SDD）用同一份可验证的规格指导实现和验收。**

## 同一份规格怎样驱动开发
{: id="原版概念与工具关系图"}

同一份规格指导方案与实现，交付时再依据规格和验收用例核对运行结果。图中的「开始处理」在本例指实际开始读取数据。2 秒从系统受理 B 的请求时算起，适用于 A 有积压且系统仍有空闲工作线程的场景。

[打开原版大图]({{ '/assets/images/ai-assisted-spec-driven-development.svg' | relative_url }}) · [手机看简图]({{ '/assets/images/spec-driven-development-overview.svg' | relative_url }})
{: id="什么时候才需要规格工具"}

<img
  src="{{ '/assets/images/ai-assisted-spec-driven-development.svg' | relative_url }}"
  alt="多租户导出规格驱动开发关系图。团队先用场景确认需求和验收用例，编程助手据此实现。交付时按开工前确定的同一用例核对运行结果。图中还列出相关测试方法与可选工具。"
  width="1760"
  height="1801"
  loading="lazy">

分开队列后，共用线程仍可能优先领取 A 的任务。为了达到规格约定的时限，AI 可以提出优先把空闲线程分给尚未占用线程的租户，并按确认的方案写代码和测试。
{: id="开工时给-ai-哪些材料"}

用开头的失败例子澄清「开始」指开始读取数据，这是**实例化规格（SBE）**。产品、研发和测试一起讨论系统行为，并用「假如、当、那么」这样的场景表达，是**行为驱动开发（BDD）**的做法。[^examples]
{: id="同一个例子为什么会用到三种实践"}

开工前把 2 秒的规则写成验收测试，并用它指导实现，是**验收测试驱动开发（ATDD）**。实现调度器时，可以用**测试驱动开发（TDD）**先写一个会失败的测试，再写足够的代码使它通过，然后重构。调度测试可以检查 B 有没有被选中。要核对 2 秒时限，验收要记录 B 的请求受理时间和实际开始读取数据的时间。[^testing]
{: id="复测多租户导出用例"}

用开始读取数据的时间减去请求受理时间，就能算出 B 的等待时长。[^ieee-se] 开头那次等了 3 秒，比团队约定的上限多了 1 秒。

2004 年，Jonathan S. Ostroff 等人就把测试与契约当作互补的规格。测试核对具体场景，契约可以明确程序调用的前置条件和结果约束。面向编码智能体的 EPIC 研究分析了 114 个开源仓库，把「明确怎样验证」列为规格质量的一项要求。[^ostroff][^epic]

## 从 2 秒改成 1 秒时，规格怎么用

Birgitta Böckeler 和 Deepak Babu Piskala 都讨论了规格的三种用法。区别在于实现交付后，团队还会怎样使用规格。[^sdd-modes]

- **规格先行（Spec-first）。** 写清这次的 1 秒要求，用于这次实现和验收。
- **持续维护规格（Spec-anchored）。** 把现行规格和验收用例里的 2 秒改成 1 秒，重新验证当前实现，按验证结果调整代码。
- **以规格为源（Spec-as-source）。** 团队通过修改规格和重新生成实现来维护生成的代码。时限收紧到 1 秒时，修改规格里的约定，再生成对应的实现。要生成调度逻辑，规格还需写明接口和资源约束。

已有研究在试验怎样把规格、代码和验证结果连起来。Spec Growth Engine 原型比对规格依赖与代码的导入关系，并关联测试记录。PACE 基准根据代码和执行证据逐项核对验收条件。在这个例子里，可以把 1 秒规则关联到实现和验收测试。每次变更运行相关测试，把结果与受测的代码版本关联，就能追溯哪一版满足这条规则。[^growth][^pace]

## 参考资料

相关研究另见 [ai-era-software 资料目录](https://github.com/nesnilnehc/ai-era-software)。

[^examples]: [Gojko Adzic（2011），《Specification by Example》](https://www.manning.com/books/specification-by-example) · [Cucumber 的 BDD 指南](https://cucumber.io/docs/bdd/)
[^testing]: [Agile Alliance 的 ATDD 说明](https://agilealliance.org/glossary/atdd/) · [Agile Alliance 的 TDD 说明](https://agilealliance.org/glossary/tdd/)
[^ieee-se]: IEEE 在软件工程的第 1 个定义中提到「系统化的、规范化的、可量化的方法」。[英文原文见 IEEE Std 610.12-1990 第 67 页，software engineering 词条第 1 义](https://www.nist.gov/system/files/documents/2025/04/29/61012-1990.pdf#page=67) · [中文引文见梁洁、金兰主编《软件工程实用案例教程》第 2 版，清华大学出版社，2024 年，第 5 页](https://www.tup.tsinghua.edu.cn/upload/books/yz/104575-01.pdf#page=14)
[^ostroff]: [Jonathan S. Ostroff、David Makalsky 与 Richard F. Paige（2004），《Agile Specification-Driven Development》](https://www.eecs.yorku.ca/~jonathan/publications/2004/xp2004.pdf)
[^epic]: [Bruno Claudino 等（2026），《The EPIC Framework for Spec-Driven Development》](https://arxiv.org/abs/2610.07534) · [研究采用的需求工程标准 ISO/IEC/IEEE 29148:2018](https://www.iso.org/standard/72089.html)
[^sdd-modes]: [Birgitta Böckeler（2025 年初版），《Understanding Spec-Driven-Development》](https://birgitta.info/posts/spec-driven.html) · [Deepak Babu Piskala（2026），《Spec-Driven Development: From Code to Contract in the Age of AI Coding Assistants》](https://arxiv.org/abs/2602.00180)
[^growth]: [Hartwig Grabowski（2026），《Implementing the Spec Growth Engine: Preventing Spec-Code Divergence, and Growing the Spec with Agents》](https://arxiv.org/abs/2610.11725)
[^pace]: [Tianqi Liu 等（2026），《When Coding Agents Outpace Review: Evaluating PRD-Driven Development in Mature Enterprise Repositories》](https://arxiv.org/abs/2610.26394)
