type PairOption = { label: string; math: string; why: string };
type PaperPair = {
  name: string;
  title: string;
  url: string;
  where: string;
  contrast: string;
  prompt: string;
  options: [PairOption, PairOption];
  lesson: string;
};

export const paperPairs: Record<string, PaperPair> = {
  boundary: {
    name: "VitaminP",
    title:
      "VitaminP: cross-modal learning enables whole-cell segmentation from routine histology",
    url: "https://arxiv.org/abs/2604.23799v1",
    where: "预印本 v1 · Fig. 1a · Dual、Syn 与 Flex",
    contrast:
      "Cyto R-CNN 用核候选框引导两条分支。VitaminP 研究配对 H&E 与 mIF 提供的跨模态监督。比较方法前，要先对齐测试时能看到的信息。",
    prompt:
      "未来只有一张 H&E。手里已有配准的训练图像对。验证集应该交给模型哪些输入？",
    options: [
      {
        label: "输入真实 mIF",
        math: "Dual ← H&E + 配准的 mIF",
        why: "可以评估双模态条件。但用真实 mIF 得到的分数无法直接回答只给 H&E 时会怎样。可将它单列为额外信息对照。",
      },
      {
        label: "只输入 H&E",
        math: "Flex ← H&E　或　Syn ← H&E → 合成 mIF",
        why: "两条路径都可从 H&E 出发。Syn 系统内部生成 mIF，不能再把这张生成图当独立真值。另用留出的真实边界评价两者。",
      },
    ],
    lesson: "mask-rcnn",
  },
  c51: {
    name: "Decision Transformer",
    title: "Decision Transformer: Reinforcement Learning via Sequence Modeling",
    url: "https://arxiv.org/abs/2106.01345",
    where: "Eq. 2 · Algorithm 1 · Fig. 4",
    contrast:
      "C51 预测做出动作后的回报分布。Decision Transformer 把目标回报放进输入，结合历史轨迹预测动作。",
    prompt:
      "假设游戏前两步得分为 +2、−1。第二步扣分后，下一步输入的剩余目标会升高还是降低？",
    options: [
      {
        label: "训练时读日志",
        math: "奖励 [2, −1, 4] → RTG [5, 3, 4]",
        why: "完整对局已知，Return-to-go（RTG）从当前步加到终局。第二步还剩 −1 + 4 = 3 分，第三步只剩 4 分。",
      },
      {
        label: "开局目标 8 分",
        math: "8 − 2 = 6，6 − (−1) = 7",
        why: "推理时看不到未来奖励。扣掉 1 分后，离目标又远了 1 分。剩余目标升到 7，只说明还需要多少分，能否拿到要看实际对局。",
      },
    ],
    lesson: "decision-transformer",
  },
  contrastive: {
    name: "SPATCH · Spatial 平台评测",
    title:
      "Systematic benchmarking of high-throughput subcellular spatial transcriptomics platforms across human tumors",
    url: "https://doi.org/10.1038/s41467-025-64292-3",
    where: "Fig. 1e–f · Supplementary Fig. 4a–d",
    contrast:
      "Hard Negative 的梯度占比取决于纳入哪些负例。比较 Spatial 平台的读数也要先确定纳入哪些基因。论文配套的 SPATCH 可以浏览平台数据。",
    prompt:
      "假设 A、B 在可比区域各测 10 个等大 bin。共同基因检出 60、90 条 RNA，各自独有的基因另有 90、10 条。只看共同基因，排名会变吗？",
    options: [
      {
        label: "各自全 panel",
        math: "A (60 + 90) ÷ 10 = 15，B (90 + 10) ÷ 10 = 10",
        why: "A 每格多 5 条。这个总数同时受 panel 选了哪些基因、组织表达和检出能力影响，不能单凭它判断灵敏度。",
      },
      {
        label: "只算共同基因",
        math: "A 60 ÷ 10 = 6，B 90 ÷ 10 = 9",
        why: "固定基因集合后，B 每格多 3 条。论文也对照了 Xenium 5K 与 CosMx 6K 的 2,522 个共同基因。这里的排序只适用于这组假设读数。",
      },
    ],
    lesson: "domain-shift",
  },
  distillation: {
    name: "HEST-1k",
    title:
      "HEST-1k: A Dataset for Spatial Transcriptomics and Histology Image Analysis",
    url: "https://proceedings.nips.cc/paper_files/paper/2024/hash/60a899cc31f763be0bde781a75e04458-Abstract-Datasets_and_Benchmarks_Track.html",
    where: "§5.1–5.2 · Table 1",
    contrast:
      "Cross Modal Distillation 让 Student 学 Teacher 的特征。HEST-Benchmark 用 H&E 图像特征预测实测基因表达，按患者划分训练和测试集。",
    prompt:
      "假设留出患者的三个位置上，同一基因的 log1p 表达为 [1, 2, 3]。若预测整体偏高，Pearson 相关还可能满分吗？",
    options: [
      {
        label: "预测 [1, 2, 3]",
        math: "Pearson r = 1，MAE = (0 + 0 + 0) ÷ 3 = 0",
        why: "每个位置的预测都等于实测。论文用 Pearson 衡量变化趋势，这里加算平均绝对误差（MAE），检查每个位置差多少。",
      },
      {
        label: "预测 [3, 5, 7]",
        math: "Pearson r = 1，MAE = (2 + 3 + 4) ÷ 3 = 3",
        why: "预测等于实测的 2 倍再加 1，正向线性变换保留了相关性。但三个位置都高估了，单看相关系数会漏掉这个偏差。",
      },
    ],
    lesson: "nested-group-validation",
  },
  omiclip: {
    name: "PathLUPI",
    title:
      "Genome-anchored foundation model embeddings improve molecular prediction from histology images",
    url: "https://doi.org/10.1038/s41467-026-78947-2",
    where:
      "Jin et al. · Fig. 1B · Methods, Multi-level alignment and Inference",
    contrast:
      "PredEx 查询时需要训练参考库。PathLUPI 在训练时用配对的 bulk RNA 和全切片图像（WSI），推理只运行图像分支。前者预测 spot 表达，后者面向病例级任务。",
    prompt:
      "同一病例有两个图块，取一个图像特征分量 [1, 6]。某条通路的 Attention 权重在图像分支为 [0.6, 0.4]，在图像加 RNA 的分支为 [0.75, 0.25]。去掉 RNA 后还能算什么？",
    options: [
      {
        label: "训练 · 双分支",
        math: "|0.60 − 0.75| + |0.40 − 0.25| = 0.30",
        why: "训练时用真实通路信息指导图像分支。这是单行 Attention 的 L1 对齐损失，完整训练还包括基因重建、表示对齐和任务损失。",
      },
      {
        label: "推理 · 只有图像",
        math: "0.6 × 1 + 0.4 × 6 = 3",
        why: "图像分支自己产生查询和权重。这里的 3 是加权后的图像特征分量，还要经过池化和任务头才能得到病例预测。不能把它解读成某个基因的实测表达。",
      },
    ],
    lesson: "multiple-instance-learning",
  },
};
