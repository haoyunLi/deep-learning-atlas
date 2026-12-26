import type {
  ShapeDefinition,
  ShapeField,
  ShapeStage,
  StudioDimensions,
} from "./types";

export function fieldIssue(field: ShapeField, value: number) {
  if (
    !Number.isInteger(value) ||
    value < field.min ||
    value > field.max ||
    (value - field.min) % field.step
  ) {
    return field.step === 1
      ? `请输入 ${field.min}–${field.max} 的整数`
      : `请输入 ${field.min}–${field.max} 的整数，步长为 ${field.step}`;
  }
}

export function firstFieldIssue(
  definition: ShapeDefinition,
  values: StudioDimensions,
) {
  for (const field of definition.fields) {
    const issue = fieldIssue(field, values[field.key]);
    if (issue) return `${field.label} · ${issue}`;
  }
}

// Only explicit Break and Repair actions may replace a value. Never evaluate
// dimensions that differ from the user's input while they are still typing.
function boundedInput(definition: ShapeDefinition, values: StudioDimensions) {
  return Object.fromEntries(
    definition.fields.map(({ key, min, max, step }) => {
      const value = Number.isFinite(values[key])
        ? values[key]
        : definition.defaults[key];
      const snapped = min + step * Math.round((value - min) / step);
      return [key, Math.min(max, Math.max(min, snapped))];
    }),
  );
}

function withInputChecks(definition: ShapeDefinition): ShapeDefinition {
  const template = definition.stages(definition.defaults);
  return {
    ...definition,
    makeError: (values) =>
      definition.makeError(boundedInput(definition, values)),
    repair: (values) => definition.repair(boundedInput(definition, values)),
    stages(values) {
      const issue = firstFieldIssue(definition, values);
      if (!issue) return definition.stages(values);
      return template.map(({ id, label, commonErrors }) => ({
        id,
        label,
        commonErrors,
        operation: "等待输入",
        input: "—",
        output: "暂停计算",
        why: "请先修正标出的尺寸，或点击自动修复。",
        parameters: "—",
        error: issue,
      }));
    },
  };
}

function stage(
  id: string,
  label: string,
  operation: string,
  input: string,
  output: string,
  why: string,
  parameters: string,
  commonErrors: string[],
  error?: string,
): ShapeStage {
  return {
    id,
    label,
    operation,
    input,
    output,
    why,
    parameters,
    commonErrors,
    error,
  };
}

