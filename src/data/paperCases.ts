import type { PaperCase } from "./paperTypes";

const fmt = (n: number, places = 4) => String(Number(n.toFixed(places)));
const pct = (p: number) => `${fmt(100 * p, 2)}%`;
const vector = (v: number[]) =>
  `[${v.map((x) => fmt(x, x !== 0 && Math.abs(x) < 0.001 ? 6 : 4)).join(", ")}]`;
const sum = (v: number[]) => v.reduce((total, x) => total + x, 0);
const percentValue = (p: number) => Number((100 * p).toFixed(4));

export function projectReturn(r: number) {
  const atoms = [0, 2, 4];
  const probabilities = [0.2, 0.5, 0.3];
  const targets = atoms.map((z) => r + 0.5 * z);
  const clipped = targets.map((y) => Math.min(4, Math.max(0, y)));
  // Eq. 7 keeps all mass when a shifted atom lies exactly on the grid.
  const contributions = atoms.map((z) =>
    clipped.map(
      (y, i) => probabilities[i] * Math.max(0, 1 - Math.abs(y - z) / 2),
    ),
  );
  const projected = contributions.map(sum);
  return { atoms, probabilities, targets, clipped, contributions, projected };
}

const c51: PaperCase = {
  id: "c51",
  name: "Distributional RL · C51",
  year: "2017",
  question: "回报落在两个刻度之间，概率该放在哪里？",
  bio: "",
  ai: "rainbow-dqn",
  keywords: [
    "回报分布",
    "分布强化学习",
    "Bellman",
    "Categorical DQN",
    "Rainbow",
    "投影",
    "atom",
  ],
  source: {
    title: "A Distributional Perspective on Reinforcement Learning",
    url: "https://proceedings.mlr.press/v70/bellemare17a/bellemare17a.pdf#page=6",
    where: "Bellemare et al. · §4.2 · Eq. 7 · Algorithm 1",
    finding:
      "原文把 Bellman 更新后的概率投回固定刻度。C51 用 51 个刻度，下面用 3 个演示一次投影，不复现 Atari 成绩。",
  },
  input:
    "游戏中，下一步已按平均回报选好动作。它的回报 0、2、4 分别有 20%、50%、30% 的概率。固定折扣 γ = 0.5。",
  control: {
    label: "本步奖励 r",
    min: 0,
    max: 3,
    step: 0.25,
    initial: 1.5,
    hint: "先看 r = 1 时正好落在 2 的那一项，再提高奖励，找出均值开始失真的位置。",
  },
  presets: [
    { label: "正好落点", value: 1 },
    { label: "超出上限", value: 3 },
  ],
  run(r) {
    const { atoms, probabilities, targets, clipped, projected } =
      projectReturn(r);
    const rawMean = sum(targets.map((t, i) => t * probabilities[i]));
    const projectedMean = sum(projected.map((p, i) => p * atoms[i]));
    const mid = clipped[1];
    const left = Math.floor(mid / 2) * 2;
    const right = left + 2;
    const upperShare = (mid - left) / 2;
    const overflow = targets[2] > 4;
    return {
      headline: overflow
        ? `上限截掉了 ${fmt(rawMean - projectedMean)} 分期望回报`
        : `投影前后均值相同，都是 ${fmt(rawMean)} 分`,
      metrics: [
        { label: "投影前均值", value: fmt(rawMean) },
        { label: "投影后均值", value: fmt(projectedMean) },
      ],
      plot: {
        title: "每个回报刻度上的概率",
        max: 100,
        unit: "%",
        legend: ["下一步分布", "本步目标"],
        rows: atoms.map((z, i) => ({
          label: `${z} 分`,
          a: percentValue(probabilities[i]),
          b: percentValue(projected[i]),
        })),
      },
      steps: [
        {
          title: "折扣，再加奖励",
          body: "三个可能的未来回报各打五折，再加上本步拿到的分数。",
          math: `${fmt(r)} + 0.5 × [0, 2, 4] = ${vector(targets)}`,
        },
        {
          title: "截到可表示的范围",
          body: overflow
            ? "最高那项超过 4 分，它的 30% 概率全留在 4 分处。"
            : "所有目标都在 0 到 4 分之间，暂时无需截断。",
          math: `clip(y, 0, 4) = ${vector(clipped)}`,
          row: 2,
        },
        {
          title: "分配中间那笔 50%",
          body:
            upperShare === 0
              ? "恰好落在刻度上时，把概率完整放进去一次。"
              : `离哪个刻度近，哪个就分得多。右侧占比为 (${fmt(mid)} − ${left}) ÷ 2。`,
          math:
            upperShare === 0
              ? `${left} 分得到全部 50%`
              : `${left} 分得 ${pct(0.5 * (1 - upperShare))}，${right} 分得 ${pct(0.5 * upperShare)}`,
          row: left / 2,
        },
        {
          title: "汇总三笔概率",
          body: "按刻度相加得到本步目标分布。用它算均值，也用它和网络预测算 Cross-Entropy。",
          math: `0 × ${fmt(projected[0])} + 2 × ${fmt(projected[1])} + 4 × ${fmt(projected[2])} = ${fmt(projectedMean)}`,
        },
      ],
      explain: overflow
        ? `总概率仍是 100%。但 30% 的回报从 ${fmt(targets[2])} 降到 4，均值就少了 0.3 × ${fmt(targets[2] - 4)} = ${fmt(rawMean - projectedMean)}。在同一范围内加密刻度也找不回这部分。`
        : "按距离拆分能保住均值，分布的形状仍可能改变。奖励超过 2 时，最高那项才会越过 4。",
    };
  },
  decision: {
    use: "离散动作下想区分稳定得分与偶尔高分时，可在 DQN 上学习回报分布。原版仍按均值选动作。",
    tune: "先看折扣回报的范围和两端被截断的比例，再定 Vmin、Vmax。刻度数固定时，范围越宽，刻度越粗。",
    failure:
      "若目标概率之和小于 1，检查上下索引相等时是否丢了整笔概率。终止状态要把未来回报项置零。",
  },
  practice: {
    clue: "若边界仍是 4，所有落在刻度上的回报加权平均后能超过 4 吗？",
    see: 1,
    tasks: [
      {
        prompt: "让所有回报都落在 [0, 4] 内，r 最大能设到多少？",
        answer: 2,
        step: 1,
        hint: "看最右边的回报 r + 0.5 × 4。它不能超过 4，再增加一格试试。",
        why: "r = 2 时最右边刚好是 4。再加 0.25，这一项就会被截断。投影仍保留总概率 1。",
      },
      {
        prompt: "让投影后的均值比投影前恰好少 0.15。",
        answer: 2.5,
        step: 3,
        hint: "最右一项的概率是 0.3。想想它超出 4 多少，才会让均值少 0.15。",
        why: "只有最右项越界。它从 4.5 变成 4，均值少了 0.30 × 0.5 = 0.15。",
      },
    ],
  },
  check: {
    prompt:
      "r = 3 时，把 [0, 4] 内的刻度从 3 个加到 51 个，能恢复 4.1 的均值吗？",
    options: [
      "能，刻度足够密就可以",
      "不能，5 分仍被截到 4 分",
      "能，把概率再归一化即可",
    ],
    correct: 1,
    why: "均值不可能超过最大刻度。30% 的概率少算了 1 分，得到 4.1 − 0.3 = 3.8。要保留这笔回报，范围得覆盖 5。",
  },
};

