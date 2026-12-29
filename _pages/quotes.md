---
layout: page
title: 金句 · 专业摘录
description: 对照香农关于通信的论述和 IEEE 对软件工程的定义，列出英文原文、中文教材引文及各自的适用范围。
permalink: /quotes/
sidebar: false
---

## 通信的基本问题
{: #shannon-communication}

**信息论 · 问题表述**　克劳德·E. 香农（Claude E. Shannon），1948 年

> 通信的基本问题就是在一点重新准确地或近似地再现另一点所选择的消息。

*The fundamental problem of communication is that of reproducing at one point either exactly or approximately a message selected at another point.*
{: lang="en"}

香农讨论的是接收端能否准确或近似地再现发送端选定的消息。他在引言中把消息的语义留在这一工程问题的讨论范围之外。

**英文原文**　[《A Mathematical Theory of Communication》引言第 2 段，期刊第 379 页](https://web.mit.edu/6.441/spring05/reading/shannon1948.pdf#page=1)

**中文引文**　[朱春华《信息论与编码技术（MATLAB 实现）》前言首句](https://www.tup.com.cn/booksCenter/bookpreface?id=08214101)，清华大学出版社，2020 年。出版社公开的前言未注明该句译者和印刷页码。

**中译本定位**　香农与韦弗合著的《通信的数学理论》由[李锡涵翻译](https://snowkylin.github.io/publications/)，人民邮电出版社，2025 年。[目录](https://www.dushuguan.com/book/99899312/)显示，香农撰写的第二部分「引言」从第 38 页开始。该译本中这句话的措辞和所在页尚未核实。

## 软件工程
{: #ieee-software-engineering}

**软件工程 · 术语定义**　电气与电子工程师学会（IEEE），1990 年

> 软件工程是将系统化的、规范化的、可量化的方法应用于软件的开发、运行和维护中，即将工程化方法应用于软件。

*The application of a systematic, disciplined, quantifiable approach to the development, operation, and maintenance of software …*
{: lang="en"}

这里摘录的是该标准中「软件工程」的第 1 义。以多租户导出为例，记录请求受理和开始读取数据的时间，就能量化等待时长。具体的验收时限由团队约定。

**英文原文**　[IEEE Std 610.12-1990，第 67 页，software engineering 词条第 1 义](https://www.nist.gov/system/files/documents/2025/04/29/61012-1990.pdf#page=67)

**中文引文**　[梁洁、金兰主编《软件工程实用案例教程》第 2 版，第 1.2.1 节，第 5 页](https://www.tup.tsinghua.edu.cn/upload/books/yz/104575-01.pdf#page=14)，清华大学出版社，2024 年。教材未单独署名该条译者。

**中译本定位**　普莱斯曼和马克西姆的《软件工程：实践者的研究方法》[英文第 9 版第 1.2 节](https://studylib.net/doc/27835548/software-engineering-a-practitioners-app)引用了这一定义。[王林章等译](https://zqcui.github.io/)的中译本由机械工业出版社于 2021 年出版。[出版社目录](https://www.cmpedu.com/books/book/5610396.htm)显示，第 1.2 节「定义软件工程学科」从第 6 页开始。该译本中这一定义的措辞和所在页尚未核实。

[阅读《规格驱动开发》中的验收案例]({{ '/tech/ai-assisted-spec-driven-development/' | relative_url }}#复测多租户导出用例) · [返回诗文]({{ '/poetry/' | relative_url }})
