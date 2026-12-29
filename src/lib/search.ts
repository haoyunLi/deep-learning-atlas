import { paperLinks } from "../data/paperLinks";
import { glossaryEntries } from "../data/glossary";
import { lessons, type Lesson } from "../data/lessons";
export const instanceTerms = [
  "Panoptic Quality",
  "PQ",
  "Foreground Dice",
  "Dice",
  "实例分割",
  "instance segmentation",
  "过分割",
  "欠分割",
  "oversegmentation",
  "undersegmentation",
  "分割评估",
  "分割指标",
  "分割 Dice",
  "分割 IoU",
  "实例匹配",
  "合并与拆分",
  "细胞分割评估",
];
export const coverageTerms = [
  "Risk–Coverage",
  "Selective Risk",
  "拒答阈值",
  "拒答率",
  "边界覆盖率",
  "风险覆盖率",
];
// The finite-sample practice supports five recorded trials.
const trialKeywords = [
  "pass@k",
  "pass^k",
  "pass at k",
  "pass hat k",
  ...[1, 2, 3, 4, 5].flatMap((k) => [
    "pass@" + k,
    "pass^" + k,
    "pass" + k,
    "pass at " + k,
    "pass hat " + k,
  ]),
];
export function trialCountForQuery(query: string) {
  const match = /^pass(?:@|\^|at|hat)?([1-5])$/.exec(normalizeSearch(query));
  return match ? Number(match[1]) : undefined;
}
export const searchAliases: Record<string, string[]> = {
  "learning-paradigms": [
    "ai",
    "ml",
    "artificial intelligence",
    "machine learning",
    "人工智能",
    "机器学习",
    "学习范式",
  ],
  "agent-workflows": ["agent", "agents", "智能体", "工作流"],
  "model-context-protocol": ["mcp", "协议"],
  "planning-search-astar": ["a star", "astar", "a*", "搜索", "规划"],
  "camera-image-formation": ["cv", "computer vision", "计算机视觉", "相机"],
  "document-ai-ocr": ["ocr", "文档", "文字识别"],
  "nerf-gaussian-splatting": ["nerf", "3dgs", "3d gaussian", "三维重建"],
  "manifold-embeddings": ["umap", "tsne", "t-sne", "降维"],
  cnn: ["卷积", "卷积网络", "卷积神经网络"],
  "zero-shot-learning": ["零样本", "零样本学习", "零样本推理"],
  "few-shot-learning": ["小样本", "少样本", "小样本学习", "少样本学习"],
  "attention-heads": ["多头注意力", "注意力头"],
  "prediction-heads": ["预测头", "分类头", "任务头"],
  "cohort-design": ["队列", "队列设计", "数据泄漏", "数据泄露"],
  regularization: [
    "过拟合",
    "欠拟合",
    "正则化",
    "overfitting",
    "underfitting",
    "weight decay",
  ],
  "loss-functions": ["损失函数", "损失", "目标函数", "交叉熵"],
  "random-forest": ["随机森林", "rf"],
  pca: ["主成分", "主成分分析"],
  svm: ["支持向量机"],
  "k-means": ["聚类", "k 均值"],
  "gradient-descent": ["sgd", "随机梯度下降"],
  "expectation-maximization": ["em", "期望最大化"],
  "count-mixture-background": [
    "count mixture",
    "spatial deconvolution",
    "空间去卷积",
    "去卷积",
    "反卷积",
  ],
  "domain-shift": ["Simpson", "辛普森悖论", "分布偏移", "分组反转"],
  gcn: ["图卷积", "图卷积网络"],
  gnn: ["图神经网络", "图网络"],
  "bio-gcn-propagation": ["空间图卷积", "空间 GCN", "空间 图网络", "过平滑"],
  "bio-gat-attention": ["空间图注意力", "空间 GAT"],
  "structured-assignment-inference": [
    "联合归属",
    "归属不确定性",
    "assignment uncertainty",
  ],
  "spatial-assignment": [
    "bin-to-cell",
    "空间分配",
    "单细胞分配",
    "细胞分配",
    "空间转录组",
    "spatial transcriptomics",
    "bin 归属",
  ],
  "bio-graph-construction": ["空间建图", "空间图", "空间近邻"],
  "em-objective-diagnostics": ["EM 收敛", "EM 排错"],
  "regulon-tf-activity": ["TF", "转录因子", "转录因子活性", "regulon"],
  "motif-pwm-scoring": ["TF motif", "转录因子结合", "基序"],
  "ligand-receptor-inference": ["LR", "配体受体", "细胞通讯"],
  scvi: ["单细胞", "单细胞转录组", "scRNA", "scRNA-seq", "single-cell"],
  "agent-evaluation": [
    "智能体评估",
    "智能体评测",
    "Agent 评测",
    ...trialKeywords,
  ],
  attention: [
    "注意力机制",
    "自注意力",
    "自注意力机制",
    "self attention",
    "QKV",
  ],
  gat: ["图注意力", "图注意力网络"],
  "contrastive-learning": ["contrastive learning", "对比学习"],
  "reinforcement-learning": ["rl", "强化学习"],
  "batch-normalization": ["bn", "batchnorm", "批归一化"],
  "layer-normalization": ["ln", "layernorm", "层归一化", "rmsnorm"],
  "mixed-precision": ["amp", "fp16", "bf16", "混合精度"],
  "learning-rate-schedules": [
    "lr",
    "scheduler",
    "warmup",
    "学习率调度",
    "learning rate",
    "学习率",
  ],
  "gradient-clipping": ["clip grad", "梯度裁剪"],
  "linear-regression-ols": [
    "回归",
    "线性回归",
    "regression",
    "普通最小二乘",
    "OLS",
  ],
  "logistic-regression": ["逻辑回归", "logistic"],
  "gaussian-mixture-model": ["gmm", "高斯混合"],
  "reward-model": ["rm", "奖励模型"],
  "gpt-language-model": ["lm", "llm", "语言模型", "大语言模型", "大模型"],
  "retrieval-augmented-generation": ["rag", "检索增强"],
  "grouped-query-attention": ["gqa", "mqa", "mha"],
  "kv-cache": ["kvcache", "kv", "键值缓存"],
  "autoregressive-inference": ["prefill", "decode", "ttft", "解码"],
  tokenization: ["tokenizer", "bpe", "分词"],
  "positional-encoding": ["rope", "位置编码"],
  "language-model-evaluation": [
    "ppl", "perplexity", "困惑度", "语言模型评估", "Teacher Forcing",
    "计分掩码", "Loss Mask", "ignore_index", "每词元损失",
  ],
  "off-policy-evaluation": ["ope", "ips", "dr", "离策略评估"],
  "flow-matching": ["cfm", "流匹配"],
  "latent-diffusion": ["ldm", "潜扩散"],
  "time-series-forecasting": ["forecast", "时间序列", "预测"],
  knn: ["k nearest neighbors", "近邻", "最近邻"],
  unet: ["u net"],
  nnunet: ["nn u net"],
  bert: ["burt"],
  resnet: ["残差", "residual"],
  graphsage: ["graph sage"],
  "state-space-models": ["ssm", "s4", "状态空间模型"],
  mamba: ["selective ssm", "selective scan", "选择性状态空间"],
  rwkv: ["receptance weighted key value", "循环语言模型"],
  "faster-rcnn-yolo": ["faster rcnn", "yolo", "目标检测", "object detection"],
  "segment-anything": ["sam", "segment anything", "提示分割"],
  "vision-language-models": [
    "vlm",
    "cross attention",
    "多模态",
    "视觉语言模型",
  ],
  "ctc-wav2vec": ["ctc", "wav2vec", "asr", "语音识别"],
  whisper: ["speech to text", "语音转录"],
  "matrix-factorization": ["mf", "协同过滤", "推荐"],
  "two-tower-retrieval": ["two tower", "dual encoder", "双塔", "召回"],
  "learning-to-rank": ["ltr", "lambdamart", "排序"],
  "survival-analysis": ["kaplan meier", "cox", "deepsurv", "生存分析"],
  "deep-ensembles": [
    "deep ensemble", "ensemble uncertainty", "集成不确定性", "深度集成",
    "模型分歧", "成员分歧", "预测熵", "predictive entropy", "mutual information", "互信息",
  ],
  "conformal-selective-prediction": [
    "conformal", "split conformal", "conformal prediction", "保形预测", "共形预测",
    "预测集", "预测集合", "非一致性分数", "不符合度", "nonconformity", "miscoverage",
    "可交换性", "exchangeability", "边际覆盖率", "marginal coverage",
    "abstention",
    "ood",
    "拒答",
    ...coverageTerms,
  ],
  "causal-treatment-effects": [
    "dag",
    "propensity",
    "causal",
    "因果",
    "处理效应",
  ],
  "imitation-learning": ["behavior cloning", "dagger", "gail", "模仿学习"],
  "safe-rl-pomdp": ["pomdp", "safe rl", "cmdp", "安全强化学习"],
  quantization: [
    "ptq", "qat", "int8", "int4", "量化", "低比特", "反量化", "权重量化",
    "量化感知训练", "训练后量化", "dequantization", "零点", "zero-point",
    "fake quantization", "smoothquant", "quantization aware training",
  ],
  "distillation-pruning": ["knowledge distillation", "pruning", "蒸馏", "剪枝", "软标签", "软目标", "soft target", "结构化剪枝", "蒸馏温度"],
  "model-serving-monitoring": ["serving", "onnx", "monitoring", "部署", "监控"],
  "meta-learning-maml": [
    "meta learning",
    "metalearning",
    "mataleaning",
    "maml",
    "元学习",
  ],
  "episodic-meta-learning": [
    "episode",
    "n way k shot",
    "support query",
    "任务回合",
  ],
  "fomaml-reptile": ["fomaml", "first order maml", "reptile", "一阶元学习"],
  "matching-networks": ["matching net", "one shot matching", "匹配网络"],
  "relation-networks": ["relation net", "learned metric", "关系网络"],
  "siamese-triplet": ["siamese", "twin network", "triplet", "孪生网络"],
  "meta-sgd-anil": ["meta sgd", "anil", "almost no inner loop"],
  "learned-optimizers": [
    "learning to optimize",
    "optimizer network",
    "学习优化器",
  ],
  "hypernetworks-meta-gradients": [
    "hypernetwork",
    "hypergradient",
    "meta gradient",
    "超网络",
  ],
  "memory-augmented-meta-learning": [
    "mann",
    "external memory",
    "memory meta learning",
  ],
  "meta-reinforcement-learning": ["meta rl", "rl2", "rl squared", "元强化学习"],
  "cross-domain-few-shot": ["cdfsl", "cross domain", "跨域少样本"],
  "transfer-learning-strategies": [
    "fine tuning",
    "gradual unfreezing",
    "迁移学习",
  ],
  "domain-adaptation-dann": ["dann", "grl", "gradient reversal", "领域适配"],
  "domain-generalization-irm": ["irm", "invariant risk", "领域泛化"],
  "continual-learning": [
    "ewc",
    "lwf",
    "gem",
    "catastrophic forgetting",
    "持续学习",
  ],
  "active-learning": ["bald", "acquisition", "主动学习"],
  "multi-task-learning": ["mtl", "multitask", "多任务"],
  "automl-hpo-nas": ["automl", "hpo", "nas", "darts", "超参数搜索"],
  "curriculum-self-paced": ["curriculum", "self paced", "课程学习"],
  "federated-learning": ["fedavg", "federated", "client drift", "联邦学习"],
  "test-time-adaptation": ["tta", "tent", "test time", "测试时适配"],
  "semi-supervised-self-training": [
    "fixmatch",
    "pseudo label",
    "self training",
    "半监督",
  ],
  "online-learning-drift": [
    "online learning",
    "concept drift",
    "prequential",
    "在线学习",
  ],
};
// Phrases students use when looking for a symptom, a data type or a paper.
// Keep them separate from the displayed terminology.
const studyQuestions: Record<string, string[]> = {
  "count-likelihoods": [
    "负二项",
    "负二项分布",
    "NB 分布",
    "NB2",
    "RNA 计数",
    "基因表达计数",
    "过度离散",
    "过离散",
  ],
  "pseudobulk-hierarchy": [
    "单细胞差异表达",
    "伪批量",
    "donor 伪重复",
    "单细胞重复",
  ],
  "bio-gcn-propagation": [
    "空间图卷积",
    "跨界传播",
    "跨边界",
    "边界泄漏",
    "空间图过平滑",
  ],
  "bio-graph-construction": ["GNN 空间", "空间 GNN", "空间邻居", "建图半径"],
  "spatial-assignment": [
    "EM 归属",
    "单细胞 EM",
    "bin-to-cell assignment",
    "Bin2cell",
    "ENACT",
    "bin 分配",
    "分配",
    "归属",
    "空间分割",
    "SC09",
  ],
  "spatial-mdp-design": ["RL bin", "RL 归属", "空间强化学习", "bin-to-cell RL"],
  "structured-assignment-inference": ["分配不确定性", "分配概率"],
  "ligand-receptor-inference": ["CellPhoneDB"],
  "meta-learning-maml": [
    "元学习",
    "meta learning 小样本",
    "元学习 小样本",
    "metalearning",
    "metalearning maml",
    "mataleaning",
  ],
  "agent-workflows": ["AI agent", "AI 智能体", "AI agents", "Agent 工作流"],
  "tool-calling-contracts": [
    "agent tool",
    "agent 工具调用",
    "工具调用",
    "function calling",
  ],
  transformer: ["transformer 注意力", "transformer attention"],
  knn: ["K 最近邻", "k 近邻", "k 近邻算法", "KNN 分类"],
  "gradient-clipping": [
    "梯度爆炸",
    "梯度过大",
    "exploding gradients",
    "训练不稳定",
  ],
  backpropagation: ["梯度消失", "梯度传播", "vanishing gradients"],
  "gradient-descent": [
    "loss 不降",
    "loss 不下降",
    "损失不降",
    "学不动",
    "不收敛",
  ],
  "mixed-precision": ["NaN", "梯度溢出", "训练 NaN"],
  regularization: ["验证差", "训练好 验证差", "过拟合怎么办", "防止过拟合"],
  "class-imbalance": [
    "数据不平衡",
    "类别不均衡",
    "样本不平衡",
    "正负样本不平衡",
  ],
  "segmentation-task-metrics": ["Cellpose", ...instanceTerms],
  "model-evaluation": ["训练误差", "测试集", "验证集", "模型评估"],
  "retrieval-augmented-generation": [
    "检索增强生成",
    "RAG 评估",
    "RAG 检索",
    "RAG 评价",
  ],
  "domain-shift": ["线上变差", "分布漂移", "数据漂移"],
  "distillation-pruning": ["配对 蒸馏", "跨模态 蒸馏", "RNA 蒸馏"],
  scvi: ["单细胞基因表达", "单细胞 VAE", "scRNA VAE"],
  "bayes-decision-thresholds": ["分类阈值", "调整阈值", "决策阈值"],
  "nested-group-validation": [
    "按患者划分",
    "按 donor 划分",
    "患者泄漏",
    "按病人分组",
  ],
};
for (const [id, names] of Object.entries(studyQuestions))
  searchAliases[id] = [...new Set([...(searchAliases[id] ?? []), ...names])];