const similarities = [0.8, 0.6, 0.4];
export function negativeWeights(tau: number) {
  // Subtract the positive logit everywhere, so its unnormalized weight is 1.
  const weights = similarities.map((s) => Math.exp((s - 0.9) / tau));
  const negativeTotal = sum(weights);
  return {
    weights,
    negativeTotal,
    shares: weights.map((w) => w / negativeTotal),
    gradients: weights.map((w) => w / ((1 + negativeTotal) * tau)),
  };
}

const contrastive: PaperCase = {
  id: "contrastive",
  name: "Contrastive Loss",
  year: "2021",
  question: "降低 Temperature 后，哪个负例更影响训练？",
  bio: "",
  ai: "contrastive-learning",
  keywords: [
    "对比学习",
    "温度",
    "InfoNCE",
    "Hard Negative",
    "False Negative",
    "负样本",
    "梯度",
    "相似度",
  ],
  source: {
    title: "Understanding the Behaviour of Contrastive Loss",
    url: "https://openaccess.thecvf.com/content/CVPR2021/papers/Wang_Understanding_the_Behaviour_of_Contrastive_Loss_CVPR_2021_paper.pdf#page=4",
    where: "Wang & Liu · §3.1–3.2 · Eq. 4–5 · Fig. 3",
    finding:
      "温度低时，负例间的梯度份额更集中在近邻。这里固定一组相似度，无法据此选出整个数据集的最佳温度。",
  },
  input:
    "同一张照片的两个裁剪相似度为 0.9。另三张照片与第一张裁剪的 Cosine Similarity 为 0.8、0.6、0.4。只计算这一个 anchor 的 InfoNCE。",
  control: {
    label: "Temperature τ",
    min: 0.05,
    max: 0.6,
    step: 0.05,
    initial: 0.2,
    hint: "从 0.10 降到 0.05，比较最难负例的梯度份额和梯度大小。它们会一起增大吗？",
  },
  presets: [
    { label: "τ = 0.10", value: 0.1 },
    { label: "τ = 0.05", value: 0.05 },
  ],
  run(tau) {
    const reference = negativeWeights(0.5);
    const { weights, negativeTotal, shares, gradients } = negativeWeights(tau);
    const pHard = weights[0] / (1 + negativeTotal);
    const warmer = negativeWeights(0.1);
    return {
      headline: `最相似的负例占负例梯度的 ${pct(shares[0])}`,
      metrics: [
        { label: "最难负例份额", value: pct(shares[0]) },
        { label: "该项梯度大小", value: fmt(gradients[0]) },
      ],
      plot: {
        title: "三个负例如何分摊相似度梯度",
        max: 100,
        unit: "%",
        legend: ["τ = 0.5 参照", `τ = ${fmt(tau)} 当前`],
        rows: similarities.map((s, i) => ({
          label: `相似度 ${s}`,
          a: percentValue(reference.shares[i]),
          b: percentValue(shares[i]),
        })),
      },
      steps: [
        {
          title: "找出最难区分的负例",
          body: "0.8 最接近正例。将三个相似度都减去正例分数，再除以温度。",
          math: `(0.8 − 0.9) ÷ ${fmt(tau)} ≈ ${fmt(-0.1 / tau)}`,
          row: 0,
        },
        {
          title: "算 Softmax 权重",
          body: "对上一步的结果取指数。正例权重为 1，下式列出三个负例的权重。",
          math: `exp((s − 0.9) / τ) ≈ ${vector(weights)}`,
        },
        {
          title: "计算梯度大小",
          body: "把正例也计入分母，求最难负例的概率 P。InfoNCE 对该负例相似度的导数为 P / τ。",
          math: `P ≈ ${fmt(weights[0])} / ${fmt(1 + negativeTotal)} ≈ ${fmt(pHard)}，P / τ ≈ ${fmt(gradients[0])}`,
          row: 0,
        },
        {
          title: "换成负例内部的份额",
          body: "用该项梯度除以三个负例梯度之和。公共因子抵消，只需比较负例权重。",
          math: `${fmt(weights[0])} / ${fmt(negativeTotal)} ≈ ${pct(shares[0])}`,
          row: 0,
        },
      ],
      explain:
        tau < 0.1
          ? `与 τ = 0.1 相比，最难负例的份额从 ${pct(warmer.shares[0])} 增至 ${pct(shares[0])}，梯度却从 ${fmt(warmer.gradients[0])} 降至 ${fmt(gradients[0])}。正例已经占去更多概率。`
          : `最难负例和次难负例只差 0.2，梯度之比却是 exp(0.2 / τ) ≈ ${fmt(weights[0] / weights[1], 2)}。再降温，相同的分差会放大这个比值。`,
    };
  },
  decision: {
    use: "能构造可靠的正例对，又希望模型区分外观相近的对象时，检查 Hard Negative 对训练的影响。",
    tune: "先归一化向量，固定 Batch Size 和增强策略，比较 τ = 0.05、0.1、0.2。用验证集检索结果选择温度。",
    failure:
      "最近邻被强行推远时，抽查高相似度负例是否其实是同一对象。先修正 False Negative，再试降温。",
  },
  practice: {
    clue: "看两种分母。只在负例内算出的占比，能告诉你包含正例的概率是多少吗？",
    see: 2,
    tasks: [
      {
        prompt: "让最难负例占负例梯度的 95% 以上。",
        answer: 0.05,
        step: 3,
        hint: "固定三个相似度。把 τ 减半，最高分和次高分的差距在指数里会怎样变化？",
        why: "当 τ = 0.05，第一项约占 98.17%。这里的分母只包括三个负例。",
      },
      {
        prompt: "在哪一格，最难负例的梯度大小超过 2.5？",
        answer: 0.1,
        step: 2,
        hint: "看 P / τ。降低 τ 时，分母缩小，正例也会挤走负例的概率。试着对照相邻两格。",
        why: "τ = 0.10 时约为 2.58。降到 0.05，份额更集中，绝对梯度却降到约 2.38。",
      },
    ],
  },
  check: {
    prompt: "最难负例占到负例梯度的 98%，可以断言什么？",
    options: [
      "它的 Softmax 概率是 98%",
      "本次更新的参数梯度一定很大",
      "其他两个负例合计约占 2%",
    ],
    correct: 2,
    why: "图中分母只含三个负例的相似度梯度。正例可能已得到大部分 Softmax 概率，所有负例的梯度都可能很小。",
  },
};

