# 深度学习图谱 · Deep Learning Atlas

**在线网站：[点击打开 Deep Learning Atlas](https://haoyunli.github.io/deep-learning-atlas/)**

面向希望理解算法原理与实际用法的学习者，用中文解释、English technical terms 和可操作的数值例子连接 AI、ML、Computer Vision、Search / Reasoning 与 Agents。每课说明机制、适用条件、参数起点、调整依据、优缺点与排错方法。

## 从哪里开始

| 你想做什么 | 在线入口 |
| --- | --- |
| 从一笔模拟运费学会预测、计算误差和更新参数 | [第 1 课 · Neural Networks](https://haoyunli.github.io/deep-learning-atlas/#/lesson/neural-networks) · [第 2 课 · Loss](https://haoyunli.github.io/deep-learning-atlas/#/lesson/loss-functions) · [第 3 课 · Backpropagation](https://haoyunli.github.io/deep-learning-atlas/#/lesson/backpropagation) |
| 建立 AI / ML 知识地图 | [AI 全景](https://haoyunli.github.io/deep-learning-atlas/#/landscape) |
| 先选任务、数据条件和 baseline | [选型指南 · 15 类任务](https://haoyunli.github.io/deep-learning-atlas/#/guide) |
| 对比同一张 Spatial graph 上的两种传播方式 | [Spatial GCN 与 GAT · 调参](https://haoyunli.github.io/deep-learning-atlas/#/compare?a=bio-gcn-propagation&b=bio-gat-attention&axis=tuning) |
| 练习换一个条件后怎么推理 | [五题混练](https://haoyunli.github.io/deep-learning-atlas/#/transfer?topic=mixed) · [Spatial / Single-cell](https://haoyunli.github.io/deep-learning-atlas/#/transfer?topic=spatial) |
| 两颗核都找对了，完整细胞的边界就对了吗？ | [Cyto R-CNN · 从 mask 算 IoU](https://haoyunli.github.io/deep-learning-atlas/#/papers?case=boundary&cut=5) |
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

试试 [Spatial 第 4 步](https://haoyunli.github.io/deep-learning-atlas/#/practice?research=spatial&stage=4&at=stage)，判断 assignment 是否需要 RL，再从方法表打开课程，点「返回项目路径」接着比较。三条项目路径各自记住当前标签页的步骤、切分实验和作答。实验方案会自动保存在本机浏览器，支持下载 Markdown。跨标签页编辑同一字段出现冲突时，可查看两版并选择。

当前有 **257 节课程、514 道练习、18 条概念路径和 4 条全景路线**。其中 176 个 course-specific numerical labs 提供逐步计算与固定对照；其他课程连接已有机制图或计算实验。课程与实验的覆盖方式有重叠，实验数不能直接相加当作课程数。

学习路径中的“上一步 / 下一步”沿当前路线继续；按领域浏览的目录用于查阅。阅读和答题记录保存在当前浏览器。计算例子明确标注 synthetic teaching model，其结果与真实数据分析的证据边界分别说明。方法资料链接到原论文或官方文档。

从首页搜 `GAT` 或「空间图卷积」可以直接进课，也能在第一条结果旁打开演示。搜 EM 可直达手算沙盘，搜「空间 GAT」可直达参数。试在 [Spatial GCN](https://haoyunli.github.io/deep-learning-atlas/#/bio-algorithms?lab=gcn&focus=parameters) 走到 Layer 1，再把跨界边从 1 调到 0，观察两组节点的均值差。实验用合成数值演示信息传播。

同一标签页会记住从课程目录选择的段落、手算沙盘的参数和步骤。首页优先续读当前标签页的课程，已学标记与答题记录在同一浏览器内共享。四步推演保留参数、对照、步骤和各步的横向位置。用「全部重置」恢复默认值。从[错题复习](https://haoyunli.github.io/deep-learning-atlas/#/review)重答时，上一次的答案会先收起，提交后再更新记录。

在同一标签页回到首页，点「接着算」可回到上次操作的练习。即使同时展开几个问题，也会优先定位到最后用过的控件。

[Agent Evaluation 手算](https://haoyunli.github.io/deep-learning-atlas/#/lesson/agent-evaluation?section=trials)。逐组数出哪些组合至少成功一次，哪些次次成功，再对照未来独立试验的概率。

[实例匹配与 Panoptic Quality](https://haoyunli.github.io/deep-learning-atlas/#/lesson/segmentation-task-metrics?section=instances)。移动 6 个像素之间的分界，分别检查前景 Dice、逐对 IoU、对象配对和 RNA 计数。

[Risk–Coverage 练习](https://haoyunli.github.io/deep-learning-atlas/#/lesson/conformal-selective-prediction?section=coverage)。用同一批 10 个预测，改变拒答阈值，再交换 1 号和 10 号的分数。比较内部和边界各有多少点进入了评分。

[比较两种 MAE](https://haoyunli.github.io/deep-learning-atlas/#/papers?case=omiclip&part=donor)。把 10 个 spot 分给两位 donor，看看按 spot 和按 donor 选出的模型为何不同。再加入训练见过的 donor，判断结论能否成立。

[先试 RNA 错配练习](https://haoyunli.github.io/deep-learning-atlas/#/papers?case=omiclip&similarity=90&part=pairing)。权重固定时，把两行表达值接反，预测会升高、降低还是不变？再试相似度 0.30 和 0.60，看看为什么单个 spot 的误差不能证明配对正确。

首页搜 `OmiCLIP` 进入论文实验。检索时更像 A，就该直接采用 A 的表达吗？先调相似度比较检索与加权预测，再用「带入」去 Bio/CS 看留出患者的预测误差。练习采用合成数字，原文链接和公式位置随题列出。当前标签页分别保存参数、计算步骤、对照选择和自测答案。

## 用同一个例子检验理解

在 [Cell mask 实验](https://haoyunli.github.io/deep-learning-atlas/#/papers?case=boundary&cut=5) 固定第 5 列做对照，再把预测边界挪到第 7 列。两个实例的 IoU 交换，平均值仍是 84.52%。带着同一条边界去 [Bio/CS 数 transcript](https://haoyunli.github.io/intro-to-bio-for-computational-biology/paper-lab.html?case=boundary&cut=7)，解释为什么平均分一样，Cell A 的 G 计数却会变化。

打开[计数阈值练习](https://haoyunli.github.io/deep-learning-atlas/#/papers?case=boundary&cut=7&ref=5&part=threshold)，找出让 Cell A 两次判断不同的最小整数 T。再试第 7 和第 8 列，解释为什么换阈值也分不开。Cell mask 与 OmiCLIP 实验都会把当前值和已固定的对照带到另一站，判题和阈值练习记录保留在本站标签页。

两站各有 5 个论文实验，每个都能固定对照、分步验算和反推两个参数目标。图和数字均为合成教学例子。

[方法对比](https://haoyunli.github.io/deep-learning-atlas/#/compare) 提供 29 组常用组合。也可按课程编号、中英文或缩写自选两门课。切到原理、选型、调参或排错后，可以跳到对应课程段落，再回到同一行。

[变式混练](https://haoyunli.github.io/deep-learning-atlas/#/transfer) 从 49 道变式题中抽取一组。混合模式覆盖 5 个方向，专题模式可以集中练习。答后可看两步解析、返回课程查证和单独重做错题。各专题的进度存在当前标签页，独立于 514 道课后题。课后题可选填判断依据，再在[学习记录](https://haoyunli.github.io/deep-learning-atlas/#/review)按机制或选型筛选错题。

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

还有三条可复测的学习路径。将以下地址换成自己的预览站根地址即可。

```bash
node scripts/test-model-guide.mjs http://localhost:4173/
node scripts/verify-pairing-browser.mjs http://localhost:4173/
node scripts/verify-donor-browser.mjs http://localhost:4173/
node scripts/verify-paper-threshold-browser.mjs http://localhost:4173/
node scripts/verify-trials-browser.mjs http://localhost:4173/
node scripts/verify-start-browser.mjs http://localhost:4173/
node scripts/verify-instances-browser.mjs http://localhost:4173/
node scripts/verify-coverage-browser.mjs http://localhost:4173/
node scripts/verify-paper-resume-browser.mjs http://localhost:4173/
node scripts/verify-paper-history-browser.mjs http://localhost:4173/ http://localhost:5176/
node scripts/verify-research-browser.mjs http://localhost:4173/
node scripts/verify-protocol-browser.mjs http://localhost:4173/
node scripts/verify-compare-browser.mjs http://localhost:4173/
node scripts/verify-transfer-browser.mjs http://localhost:4173/
```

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