const cnn: ShapeDefinition = {
  id: "cnn",
  label: "卷积网络",
  english: "CNN",
  defaults: { B: 2, Cin: 3, H: 32, W: 32, Cout: 16, K: 3, S: 1, P: 1 },
  fields: [
    { key: "B", label: "Batch B", min: 1, max: 16, step: 1 },
    { key: "Cin", label: "输入通道 Cin", min: 1, max: 64, step: 1 },
    { key: "H", label: "高度 H", min: 4, max: 256, step: 1 },
    { key: "W", label: "宽度 W", min: 4, max: 256, step: 1 },
    { key: "Cout", label: "输出通道 Cout", min: 1, max: 128, step: 1 },
    { key: "K", label: "卷积核 K", min: 1, max: 11, step: 1 },
    { key: "S", label: "步幅 S", min: 1, max: 4, step: 1 },
    { key: "P", label: "填充 P", min: 0, max: 6, step: 1 },
  ],
  makeError: (values) => ({
    ...values,
    H: Math.min(10, values.H),
    K: 11,
    P: 0,
  }),
  repair: (values) => ({
    ...values,
    K: Math.min(values.K, values.H + 2 * values.P, values.W + 2 * values.P),
  }),
  stages: ({ B, Cin, H, W, Cout, K, S, P }) => {
    const hRaw = (H + 2 * P - K) / S + 1;
    const wRaw = (W + 2 * P - K) / S + 1;
    const Hout = Math.floor(hRaw);
    const Wout = Math.floor(wRaw);
    const valid = Hout >= 1 && Wout >= 1;
    const error = valid
      ? undefined
      : `卷积核 K=${K} 放不进补零后的 ${H + 2 * P} × ${W + 2 * P} 输入。减小 K 或增加 P。`;
    return [
      stage(
        "input",
        "图像批次",
        "读取 NCHW 张量",
        `pixels: [${B},${Cin},${H},${W}]`,
        `x: [${B},${Cin},${H},${W}]`,
        "通道轴决定每个卷积核的深度。",
        "0",
        ["把 NHWC 输入直接交给 NCHW 模型。"],
      ),
      stage(
        "padding",
        "边界扩展",
        `四周补 ${P} 个像素`,
        `[${B},${Cin},${H},${W}]`,
        `[${B},${Cin},${H + 2 * P},${W + 2 * P}]`,
        "padding 控制边界信息和输出分辨率。",
        "0",
        ["训练与部署的 padding 规则不一致。"],
      ),
      stage(
        "convolution",
        "滑窗卷积",
        `K=${K}, S=${S}`,
        `[${B},${Cin},${H + 2 * P},${W + 2 * P}]`,
        valid ? `[${B},${Cout},${Hout},${Wout}]` : "无法构造合法输出",
        "每个输出位置聚合 Cin×K×K 个输入。dilation 为 1 时，输出高度为 ⌊(H+2P−K)/S⌋+1，宽度同理。",
        `${Cout * Cin * K * K + Cout} parameters`,
        [
          "stride 走不满最后一个窗口时，误用四舍五入。",
          "把 Cout 与空间尺寸混淆。",
        ],
        error,
      ),
      stage(
        "head",
        "读出",
        "Global average pool",
        valid ? `[${B},${Cout},${Hout},${Wout}]` : "上游错误",
        valid ? `[${B},${Cout}]` : "无法读出",
        "池化去掉空间轴，保留每个通道的总体响应。",
        "0",
        ["分类任务中直接 flatten 巨大特征图导致参数暴涨。"],
        error ? "先修复卷积输出尺寸。" : undefined,
      ),
    ];
  },
};

const rnn: ShapeDefinition = {
  id: "rnn",
  label: "循环网络",
  english: "RNN / GRU / LSTM",
  defaults: { B: 3, T: 12, D: 32, H: 64, L: 10 },
  fields: [
    { key: "B", label: "Batch B", min: 1, max: 16, step: 1 },
    { key: "T", label: "Padding 长度 T", min: 1, max: 128, step: 1 },
    { key: "D", label: "输入宽度 D", min: 1, max: 256, step: 1 },
    { key: "H", label: "Hidden H", min: 1, max: 512, step: 1 },
    { key: "L", label: "真实长度 L", min: 1, max: 128, step: 1 },
  ],
  makeError: (values) => {
    const T = Math.min(values.T, 127);
    return { ...values, T, L: T + 1 };
  },
  repair: (values) => ({ ...values, T: Math.max(values.L, values.T) }),
  stages: ({ B, T, D, H, L }) => {
    const error =
      L > T
        ? `真实长度 L=${L} 超过序列轴 T=${T}。修复会加长 T，保留真实 token。`
        : undefined;
    return [
      stage(
        "input",
        "序列批次",
        "batch first 输入",
        `tokens: [${B},${T}]`,
        `x: [${B},${T},${D}]`,
        "每个 token 映射为 D 维向量。",
        "词表大小 × D",
        ["API 期待 [T,B,D] 时未 transpose。"],
      ),
      stage(
        "pack",
        "有效长度",
        "去掉 padding 计算",
        `[${B},${T},${D}], lengths: [${B}]`,
        error ? "无效 packed sequence" : `packed: ΣLᵢ × ${D}`,
        "padding 不应改变 hidden state 或 loss。",
        "0",
        [
          "lengths 留在 GPU，而 API 要求 CPU。",
          "排序要求与 enforce_sorted 设置不一致。",
        ],
        error,
      ),
      stage(
        "recurrent",
        "循环更新",
        "hₜ=f(xₜ,hₜ₋₁)",
        error ? "上游错误" : `packed: ΣLᵢ × ${D}`,
        error ? "无法计算" : `states: [${B},${T},${H}]`,
        "hidden state 把过去压缩为固定宽度状态。",
        `${3 * (D * H + H * H + 2 * H)} parameters · 单层单向 GRU，含两组 bias`,
        ["误把最后一个 padding 位置当作最后状态。", "长序列未做梯度裁剪。"],
        error ? "先修复长度张量。" : undefined,
      ),
      stage(
        "head",
        "逐 token 读出",
        "Linear(H→K)",
        error ? "上游错误" : `[${B},${T},${H}]`,
        error ? "无法读出" : `[${B},${T},K]`,
        "序列标注保留时间轴；序列分类则选择有效末状态或池化。",
        "H×K+K",
        ["任务是序列分类却对每个 padding token 计算 loss。"],
        error ? "先修复长度张量。" : undefined,
      ),
    ];
  },
};

