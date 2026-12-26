# 深度学习图谱 · Deep Learning Atlas

**在线网站：[点击打开 Deep Learning Atlas](https://haoyunli.github.io/deep-learning-atlas/)**

面向希望理解算法原理与实际用法的学习者，用中文解释、English technical terms 和可操作的数值例子连接 AI、ML、Computer Vision、Search / Reasoning 与 Agents。每课说明机制、适用条件、参数起点、调整依据、优缺点与排错方法。

## 从哪里开始

| 你想做什么 | 在线入口 |
| --- | --- |
| 建立 AI / ML 知识地图 | [AI 全景](https://haoyunli.github.io/deep-learning-atlas/#/landscape) |
| 按先后顺序连续学习 | [关键概念与学习路径](https://haoyunli.github.io/deep-learning-atlas/#/concepts) |
| 比较 H&E 检索、加权预测和特权信息 | [OmiCLIP 与 PathLUPI](https://haoyunli.github.io/deep-learning-atlas/#/papers?case=omiclip) |
| 读论文，手算投影、梯度和错配误差 | [C51、Contrastive Loss 与 Cross Modal Distillation](https://haoyunli.github.io/deep-learning-atlas/#/papers) |
| 按主题查找算法 | [算法目录](https://haoyunli.github.io/deep-learning-atlas/#/atlas) |
| 改参数、看中间计算与结果对照 | [动效实验室](https://haoyunli.github.io/deep-learning-atlas/#/animations) |
| 固定两个 bin 的归属概率，比较平均计数和超过阈值的概率 | [Bin-to-cell · 联合归属实验](https://haoyunli.github.io/deep-learning-atlas/#/assignment-risk?bin=80) |
| 做实验、调参和诊断训练问题 | [实践工坊](https://haoyunli.github.io/deep-learning-atlas/#/practice) |
| 解释分组提升、总分反降 | [Simpson’s paradox · 两批测试题](https://haoyunli.github.io/deep-learning-atlas/#/mix?mix=20) |
| 从科研问题进入 Single-cell / Spatial | [Spatial 项目路径](https://haoyunli.github.io/deep-learning-atlas/#/practice?research=spatial) |
| 理解 TF、Enhancer、LR 与 VAF 的计算模型 | [生物调控学习路径](https://haoyunli.github.io/deep-learning-atlas/#/concepts/biology-regulation-inference) |

当前有 **257 节课程、514 道练习、18 条概念路径和 4 条全景路线**。其中 176 个 course-specific numerical labs 提供逐步计算与固定对照；其他课程连接已有机制图或计算实验。课程与实验的覆盖方式有重叠，实验数不能直接相加当作课程数。

学习路径中的“上一步 / 下一步”沿当前路线继续；按领域浏览的目录用于查阅。阅读和答题记录保存在当前浏览器。计算例子明确标注 synthetic teaching model，其结果与真实数据分析的证据边界分别说明。方法资料链接到原论文或官方文档。

从首页搜 `GAT` 或「空间图卷积」可以直接进课，也能在第一条结果旁打开演示。搜 EM 可直达手算沙盘，搜「空间 GAT」可直达参数。试在 [Spatial GCN](https://haoyunli.github.io/deep-learning-atlas/#/bio-algorithms?lab=gcn&focus=parameters) 走到 Layer 1，再把跨界边从 1 调到 0，观察两组节点的均值差。实验用合成数值演示信息传播。

同一标签页会记住从课程目录选择的段落、手算沙盘的参数和步骤。首页优先续读当前标签页的课程，已学标记与答题记录在同一浏览器内共享。四步推演保留参数、对照、步骤和各步的横向位置。用「全部重置」恢复默认值。从[错题复习](https://haoyunli.github.io/deep-learning-atlas/#/review)重答时，上一次的答案会先收起，提交后再更新记录。

首页搜 `OmiCLIP` 进入论文实验。检索时更像 A，就该直接采用 A 的表达吗？先调相似度比较检索与加权预测，再用「带入」去 Bio/CS 看留出患者的预测误差。练习采用合成数字，原文链接和公式位置随题列出。当前标签页分别保存参数、计算步骤、对照选择和自测答案。

## 本地运行与检查

需要 Node.js 22.12 或更新版本。

```bash
npm ci
npm run dev
```

```bash
npm run build
npm run preview
```

`npm run build` 包含 TypeScript、内容与链接、学习路径、练习、数值模型和图形渲染检查。构建产物位于 `dist/`，本机依赖与预览截图不提交。

安装 Playwright 和 Chrome 后，可用 `node scripts/verify-papers-browser.mjs <预览站根地址>` 复查论文实验的手机和电脑布局、滑块、浏览器返回与答案恢复。

## 仓库结构

```text
src/                 课程、练习、算法计算、页面与交互组件
scripts/             内容、数值与学习体验验证；目录生成工具
docs/                维护说明、设计文档、审查记录与历史快照
design/              设计参考图片
.github/workflows/   GitHub Pages 构建与发布
```

- [文档导航](docs/README.md)：从哪里找维护说明与审查记录。
- [文件分工](docs/REPOSITORY.md)：修改课程、实验、导航或样式时定位哪些文件。
- [维护与发布](docs/MAINTAINING.md)：增加课程、运行检查和发布网站。
- [Bio/CS 生物学习网站](https://haoyunli.github.io/intro-to-bio-for-computational-biology/)：补充算法对应的生物对象、测量与实验前提。

`main` 推送后由 GitHub Actions 构建 `dist/` 并发布到 GitHub Pages。更新历史与长篇审查记录已归入 [docs](docs/README.md)，整理前的说明保存在 [历史 README](docs/archive/README-2026-11-04.md)。