for (const paper of paperLinks) {
  searchAliases[paper.lesson] = [
    ...new Set([...(searchAliases[paper.lesson] ?? []), ...paper.terms]),
  ];
}
export function normalizeSearch(value: string) {
  return value
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[\s_\-–—/]+/g, "");
}
// Short names must not silently match letters inside longer words (GAT in propagation).
// Other short strings still support prefix search while a learner is typing.
const abbreviations = new Set([
  "nb",
  "nan",
  "gat",
  "ppo",
  "llm",
  "rl",
  "em",
  "tf",
  "ml",
  "cv",
  "ai",
  "dpo",
  "cnn",
  "gnn",
  "rnn",
  "gcn",
  "gqa",
  "gpt",
  "vae",
  "gan",
  "svm",
  "vit",
  "sft",
  "dqn",
  "mse",
  "rlm",
  "rf",
  "rag",
  "sql",
  "asr",
  "rm",
  "lm",
  "kv",
  "ann",
  "mlp",
  "knn",
  "ocr",
  "td",
  "mae",
  "rna",
  ...Object.values(searchAliases)
    .flat()
    .filter((v) => /^[a-z]{2,3}$/.test(v)),
]);
// Keep the course number in sync with the unfiltered catalogue even in A–Z order.
const lessonNumbers = new Map(lessons.map((lesson, i) => [lesson.id, i + 1]));
const termsByLesson = new Map<string, string[]>();
for (const term of glossaryEntries) {
  for (const id of term.lessonIds) {
    const names = termsByLesson.get(id) ?? [];
    names.push(term.english, term.chinese, ...term.aliases);
    termsByLesson.set(id, names);
  }
}
function asNumber(query: string) {
  const m = query
    .normalize("NFKC")
    .trim()
    .match(/^(?:(?:第|#|lesson)\s*)?(\d{1,3})(?:\s*(?:节课?|课))?$/i);
  if (!m) return 0;
  const n = Number(m[1]);
  return n > 0 && n <= lessons.length ? n : 0;
}
const index = new WeakMap<Lesson, ReturnType<typeof indexRow>>();
function indexRow(lesson: Lesson) {
  const titles = [lesson.id, lesson.title, lesson.englishTitle];
  const aliases = searchAliases[lesson.id] || [];
  const glossary = termsByLesson.get(lesson.id) || [];
  const names = [...titles, ...aliases];
  const fields = [...names, lesson.summary, ...glossary];
  const tokens = (text: string) =>
    text
      .normalize("NFKC")
      .toLowerCase()
      .match(/[a-z0-9]+/g) ?? [];
  const compact = fields.map(normalizeSearch);
  return {
    compact,
    exact: new Set(compact),
    titles: new Set(titles.map(normalizeSearch)),
    aliases: new Set(aliases.map(normalizeSearch)),
    glossary: new Set(glossary.map(normalizeSearch)),
    names: new Set(names.flatMap(tokens)),
    summary: new Set(tokens(lesson.summary)),
    words: new Set(fields.flatMap(tokens)),
  };
}
function row(lesson: Lesson) {
  const data = index.get(lesson);
  if (data) return data;
  const fresh = indexRow(lesson);
  index.set(lesson, fresh);
  return fresh;
}
export function matchesLesson(lesson: Lesson, query: string, extra = "") {
  if (!query.trim()) return true;
  const number = asNumber(query);
  if (number) return lessonNumbers.get(lesson.id) === number;
  const r = row(lesson);
  if (r.exact.has(normalizeSearch(query))) return true;
  const parts = query.trim().split(/\s+/).map(normalizeSearch).filter(Boolean);
  if (!parts.length) return false;
  return parts.every((term) => {
    if (abbreviations.has(term)) {
      return (
        r.words.has(term) ||
        r.exact.has(term) ||
        Boolean(
          extra &&
          new RegExp("(^|[^a-z0-9])" + term + "([^a-z0-9]|$)").test(
            extra.normalize("NFKC").toLowerCase(),
          ),
        )
      );
    }
    return (
      r.compact.some((f) => f.includes(term)) ||
      !!(extra && normalizeSearch(extra).includes(term))
    );
  });
}
export function lessonSearchRank(lesson: Lesson, query: string) {
  const phrase = normalizeSearch(query);
  if (!phrase) return 0;
  const r = row(lesson);
  if (r.titles.has(phrase)) return 4;
  if (r.aliases.has(phrase)) return 3;
  if (r.glossary.has(phrase)) return 2.5;
  const tokens =
    query
      .normalize("NFKC")
      .toLowerCase()
      .match(/[a-z0-9]+/g) ?? [];
  const whole = (fields: Set<string>) =>
    tokens.length > 0 && tokens.every((t) => fields.has(t));
  if (whole(r.names)) return 2;
  return whole(r.summary) ? 1 : 0;
}