const distillation: PaperCase = {
  id: "distillation",
  name: "Cross Modal Distillation",
  year: "2016",
  question: "两种模态配错了，为什么训练误差还能降到零？",
  bio: "s08",
  ai: "distillation-pruning",
  keywords: [
    "跨模态蒸馏",
    "知识蒸馏",
    "配准",
    "错配",
    "Teacher",
    "Student",
    "Depth",
    "RGB",
    "H&E",
    "RNA",
    "Spatial",
  ],
  source: {
    title: "Cross Modal Distillation for Supervision Transfer",
    url: "https://openaccess.thecvf.com/content_cvpr_2016/papers/Gupta_Cross_Modal_Distillation_CVPR_2016_paper.pdf#page=3",
    where: "Gupta et al. · Fig. 1 · §3 Eq. 2 · §4",
    finding:
      "原文用配对的 RGB 与深度图或光流对齐中间特征。错配率实验是手算示例，H&E 与 RNA 仅作迁移类比。",
  },
  input:
    "同一深度图重复 20 次，Student 只能给出一个向量。正确 RGB 图的 Teacher 特征为 [1, 0]，错配图为 [0, 1]。两个数代表特征通道。",
  control: {
    label: "错配比例 q",
    min: 0,
    max: 100,
    step: 5,
    initial: 25,
    unit: "%",
    hint: "从错配一半调到全部错配，比较训练误差和按正确配对重算的误差。",
  },
  presets: [
    { label: "一半错配", value: 50 },
    { label: "全部错配", value: 100 },
  ],
  run(value) {
    const q = value / 100;
    const incorrect = Math.round(q * 20);
    const student = [1 - q, q];
    const cleanLoss = 2 * q ** 2;
    const wrongLoss = 2 * (1 - q) ** 2;
    const trainLoss = (1 - q) * cleanLoss + q * wrongLoss;
    return {
      headline:
        incorrect === 20
          ? "训练误差为零，两个特征通道却完全对调"
          : `20 对中有 ${incorrect} 对错配，Student 学到 ${vector(student)}`,
      metrics: [
        { label: "训练误差", value: fmt(trainLoss) },
        { label: "正确配对误差", value: fmt(cleanLoss) },
      ],
      plot: {
        title: "同一深度图的两个特征通道",
        max: 1,
        unit: "",
        legend: ["正确 Teacher", "拟合后 Student"],
        rows: student.map((x, i) => ({
          label: `通道 ${i + 1}`,
          a: i === 0 ? 1 : 0,
          b: Number(x.toFixed(2)),
        })),
      },
      steps: [
        {
          title: "固定 Teacher",
          body: "Teacher 从配对的 RGB 图提取特征。输入 Student 的深度图始终相同。",
          math: `${20 - incorrect} × [1, 0] + ${incorrect} × [0, 1]`,
        },
        {
          title: "按通道取平均",
          body: "把各通道差值平方后求和，再对 20 对取平均。使这个损失最小的固定输出就是目标均值。",
          math: `[${20 - incorrect}, ${incorrect}] / 20 = ${vector(student)}`,
          row: 1,
        },
        {
          title: "按训练配对打分",
          body: "分别算输出到正确、错误目标的平方距离，再按两类占比加权。",
          math: `${fmt(1 - q)} × ${fmt(cleanLoss)} + ${fmt(q)} × ${fmt(wrongLoss)} = ${fmt(trainLoss)}`,
        },
        {
          title: "只用正确目标复核",
          body: "推理时只给 Student 深度图。这里另外取正确 Teacher 特征做评分，检查错配带来的偏差。",
          math: `(${fmt(student[0])} − 1)² + (${fmt(student[1])} − 0)² = ${fmt(cleanLoss)}`,
          row: 0,
        },
      ],
      explain:
        q > 0.5
          ? "错配超过一半后，错误目标越来越一致，训练误差反而下降。用正确配对复核，才能看见偏差继续增大。"
          : q === 0
            ? "所有配对都给出同一正确目标，两种误差都是零。试试全部错配，观察哪一个读数还能区分两种情况。"
            : `第二通道从 0 偏到 ${fmt(q)}，第一通道也偏了同样多。两项平方相加，正确配对误差就是 2 × ${fmt(q)}²。`,
    };
  },
  decision: {
    use: "训练时有可靠配对，部署时只剩一种模态，可让可用模态做 Student。例如用配对 RNA 指导 H&E 图像表示。",
    tune: "先冻结 Teacher，用 Projection Head 对齐特征维度。原文选 pool5，新任务应比较不同层及不蒸馏的基线。",
    failure:
      "H&E 迁移时，核对区域配准、按患者拆分，并加入打乱配对的对照。仅凭 H&E 推断的信号仍需实测 RNA 验证。",
  },
  practice: {
    clue: "分清训练时能看到的模态和评估时可用的输入。把评估集 RNA 给模型会改变什么？",
    see: 3,
    tasks: [
      {
        prompt: "在哪个错配比例下，训练误差达到峰值 0.5？",
        answer: 50,
        step: 2,
        hint: "想想同一张图对应两种目标时，哪种混合最难同时满足。",
        why: "两类各占一半，平均目标为 [0.5, 0.5]。无论抽到哪一类，平方距离都是 0.5。",
      },
      {
        prompt: "让训练误差归零，但在正确配对上误差达到 2。",
        answer: 100,
        step: 3,
        hint: "训练目标全都一致时可能零误差。检查这个一致的目标究竟指向哪个通道。",
        why: "全部错配时 student 学到 [0, 1]。它能完美拟合错误目标，却与 [1, 0] 相差 1² + 1²。",
      },
    ],
  },
  check: {
    prompt: "目标是只用 H&E 推理。怎样评估训练时使用 RNA 是否有帮助？",
    options: [
      "在留出患者上只输入 H&E，与无蒸馏基线比较",
      "推理时把实测 RNA 拼回输入",
      "只比较训练集特征误差",
    ],
    correct: 0,
    why: "评估输入要符合部署条件。留出患者的实测 RNA 可以独立评分，不能作为 Student 输入。还可打乱训练配对，检验收益是否依赖正确配准。",
  },
};

