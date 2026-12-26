import { paperLinks } from "../data/paperLinks";
import type { Lesson } from "../data/lessons";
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
  "agent-evaluation": ["智能体评估", "Agent 评测"],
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
  "learning-rate-schedules": ["lr", "scheduler", "warmup", "学习率调度"],
  "gradient-clipping": ["clip grad", "梯度裁剪"],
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
  "language-model-evaluation": ["ppl", "perplexity", "困惑度"],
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
  "deep-ensembles": ["ensemble uncertainty", "集成不确定性"],
  "conformal-selective-prediction": ["conformal", "abstention", "ood", "拒答"],
  "causal-treatment-effects": [
    "dag",
    "propensity",
    "causal",
    "因果",
    "处理效应",
  ],
  "imitation-learning": ["behavior cloning", "dagger", "gail", "模仿学习"],
  "safe-rl-pomdp": ["pomdp", "safe rl", "cmdp", "安全强化学习"],
  quantization: ["ptq", "qat", "int8", "量化"],
  "distillation-pruning": ["knowledge distillation", "pruning", "蒸馏", "剪枝"],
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
export function matchesLesson(lesson: Lesson, query: string, extra = "") {
  const terms = query.trim().split(/\s+/).filter(Boolean).map(normalizeSearch);
  const fields = [
    lesson.id,
    lesson.title,
    lesson.englishTitle,
    lesson.summary,
    ...(searchAliases[lesson.id] || []),
    extra,
  ];
  const text = fields.join(" ").normalize("NFKC").toLowerCase();
  const haystack = normalizeSearch(text);
  return terms.every((term) => {
    if (abbreviations.has(term)) {
      return (
        new RegExp("(^|[^a-z0-9])" + term + "([^a-z0-9]|$)").test(text) ||
        fields.some((f) => normalizeSearch(f) === term)
      );
    }
    return haystack.includes(term);
  });
}

// Keep broad matches discoverable, but prefer names and whole words over
// incidental matches such as “GAT” inside “propagation”.
export function lessonSearchRank(lesson: Lesson, query: string) {
  const phrase = normalizeSearch(query);
  if (!phrase) return 0;

  const titles = [lesson.id, lesson.title, lesson.englishTitle];
  const aliases = searchAliases[lesson.id] ?? [];
  if (titles.some((title) => normalizeSearch(title) === phrase)) return 4;
  if (aliases.some((alias) => normalizeSearch(alias) === phrase)) return 3;

  const words = (value: string) =>
    value
      .normalize("NFKC")
      .toLowerCase()
      .match(/[a-z0-9]+/g) ?? [];
  const tokens = words(query);
  const containsWholeQuery = (fields: string[]) => {
    const indexed = new Set(fields.flatMap(words));
    return tokens.length > 0 && tokens.every((token) => indexed.has(token));
  };
  if (containsWholeQuery([...titles, ...aliases])) return 2;
  if (containsWholeQuery([lesson.summary])) return 1;
  return 0;
}