const attention: ShapeDefinition = {
  id: "attention",
  label: "多头注意力",
  english: "Multi-head attention",
  defaults: { B: 2, T: 16, D: 64, H: 8, Dh: 8 },
  fields: [
    { key: "B", label: "Batch B", min: 1, max: 16, step: 1 },
    { key: "T", label: "Tokens T", min: 1, max: 256, step: 1 },
    { key: "D", label: "模型宽度 D", min: 8, max: 512, step: 8 },
    { key: "H", label: "Heads H", min: 1, max: 32, step: 1 },
    { key: "Dh", label: "Head 宽度 Dh", min: 1, max: 128, step: 1 },
  ],
  makeError: (values) => ({
    ...values,
    Dh:
      values.H * values.Dh !== values.D
        ? values.Dh
        : values.Dh === 128
          ? 127
          : values.Dh + 1,
  }),
  repair: (values) => {
    // Keep D fixed and minimize the change to H. H=8 is always feasible on
    // this model's 8..512 (step 8) grid. Resolve ties toward fewer heads.
    const { D, H } = values;
    let best = 8;
    for (let heads = 1; heads <= 32; heads++) {
      if (D % heads || D / heads > 128) continue;
      const delta = Math.abs(heads - H) - Math.abs(best - H);
      if (delta < 0 || (delta === 0 && heads < best)) best = heads;
    }
    return { ...values, H: best, Dh: D / best };
  },
  stages: ({ B, T, D, H, Dh }) => {
    const error =
      D !== H * Dh
        ? `D 必须等于 H × Dh。当前 ${D} ≠ ${H} × ${Dh} = ${H * Dh}。修复时保留 D，优先选最接近的可行 H。`
        : undefined;
    return [
      stage(
        "projection",
        "Q/K/V 投影",
        "3 × Linear(D→D)",
        `x: [${B},${T},${D}]`,
        `q,k,v: [${B},${T},${D}]`,
        "三种表示共享输入，但学习不同角色。",
        `${3 * (D * D + D)} parameters`,
        ["把 qkv 合并投影切在错误轴上。"],
      ),
      stage(
        "split",
        "拆分 heads",
        "reshape + transpose",
        `[${B},${T},${D}]`,
        error ? "无法 reshape" : `[${B},${H},${T},${Dh}]`,
        "每个 head 独立在 Dh 维空间比较 token。",
        "0",
        ["reshape 前后元素总数不同。", "忘记把 H 轴移到 T 前面。"],
        error,
      ),
      stage(
        "scores",
        "注意力分数",
        "QKᵀ / √Dh",
        error ? "上游错误" : `[${B},${H},${T},${Dh}] × [${B},${H},${Dh},${T}]`,
        error ? "无法计算" : `[${B},${H},${T},${T}]`,
        "每个 query 对所有 key 产生一个分数。",
        `约 ${2 * B * H * T * T * Dh} FLOPs`,
        ["除以 √D 而不是 √Dh。", "矩阵转置落在 batch 或 head 轴。"],
        error ? "先让 D=H×Dh。" : undefined,
      ),
      stage(
        "merge",
        "聚合并合并",
        "softmax(scores)V",
        error ? "上游错误" : `[${B},${H},${T},${T}] × [${B},${H},${T},${Dh}]`,
        error ? "无法计算" : `[${B},${T},${D}]`,
        "每个 head 聚合内容，再恢复模型宽度。",
        `${D * D + D} output parameters`,
        ["softmax 沿 query 轴计算。", "合并 head 前没有 transpose。"],
        error ? "先修复 head 维度。" : undefined,
      ),
    ];
  },
};