const omiclip: PaperCase = {
  id: "omiclip",
  name: "OmiCLIP · Loki PredEx",
  year: "2025",
  bio: "sp08",
  ai: "clip",
  question: "检索结果从 A 换到 B，预测表达会突变吗？",
  keywords: [
    "OmiCLIP",
    "Loki Retrieve",
    "Loki PredEx",
    "H&E",
    "空间表达预测",
    "跨模态检索",
  ],
  source: {
    title:
      "A visual–omics foundation model to bridge histopathology with spatial transcriptomics",
    url: "https://doi.org/10.1038/s41592-025-02707-1",
    where: "Chen et al. · Fig. 1 · Methods, Eq. 1, 15–16",
    finding:
      "OmiCLIP 把 H&E 图块和同一 spot 表达量最高的 50 个基因名序列配对，通过双向 Contrastive Loss 学习共同的表示空间。Loki Retrieve 取最相似的参考，Loki PredEx 对训练库的表达做相似度加权平均。",
  },
  input:
    "新 spot 只有 H&E。训练库只有 A、B 两个参考，同一基因表达为 2 和 8。图像与参考 A 的 Cosine Similarity 固定为 0.60。试着改变与 B 的相似度。",
  control: {
    label: "与 B 的相似度",
    min: 0.2,
    max: 0.9,
    step: 0.05,
    initial: 0.5,
    hint: "先试并列，再往右移动一格。检索结果和预测值哪个跳得更快？",
  },
  presets: [
    { label: "两者并列", value: 0.6 },
    { label: "更像 B", value: 0.9 },
  ],
  run(x) {
    const w = Number(x.toFixed(2)),
      f = (n: number) => n.toFixed(2),
      total = 0.6 + w;
    const a = 0.6 / total,
      b = w / total,
      top = w === 0.6 ? "并列" : w > 0.6 ? "B" : "A",
      pred = 2 * a + 8 * b;
    const ratio = (n: number) => Number((100 * n).toFixed(2));
    return {
      headline:
        top === "并列"
          ? "两个参考各占一半，预测值正好居中"
          : `检索命中 ${top}，加权时另一个参考仍占 ${ratio(Math.min(a, b))}%`,
      metrics: [
        { label: "最相似的参考", value: top },
        { label: "预测表达", value: f(pred) },
      ],
      plot: {
        title: "相似度怎样变成预测权重",
        max: 100,
        unit: "%",
        legend: ["等权对照", "PredEx 权重"],
        rows: [
          { label: "参考 A", a: 50, b: ratio(a) },
          { label: "参考 B", a: 50, b: ratio(b) },
        ],
      },
      steps: [
        {
          title: "只用新图像来查询",
          body: "在同一个表示空间，把图像向量与参考库的 RNA 向量分别归一化。两向量点积就是 Cosine Similarity。",
          math: `s(A) = 0.60　s(B) = ${f(w)}`,
          row: 1,
        },
        {
          title: "先看检索结果",
          body: "Eq. 15 取相似度最高的参考。并列时，仅凭相似度不能唯一决定返回哪一个。",
          math: `argmax [0.60, ${f(w)}] → ${top}`,
          row: w === 0.6 ? undefined : w > 0.6 ? 1 : 0,
        },
        {
          title: "把相似度换成权重",
          body: "Eq. 16 除以所有参考的相似度总和。这里没有取指数，两项又都是正数，所以权重在 0 和 1 之间。",
          math: `B 的权重 = ${f(w)} ÷ ${f(total)} ≈ ${ratio(b)}%`,
          row: 1,
        },
        {
          title: "汇总同一个基因的信号",
          body: "对每个基因重复这一步。这里用未舍入的权重做计算。两条柱子表示参考对预测的权重，不代表组织里的细胞比例。",
          math: `(0.60 × 2 + ${f(w)} × 8) ÷ ${f(total)} ≈ ${f(pred)}`,
          row: 1,
        },
      ],
      explain:
        w === 0.6
          ? "检索并列时，加权预测仍有唯一结果。把相似度从 0.55 推到 0.65，最高分的参考会更换，预测表达只从 4.87 变为 5.12。"
          : `A 贡献 ${f(2 * a)}，B 贡献 ${f(8 * b)}。参考的权重与它对表达预测的贡献不同，因为 B 的参考表达是 A 的 4 倍。`,
    };
  },
  decision: {
    use: "有图像与 Spatial 表达配对的参考库，想给新 H&E 区域检索相似样本或估算表达时使用。预测结果需要独立实测数据验证。",
    tune: "先按患者划分训练库与验证集。比较全库加权、等权和最近邻基线。若尝试 Top-k 或 Softmax，单独报告改动和参数。",
    failure:
      "若原始相似度有负值或总和接近 0，权重可能超界或不稳定。先看分布、图像配准和参考覆盖，再判断是否需要换权重。",
  },
  practice: {
    clue: "把参考库与待预测 spot 分开。相似度检索和事后核对，分别需要哪些数据？",
    see: 0,
    tasks: [
      {
        prompt: "让预测表达等于两个参考值的中点 5。",
        answer: 0.6,
        step: 2,
        hint: "中点意味着两项权重各一半。A 的相似度固定在 0.60。",
        why: "两个相似度同为 0.60，权重各为 50%，得到 (2 + 8) / 2 = 5。",
      },
      {
        prompt: "让 B 拿到 60% 的预测权重。",
        answer: 0.9,
        step: 2,
        hint: "目标是 s(B) / (0.60 + s(B)) = 0.60。别把相似度直接当成百分比。",
        why: "0.90 / 1.50 = 60%。检索先选中 B，预测仍保留 A 的 40%，所以结果是 5.60。",
      },
    ],
  },
  check: {
    prompt: "新 spot 只提供 H&E。哪一种做法符合这个例子的验证条件？",
    options: [
      "把新 spot 的 RNA 放入参考库",
      "只用训练库加权，用新 spot 实测值独立评分",
      "把参考 B 的权重当作 B 类细胞占比",
    ],
    correct: 1,
    why: "查询只使用新图像，训练参考仍要保留 RNA。新 spot 的实测表达留给独立评价，不能参与近邻选择。",
  },
};
export const boundaryCounts = [0, 1, 0, 1, 1, 3, 2, 0, 1, 1, 1, 1];
const boundary: PaperCase = {
  id: "boundary",
  name: "Cyto R-CNN",
  year: "2024",
  ai: "segmentation-task-metrics",
  bio: "sp03",
  keywords: [
    "CytoNuke",
    "H&E",
    "whole-cell segmentation",
    "mask IoU",
    "cell boundary",
  ],
  question: "两个 nucleus 都找对了，whole-cell mask 也对吗？",
  source: {
    title: "Cyto R-CNN and CytoNuke Dataset",
    url: "https://arxiv.org/pdf/2401.15638v2#page=1",
    where: "Fig. 2 · 核候选框与两条 mask 分支",
    finding:
      "先从 nucleus 提出候选区域，再用两个分支分别估计核和完整细胞。放大候选框只限定搜索范围，真正的 cell mask 还要预测。这里固定实例匹配，只比较两张 mask 的 IoU。论文的 AP 还涉及检测排序与匹配。",
  },
  input:
    "两颗核位置固定，各占一列。12 列等高，参考边界在第 6 列后。竖实线是预测边界，黑框是核，圆点是同一基因的 transcript。",
  control: {
    label: "A 占左侧几列",
    min: 3,
    max: 9,
    step: 1,
    initial: 5,
    unit: " 列",
    hint: "固定第 5 列做对照，换到第 7 列。两个 IoU 谁变大？再去 Bio/CS 查同样的偏移是否带来同样的计数误差。",
  },
  presets: [
    { label: "参考边界", value: 6 },
    { label: "右移一列", value: 7 },
  ],
  run(cut) {
    const ia = Math.min(6, cut),
      ua = Math.max(6, cut),
      ib = 12 - ua,
      ub = 12 - ia;
    const score = (n: number, d: number) => +((100 * n) / d).toFixed(2);
    const a = score(ia, ua),
      b = score(ib, ub);
    const gap = Math.abs(cut - 6),
      mean = score((ia / ua + ib / ub) / 2, 1);
    return {
      headline: "两核 IoU 都是 100%，完整细胞平均 IoU 为 " + mean + "%",
      metrics: [
        { label: "Cell A · IoU", value: a + "%" },
        { label: "Cell B · IoU", value: b + "%" },
      ],
      plot: {
        title: "按实例比较重叠面积",
        max: 100,
        unit: "%",
        legend: ["Nucleus IoU", "Whole-cell IoU"],
        rows: [
          { label: "A", a: 100, b: a },
          { label: "B", a: 100, b: b },
        ],
      },
      steps: [
        {
          title: "先固定实例对应关系",
          body: "预测 A 与参考 A 都含左核。B 都含右核。让核的预测范围和参考完全重合，只改变外边界。",
          math: "核 A、B 各自的 IoU = 1 / 1 = 100%",
          row: 0,
        },
        {
          title: "A 的交集除以并集",
          body: "高度相同，可直接数列。左侧区间重合的列数取较小值，至少出现一次的列数取较大值。",
          math: "A　" + ia + " / " + ua + " ≈ " + a + "%",
          row: 0,
        },
        {
          title: "站到 B 的一侧重算",
          body:
            "B 从右边数。参考占 6 列，预测占 " +
            (12 - cut) +
            " 列。两边的分母未必相同。",
          math: "B　" + ib + " / " + ub + " ≈ " + b + "%",
          row: 1,
        },
        {
          title: "平均前先看每个实例",
          body: "两个细胞各占一票。若先把两个细胞合成前景，它始终覆盖全部 12 列，会漏掉内部边界误差。",
          math:
            "(" +
            ia +
            "/" +
            ua +
            " + " +
            ib +
            "/" +
            ub +
            ") / 2 ≈ " +
            mean +
            "%",
          row: 1,
        },
      ],
      explain: gap
        ? "边界偏了 " +
          gap +
          " 列。只报核或整块前景的分数都会看到 100%。这里的平均值也无法告诉你错分的区域里有多少 transcript。"
        : "两侧边界都与参考一致。左右各移一列，比一比平均分和移交的圆点数。",
    };
  },
  decision: {
    use: "关心 cell 形态或邻域时，分别报告 nucleus 和 whole-cell 实例指标。只有核标注时，可评价的直接对象就是核。",
    tune: "先固定同一分辨率与独立患者划分。比较核扩张基线及独立 mask 分支，按 cell 尺寸与拥挤度分层。",
    failure:
      "核分数高但完整细胞低，先检查候选区域有没有裁掉细胞质，再分开看漏检、合并、拆分和已匹配实例的边界误差。",
  },
  practice: {
    clue: "先想象删除图中的分隔线。整块前景会改变吗？哪种评价仍能看见这条线？",
    see: 3,
    tasks: [
      {
        prompt: "让 A 的 IoU 正好是 50%，同时保持核完全重合。",
        answer: 3,
        step: 1,
        hint: "让 A 缩小到参考的一半。此时并集仍包含参考的 6 列。",
        why: "A 只占 3 列。与参考重合 3 列，并集有 6 列，IoU 为 50%。核仍落在 A 内。",
      },
      {
        prompt: "让 B 的 IoU 是 83.33%，且低于 A。",
        answer: 7,
        step: 2,
        hint: "比较左右各偏一列。哪种偏移会令 B 只剩 5 列？",
        why: "右移一列，B 为 5/6，A 为 6/7。反方向移动会交换两个分数，平均值不变。",
      },
    ],
  },
  check: {
    prompt:
      "把相邻两颗核对应的 cell 合并为一块，前景 IoU 仍是 100%。下一项检查选什么？",
    options: [
      "只重算核中心间距",
      "分开匹配实例，检查合并及边界",
      "增大前景显示对比度",
    ],
    correct: 1,
    why: "语义前景只区分前景和背景。若要发现 merge，需要比较实例身份、漏配情况和各自的边界。",
  },
};
export const paperCases: PaperCase[] = [
  c51,
  contrastive,
  distillation,
  omiclip,
  boundary,
];
