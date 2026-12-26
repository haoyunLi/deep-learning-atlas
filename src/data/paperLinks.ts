// Keep the calculators and drawings out of the home page bundle.
export const paperLinks = [
  {
    id: "boundary",
    name: "Cyto R-CNN",
    lesson: "segmentation-task-metrics",
    terms: [
      "Cyto R-CNN",
      "CytoNuke",
      "whole-cell segmentation",
      "完整细胞分割",
      "细胞边界",
      "cell mask",
      "mask IoU",
    ],
  },
  {
    id: "boundary",
    name: "VitaminP",
    lesson: "mask-rcnn",
    terms: ["VitaminP", "跨模态分割", "mIF"],
    pair: true,
  },
  { id: "contrastive", name: "InfoNCE", lesson: "infonce", terms: ["InfoNCE"] },
  {
    id: "omiclip",
    name: "OmiCLIP",
    lesson: "clip",
    terms: [
      "OmiCLIP",
      "Loki PredEx",
      "Loki Retrieve",
      "Loki",
      "H&E",
      "空间表达预测",
      "跨模态检索",
      "跨模态检索示例",
    ],
  },
  {
    id: "omiclip",
    name: "RNA 错配",
    lesson: "clip",
    part: "pairing",
    terms: ["RNA 错配", "RNA 配对错误", "spot ID", "RNA mismatch"],
  },
  {
    id: "omiclip",
    name: "PathLUPI",
    lesson: "multiple-instance-learning",
    terms: ["PathLUPI", "PathLUPI 对齐", "特权信息", "Privileged Information"],
    pair: true,
  },
  {
    id: "c51",
    lesson: "rainbow-dqn",
    name: "C51",
    terms: [
      "C51",
      "Distributional RL",
      "分布强化学习",
      "回报分布",
      "Categorical DQN",
      "C51 投影",
      "回报分布投影",
    ],
  },
  {
    id: "contrastive",
    lesson: "contrastive-learning",
    name: "Contrastive Loss",
    terms: [
      "Contrastive Loss",
      "对比学习",
      "False Negative",
      "Hard Negative",
      "对比损失",
      "对比学习温度",
    ],
  },
  {
    id: "distillation",
    lesson: "distillation-pruning",
    name: "Cross Modal Distillation",
    terms: [
      "Cross Modal Distillation",
      "跨模态蒸馏",
      "模态错配",
      "知识蒸馏",
      "RGB",
      "RGB Depth",
    ],
  },
  {
    id: "c51",
    lesson: "decision-transformer",
    name: "Decision Transformer",
    terms: ["Decision Transformer", "Return to go", "RTG"],
    pair: true,
  },
  {
    id: "contrastive",
    lesson: "domain-shift",
    name: "SPATCH",
    terms: ["SPATCH", "共同基因", "跨平台比较"],
    pair: true,
  },
  {
    id: "distillation",
    lesson: "nested-group-validation",
    name: "HEST-1k",
    terms: ["HEST", "HEST-1k", "患者分组验证"],
    pair: true,
  },
  {
    id: "omiclip",
    name: "donor MAE",
    lesson: "nested-group-validation",
    part: "donor",
    terms: [
      "donor MAE",
      "spot MAE",
      "跨 donor 泛化",
      "供体等权",
      "按患者平均",
      "HEST MAE",
    ],
  },
];
export function paperHref(paper: (typeof paperLinks)[number], reading: string) {
  const params = new URLSearchParams({
    case: paper.id,
    from: paper.lesson,
    reading,
  });
  if (paper.part) params.set("part", paper.part);
  else if (paper.pair) params.set("part", "compare");
  return "#/papers?" + params;
}