const unet: ShapeDefinition = {
  id: "unet",
  label: "U-Net",
  english: "Encoder–decoder",
  defaults: { B: 2, C: 1, H: 128, W: 128, base: 32, depth: 4 },
  fields: [
    { key: "B", label: "Batch B", min: 1, max: 8, step: 1 },
    { key: "C", label: "输入通道 C", min: 1, max: 8, step: 1 },
    { key: "H", label: "高度 H", min: 16, max: 512, step: 1 },
    { key: "W", label: "宽度 W", min: 16, max: 512, step: 1 },
    { key: "base", label: "基础通道", min: 8, max: 128, step: 8 },
    { key: "depth", label: "下采样层数", min: 1, max: 6, step: 1 },
  ],
  makeError: (values) => ({
    ...values,
    H: values.H % 2 ? values.H : values.H === 512 ? 511 : values.H + 1,
  }),
  repair: (values) => {
    const factor = 2 ** values.depth;
    return {
      ...values,
      H: Math.ceil(values.H / factor) * factor,
      W: Math.ceil(values.W / factor) * factor,
    };
  },
  stages: ({ B, C, H, W, base, depth }) => {
    const factor = 2 ** depth;
    const valid = H % factor === 0 && W % factor === 0;
    const error = valid
      ? undefined
      : `本例每层缩小一半，未做裁剪。H 与 W 需被 2^depth=${factor} 整除。把 ${H} × ${W} 向上补齐，预测后再去掉补边。`;
    const hb = Math.floor(H / factor);
    const wb = Math.floor(W / factor);
    return [
      stage(
        "input",
        "像素与标签",
        "读取同空间分辨率",
        `image: [${B},${C},${H},${W}]`,
        `mask: [${B},${H},${W}]`,
        "分割标签对应每个像素。",
        "0",
        ["图像增强后没有用同一几何变换处理 mask。"],
      ),
      stage(
        "encoder",
        "编码器金字塔",
        `${depth} 次 block + pool`,
        `[${B},${C},${H},${W}]`,
        valid
          ? `[${B},${base * factor},${hb},${wb}]`
          : hb && wb
            ? `取整后 [${B},${base * factor},${hb},${wb}]`
            : "空间轴缩至 0",
        "分辨率下降，通道增加，并保存每层 skip。",
        "随 depth 约四倍增长",
        ["奇数尺寸在 pool 时被向下取整。"],
        error,
      ),
      stage(
        "decoder",
        "解码与跳接",
        "upsample + concat(skip)",
        valid ? `[${B},${base * factor},${hb},${wb}]` : "skip 尺寸冲突",
        valid ? `[${B},${base},${H},${W}]` : "concat 失败",
        "skip 恢复编码器压缩掉的边界细节。",
        "concat 后通道数相加",
        ["把通道相加误当成 concat。", "转置卷积产生一像素偏差。"],
        error,
      ),
      stage(
        "head",
        "像素分类头",
        "1×1 convolution",
        valid ? `[${B},${base},${H},${W}]` : "上游错误",
        valid ? `[${B},K,${H},${W}]` : "无法读出",
        "每个像素映射为 K 类 logits。",
        "base×K+K",
        ["CrossEntropy 前错误地先做 softmax。"],
        error ? "先 pad/crop 到可整除尺寸，再记录逆变换。" : undefined,
      ),
    ];
  },
};

const gnn: ShapeDefinition = {
  id: "gnn",
  label: "图神经网络",
  english: "Message passing GNN",
  defaults: { N: 12, E: 30, D: 16, H: 32, maxIndex: 11 },
  fields: [
    { key: "N", label: "节点 N", min: 1, max: 256, step: 1 },
    { key: "E", label: "边 E", min: 0, max: 1024, step: 1 },
    { key: "D", label: "输入宽度 D", min: 1, max: 256, step: 1 },
    { key: "H", label: "Hidden H", min: 1, max: 512, step: 1 },
    { key: "maxIndex", label: "最大节点索引", min: 0, max: 256, step: 1 },
  ],
  makeError: (values) => ({
    ...values,
    E: Math.max(1, values.E),
    maxIndex: values.N,
  }),
  repair: (values) => ({
    ...values,
    maxIndex: values.E
      ? Math.min(values.N - 1, values.maxIndex)
      : values.maxIndex,
  }),
  stages: ({ N, E, D, H, maxIndex }) => {
    const error =
      E > 0 && maxIndex >= N
        ? `edge_index 含节点 ${maxIndex}，但 N=${N} 时合法索引只到 ${N - 1}。`
        : undefined;
    return [
      stage(
        "input",
        "节点与边",
        "读取稀疏图",
        `x: [${N},${D}]`,
        `edge_index: [2,${E}]`,
        E
          ? "节点特征和连接关系分开存储。真实数据需重建 ID 映射，直接截断索引会连错节点。"
          : "空图没有待检查的边索引。聚合时应明确孤立节点的默认输出。",
        "0",
        ["把边表写成 [E,2] 却未转置。", "节点 ID 未重新映射到连续整数。"],
        error,
      ),
      stage(
        "message",
        "沿边发消息",
        "mₑ=W·x_src",
        error ? "非法 edge_index" : `x[src]: [${E},${D}]`,
        error ? "索引越界" : `messages: [${E},${H}]`,
        "每条边复制源节点表示并变换。",
        `${D * H + H} parameters`,
        ["有向图错误地补了反向边。", "漏掉 self-loop。"],
        error,
      ),
      stage(
        "aggregate",
        "按目标节点聚合",
        "segment mean(messages,dst)",
        error ? "上游错误" : `[${E},${H}]`,
        error ? "无法聚合" : `[${N},${H}]`,
        "无论节点度数多大，都得到固定宽度表示。",
        "O(EH)",
        ["sum 聚合让高阶节点数值尺度过大。", "孤立节点没有 self 分支。"],
        error ? "先校验所有 src/dst 索引。" : undefined,
      ),
      stage(
        "update",
        "节点更新",
        "Norm + activation + head",
        error ? "上游错误" : `[${N},${H}]`,
        error ? "无法计算" : `logits: [${N},K]`,
        "输出粒度与节点标签一一对应。",
        "H×K+K",
        ["随机拆边导致实体或时间泄漏。"],
        error ? "先修复图结构。" : undefined,
      ),
    ];
  },
};

export const shapeDefinitions: ShapeDefinition[] = [
  cnn,
  rnn,
  attention,
  unet,
  gnn,
].map(withInputChecks);
export const shapeDefinitionById = new Map(
  shapeDefinitions.map((definition) => [definition.id, definition]),
);

export function firstShapeError(
  definition: ShapeDefinition,
  values: StudioDimensions,
) {
  return definition.stages(values).find((item) => item.error)?.error;
}

// The numerical equality beside the controls explains what passed.
export function contractReadout(
  definition: ShapeDefinition,
  values: StudioDimensions,
) {
  const issue = firstShapeError(definition, values);
  if (issue) return issue;
  const { D, H, Dh, W, K, P, S, T, L, depth, N, E, maxIndex } = values;
  switch (definition.id) {
    case "attention":
      return `D = H × Dh · ${D} = ${H} × ${Dh}。拆分前后每个 token 都有 ${D} 个元素。`;
    case "cnn":
      return `输出 ${Math.floor((H + 2 * P - K) / S) + 1} × ${Math.floor((W + 2 * P - K) / S) + 1}。滑窗只计能完整放下卷积核的位置，步幅除不尽时向下取整。`;
    case "rnn":
      return `L ≤ T · ${L} ≤ ${T}。这条序列有 ${T - L} 个 padding 位置。`;
    case "unet":
      return `每个空间轴除以 ${2 ** depth}，瓶颈为 ${H / 2 ** depth} × ${W / 2 ** depth}。逐层放大可对齐 skip。`;
    case "gnn":
      return E
        ? `最大索引 ${maxIndex} 在 0–${N - 1} 内。这里假设节点从 0 连续编号。`
        : "E = 0，空边表没有最大索引。此时需单独处理孤立节点。";
  }
}
