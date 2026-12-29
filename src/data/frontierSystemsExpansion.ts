import type { Lesson } from "./lessons";

export const frontierSystemsExpansionLessons: Lesson[] = [
  {
    id: "state-space-models",
    source: {
      label:
        "Gu et al.: Efficiently Modeling Long Sequences with Structured State Spaces (2022)",
      url: "https://arxiv.org/abs/2111.00396",
    },
    title: "SSM 与 S4：把长序列压进连续状态",
    englishTitle: "State Space Models and S4",
    category: "sequence",
    level: "高级",
    duration: "14 分钟",
    icon: "∿",
    summary:
      "用线性状态递推累计历史，再把同一系统改写为卷积并行训练；S4 用结构化参数让长卷积核可计算。",
    intuition:
      "把序列看成驱动动态系统的输入。隐藏状态像有限容量的记忆槽，每一步按 A 衰减旧信息、按 B 写入新信息，再由 C 读出。训练时可一次算卷积，推理时逐步递推。",
    core: "连续系统 x′(t)=Ax(t)+Bu(t), y(t)=Cx(t)+Du(t) 经步长 Δ 离散化得到 xₖ=Āxₖ₋₁+B̄uₖ。线性时不变系统可展开为卷积核 K=[CB̄,CĀB̄,…]。S4 对 A 施加对角加低秩结构，以稳定且高效地生成长核。",
    equation: "xₖ=Āxₖ₋₁+B̄uₖ; yₖ=Cxₖ+Duₖ; Kₖ=CĀᵏB̄",
    mechanicsSteps: [
      "先定状态宽度 N、输入宽度 D 与离散步长 Δ；B 把当前 token 写入 N 维状态，A 决定各时间尺度的保留与衰减。",
      "以标量 Ā=0.8、B̄=1 为例，输入 [1,0,2] 从 x₀=0 得状态 [1,0.8,2.64]；旧输入按幂次衰减。",
      "把递推展开成 K=[1,0.8,0.64,…] 与输入卷积，训练可并行；流式推理只保存当前状态，不缓存全部 token。",
      "S4 用结构化 A 与专门核计算避免直接求巨大矩阵幂；前后都配 pointwise mixing、门控、残差和 normalization 形成深层 block。",
    ],
    whenToUse: [
      "长序列且二次 attention 成本不可接受时。",
      "需要固定大小流式状态和稳定逐步延迟时。",
      "音频、传感器或基因组中存在多时间尺度动态时。",
    ],
    limits: [
      "线性时不变递推的选择性弱，内容相关检索通常不如 attention 直接。",
      "离散化、复数参数和核实现较难调试；理论 O(L) 不保证短序列墙钟更快。",
    ],
    howToUse: [
      "先用小 RNN、卷积和 Transformer 做同切分基线。",
      "打印 [B,L,D] 与 state [B,N]，分别测试整段和逐步推理一致性。",
      "按真实长度扫描吞吐、峰值显存和首 token/每 token 延迟。",
      "检查状态谱、梯度范数和很长序列上的数值有限性。",
    ],
    tuning: [
      "状态宽度 N 控制记忆容量，先加深再盲目加宽通常更可控。",
      "Δ 决定时间尺度；数据采样率变化时需要重新验证。",
      "残差 dropout、learning rate 与长序列裁剪共同影响稳定性。",
    ],
    settings: [
      {
        name: "state size N",
        start: "从 32–128 与同参数 Transformer 比较。",
        adjust: "长依赖欠拟合再增加；延迟或内存超限则减小。",
      },
      {
        name: "discretization Δ",
        start: "使用实现的稳定参数化并记录范围。",
        adjust: "快速信号丢失时减小有效步长；状态几乎不衰减时收紧范围。",
      },
      {
        name: "sequence length / depth",
        start: "先在训练可覆盖的真实长度和 4–8 层验证。",
        adjust: "长度外推前单独做超长 stress test，并检查累计数值误差。",
      },
    ],
    modifications: [
      "加入双向扫描用于离线编码；因其使用未来信息，不可直接用于 causal 生成。",
      "用输入相关参数改成 selective SSM，得到 Mamba 类机制。",
    ],
    pitfalls: [
      "把卷积训练形式误认为推理也必须保留整段历史。",
      "只报 FLOPs，不在目标硬件测 scan kernel 和内存搬运。",
    ],
    example:
      "长度 65k 的传感器序列中，SSM 可用固定状态逐点更新；先验证同一段序列用卷积与递推得到的输出误差在容许范围内。",
    compareTo: ["rnn", "transformer", "mamba"],
  },
  {
    id: "mamba",
    source: {
      label:
        "Gu & Dao: Mamba—Linear-Time Sequence Modeling with Selective State Spaces (2023)",
      url: "https://arxiv.org/abs/2312.00752",
    },
    title: "Mamba：让状态更新由当前内容决定",
    englishTitle: "Mamba / Selective State Space Model",
    category: "sequence",
    level: "高级",
    duration: "14 分钟",
    icon: "〽",
    summary:
      "把 SSM 的步长与写入、读出参数设为输入函数，让模型选择何时记、何时忘，并用硬件感知 selective scan 执行。",
    intuition:
      "固定滤波器会对所有 token 用同一种记忆规则。Mamba 像带内容控制的阀门：标点可以让状态慢下来，关键信息可以强写入，噪声可以快速忘掉。",
    core: "选择性使 Δ、B、C 随 xₜ 变化，因此不能直接使用固定卷积核。实现以 associative scan、kernel fusion 和 recomputation 控制 HBM 读写；线性序列复杂度来自 scan，不代表所有矩阵运算都消失。",
    equation: "Āₜ=exp(ΔₜA); B̄ₜ=Discretize(A,Δₜ,Bₜ); hₜ=Āₜhₜ₋₁+B̄ₜxₜ; yₜ=Cₜhₜ+Dskip xₜ",
    mechanicsSteps: [
      "输入 [B,L,D] 先做投影并分成内容支路与门控支路，局部 depthwise convolution 注入短程顺序。",
      "内容支路生成逐 token 的 Δₜ、Bₜ、Cₜ；softplus 等约束让有效步长为正，再据此离散化连续状态。公式中的 B̄ₜ 已包含 Bₜ 的离散化结果，不能再乘一次 Bₜ；Dskip 是直接输入到输出的支路系数。",
      "selective scan 沿 L 递推 N 维状态；训练用并行 scan，autoregressive 推理缓存每层状态和局部卷积窗口。",
      "扫描输出经过门控和输出投影，再与残差相加；逐层重复形成语言、音频或视觉 backbone。",
    ],
    whenToUse: [
      "上下文很长且需要近线性内存增长时。",
      "流式生成希望每层缓存大小不随上下文增长时。",
      "愿意以硬件实测比较新 backbone 而非默认使用 attention 时。",
    ],
    limits: [
      "精确复制或任意位置检索仍可能需要混合 attention 或专门训练。",
      "性能高度依赖 fused scan kernel、dtype 与硬件；朴素循环实现会很慢。",
    ],
    howToUse: [
      "先保持 tokenizer、数据和参数预算一致，与 Transformer 做 controlled baseline。",
      "测试 full-sequence 与 recurrent decode 输出是否一致。",
      "分别记录 prefill、单 token decode、峰值显存和长上下文质量。",
      "用 copy/retrieval、长度外推和真实任务三类评估诊断选择性。",
    ],
    tuning: [
      "d_state 增加每通道记忆容量，也增加 scan 工作量。",
      "d_conv 控制局部窗口，过大可能重复承担长程建模。",
      "expand 改变内部宽度，需与层数、参数量和延迟共同比较。",
    ],
    settings: [
      {
        name: "d_state",
        start: "从实现常用的 16–64 起步。",
        adjust: "长程任务欠拟合且显存允许时增加；scan 占比过高则减小。",
      },
      {
        name: "d_conv",
        start: "先用 3–4 个位置的局部卷积。",
        adjust: "局部模式明显时小幅增加，并测流式缓存与延迟。",
      },
      {
        name: "expand / depth",
        start: "匹配比较模型的总参数与训练 token。",
        adjust: "先沿 Pareto 曲线选宽深组合，不以单一 perplexity 决定。",
      },
    ],
    modifications: [
      "在少数层加入 attention，补足显式检索能力。",
      "二维视觉输入可按多方向扫描，但必须说明扫描次序和方向融合。",
    ],
    pitfalls: [
      "把线性序列长度误读为常数计算量。",
      "比较时让 Mamba 与 Transformer 使用不同 tokenizer、训练 token 或优化预算。",
    ],
    example:
      "对 32k token 文档，先在 2k、8k、32k 分别测质量与 decode 状态大小；若 copy 任务下降，可尝试混合少量 attention 层。",
    compareTo: ["state-space-models", "transformer", "rwkv"],
  },
  {
    id: "rwkv",
    source: {
      label:
        "Peng et al.: RWKV—Reinventing RNNs for the Transformer Era (2023)",
      url: "https://arxiv.org/abs/2305.13048",
    },
    title: "RWKV：并行训练，循环生成",
    englishTitle: "RWKV / Receptance Weighted Key Value",
    category: "sequence",
    level: "高级",
    duration: "13 分钟",
    icon: "↻",
    summary:
      "用 time-mixing 的指数加权状态替代完整注意力矩阵，训练时可并行表达，推理时像 RNN 一样保存固定状态。",
    intuition:
      "每个通道保留一份衰减的 key-value 摘要，receptance 决定当前 token 读取多少。不同通道可学习不同记忆半衰期。",
    core: "本课公式对应 2023 原始 RWKV：历史 token 按通道衰减，当前 token 单独使用可学习 bonus u，不能把它们合成同一个无标记的衰减求和。time mixing 用数值稳定形式维护分子、分母和最大项；channel mixing 类似带门控的逐 token FFN。token shift 混合当前与前一位置；后续 RWKV 版本的状态与公式需按对应实现核对。",
    equation:
      "wkvₜ=[Σᵢ₌₁ᵗ⁻¹ exp(kᵢ−(t−1−i)w)⊙vᵢ+exp(u+kₜ)⊙vₜ]/[Σᵢ₌₁ᵗ⁻¹ exp(kᵢ−(t−1−i)w)+exp(u+kₜ)]; oₜ=Wₒ(σ(rₜ)⊙wkvₜ)",
    mechanicsSteps: [
      "对输入与前一 token 表示做可学习线性混合，分别生成 r、k、v。",
      "按通道累计历史 key-value 分子和权重分母：历史索引 i<t，最近的历史 token i=t−1 的衰减指数为 0；当前 token 的权重是 exp(u+kₜ)。所有 exp、乘法与除法逐通道计算，用 log-sum-exp 风格状态避免溢出。",
      "receptance sigmoid 门控当前读出；输出投影与残差形成 time-mix block。",
      "channel-mix 在每个位置做门控非线性；生成时每层只更新 time/channel state。",
    ],
    whenToUse: [
      "自回归服务希望 KV cache 不随上下文增长时。",
      "需要 RNN 式流式处理但想保留大规模语言建模训练方式时。",
      "要比较 attention、SSM 与加权递推的工程权衡时。",
    ],
    limits: [
      "固定压缩状态可能遗失需要精确回看的早期细节。",
      "并行训练与循环推理的等价性依赖实现和数值稳定处理。",
    ],
    howToUse: [
      "验证整段与逐 token 模式 logits 的最大误差。",
      "为每个会话正确初始化、保存和清理 layer state。",
      "测长对话中的记忆衰减、吞吐和固定状态显存。",
      "微调时保留架构对应 tokenizer 与时间参数初始化。",
    ],
    tuning: [
      "层数与 embedding 宽度决定主要容量。",
      "time decay 初始化覆盖短到长多种半衰期。",
      "长序列训练的 chunk、state detach 与梯度范围要显式决定。",
    ],
    settings: [
      {
        name: "context / chunk length",
        start: "从训练可承受长度开始并保留跨 chunk state。",
        adjust:
          "长依赖下降时增加训练跨度或使用 state tuning，避免只改推理长度。",
      },
      {
        name: "time decay",
        start: "使用预训练配置的分层、分通道初始化。",
        adjust: "状态过快遗忘时检查衰减分布；数值爆炸时检查稳定累计。",
      },
      {
        name: "state precision",
        start: "用 FP32 状态验证基线。",
        adjust: "降精度前逐长度比较 logits 漂移与溢出。",
      },
    ],
    modifications: [
      "可与局部 attention 混合，给精确短程匹配一条直接路径。",
      "对分类任务使用双向或整段池化版本，但不再保持 causal 语义。",
    ],
    pitfalls: [
      "不同会话复用同一 state 会泄漏上下文。",
      "只测短 prompt，忽略状态误差随生成长度累计。",
    ],
    example:
      "单通道 t=2、k₁=k₂=0、v₁=2、v₂=6、u=ln2 时，历史权重为 1、当前权重为 2，wkv₂=(2+2×6)/(1+2)=14/3；若 u=0 则为 4。t=2 的最近历史项尚未衰减，w 会从更早历史项开始起作用。读出还需 receptance gate 与输出投影。聊天服务可另在 1k、16k、64k token 后查询同一事实，检查固定状态的记忆限制。",
    compareTo: ["rnn", "transformer", "mamba"],
  },
  {
    id: "faster-rcnn-yolo",
    source: {
      label:
        "Ren et al.: Faster R-CNN—Towards Real-Time Object Detection (2015)",
      url: "https://arxiv.org/abs/1506.01497",
    },
    title: "Faster R-CNN 与 YOLO：两条检测流水线",
    englishTitle: "Two-stage and One-stage Object Detection",
    category: "vision",
    level: "进阶",
    duration: "14 分钟",
    icon: "⌗",
    summary:
      "比较先提 region 再分类的 two-stage 检测，与在密集网格直接预测类别和框的 one-stage 路线。",
    intuition:
      "Faster R-CNN 先问‘哪里可能有物体’，再仔细看每个候选；YOLO 类模型一次扫过整图，同时回答位置与类别。",
    core: "Backbone 提取特征，现代配置常接 FPN。Faster R-CNN 的 RPN 生成 proposals；原版使用 RoI Pooling，现代实现可用 RoIAlign 提取定长区域特征，再分类与回归。YOLO 是一组 one-stage detection 方法，不同版本的 anchor、objectness、head、matching 与后处理不同，需按选定实现核对。训练依赖目标分配与损失，推理是否需要 NMS 也应按版本确认。",
    equation:
      "L=Lcls+λbox Lbox; IoU(A,B)=|A∩B|/|A∪B|; NMS keeps high-score boxes under IoU threshold",
    mechanicsSteps: [
      "把图像 resize/pad，同时以相同几何变换更新 xyxy boxes；记录原图逆变换。",
      "Backbone 提取特征；采用 FPN 的配置输出多分辨率特征，并按 head 的 target assignment 规则监督各尺度。",
      "two-stage 先匹配 anchors/proposals 再 RoI 分类；one-stage 在密集位置完成匹配与预测。",
      "把框映射回原图，按选定实现做 score filter；若该版本使用 NMS，再按对应 class rule 去重。固定评价协议后计算 mAP 与业务误报指标。",
    ],
    whenToUse: [
      "Faster R-CNN 适合准确率优先和中小数据迁移基线。",
      "YOLO 类适合 batch=1 延迟、边缘设备或高吞吐。",
      "需要明确比较小目标、密集场景和速度时。",
    ],
    limits: [
      "mAP 不直接等于现场误报成本，阈值需按使用情景选择。",
      "相邻帧随机切分会严重泄漏；稀有类和漏标会扭曲匹配与负样本。",
    ],
    howToUse: [
      "先可视化增强后的图与框，单 batch 过拟合。",
      "按场景/视频/设备切分，同分辨率同预训练比较模型。",
      "报告 AP50、AP75、small/medium/large AP 和目标硬件延迟。",
      "逐类绘制 precision-recall，复核高置信误报与漏标。",
    ],
    tuning: [
      "input size 提升小目标信息但以近平方增加特征计算。",
      "Score threshold 与使用 NMS 时的 IoU threshold 是部署参数，应在验证集按成本选择。",
      "positive matching、focal/class weights 影响稀有目标召回。",
    ],
    settings: [
      {
        name: "image size",
        start: "以预训练默认短边开始。",
        adjust: "小目标召回低时增加并测实际显存/延迟。",
      },
      {
        name: "score / NMS IoU",
        start: "先画完整 PR 曲线，不急于固定 0.5。",
        adjust: "按每图或每小时误报上限选择联合阈值。",
      },
      {
        name: "anchors / matching",
        start:
          "先核版本使用 anchors 还是 anchor-free assignment，并统计 box 尺寸与 positive counts。",
        adjust:
          "极端长宽比或小框匹配不足时，按该 head 的尺度分配规则调整；只有 anchor-based 配置才调整 anchor 先验。",
      },
    ],
    modifications: [
      "用 anchor-free head 减少人工 anchor 设计。",
      "密集遮挡场景比较 soft-NMS 或 DETR 集合预测。",
    ],
    pitfalls: [
      "把推理 resize 后的框直接画回原图。",
      "比较速度时一个模型含 NMS，另一个只报 backbone。",
    ],
    example:
      "假设同一设备、同一切分的教学对照中，某 Faster R-CNN 配置的 small AP 更高但延迟 70 ms，某 YOLO 配置为 18 ms；这是 synthetic 选型例子，实际排序需对齐预处理和后处理后测量，最终由漏报成本与设备上限决定。",
    compareTo: [
      "detr",
      "mask-rcnn",
      "resnet",
      "cv-preprocessing-augmentation",
      "feature-pyramids-small-objects",
      "box-regression-losses",
    ],
  },
  {
    id: "segment-anything",
    source: {
      label: "Kirillov et al.: Segment Anything (2023)",
      url: "https://arxiv.org/abs/2304.02643",
    },
    title: "SAM：用 prompt 指出要分割什么",
    englishTitle: "Segment Anything Model (SAM)",
    category: "vision",
    level: "进阶",
    duration: "12 分钟",
    icon: "▧",
    summary:
      "把图像编码与点、框、粗 mask 等 prompt 编码分开，用轻量 mask decoder 生成多个候选分割。",
    intuition:
      "图像只做一次重编码，用户每点一下或画一个框，模型就快速更新‘你指的是哪个物体’。prompt 解决目标歧义，不能替代领域验证。",
    core: "image encoder 生成 dense embedding；prompt encoder 处理稀疏点/框和 dense mask；mask decoder 用双向交互输出若干 masks 与质量分数。zero-shot 指无需目标任务训练直接提示，不保证医学或遥感边界可靠。",
    equation: "E=ImageEncoder(I); z=PromptEncoder(p); (M,q)=MaskDecoder(E,z)",
    mechanicsSteps: [
      "按模型规则 resize 图像并记录坐标比例，image encoder 产生一次可复用 embedding。",
      "把正负点或框映射到编码坐标，prompt encoder 形成 sparse tokens。",
      "mask decoder 让 prompt token 与 image embedding 交互，输出多义候选与预测质量。",
      "选择候选、恢复原分辨率并做领域指标；交互式场景把错误区域转为下一轮点 prompt。",
    ],
    whenToUse: [
      "交互标注、预标注或开放词汇对象抠图。",
      "同一图像需要多次快速提示。",
      "作为下游分割的候选生成器或 teacher。",
    ],
    limits: [
      "小目标、细结构与域外影像可能失败；quality score 不是临床置信度。",
      "SAM 原生不提供语义类别，自动 mask 还需去重和分类。",
    ],
    howToUse: [
      "先区分交互分割、自动全部分割与语义分割目标。",
      "保存原图到 encoder 的完整坐标变换并写 round-trip 测试。",
      "按 prompt 类型、目标大小和域分别评估。",
      "用于标注时抽样人工复核，不能把模型 mask 当金标。",
    ],
    tuning: [
      "点的位置和正负语义常比点数量更重要。",
      "框 prompt 通常减少对象歧义，紧框与松框都应验证。",
      "自动生成时 points-per-side、IoU 与 stability threshold 联动。",
    ],
    settings: [
      {
        name: "prompt type",
        start: "已有候选框时先框；交互时先中心正点。",
        adjust: "边界外泄加负点，漏区域加正点。",
      },
      {
        name: "multimask output",
        start: "歧义 prompt 保留多个候选。",
        adjust: "下游需要单 mask 时用验证过的质量规则选择。",
      },
      {
        name: "automatic thresholds",
        start: "从官方默认并记录生成 mask 数。",
        adjust: "重复多则提高 NMS/stability；漏小目标则提高采样密度。",
      },
    ],
    modifications: [
      "冻结 Image Encoder，只训练 Adapter 或 Decoder 做 Domain Adaptation。",
      "接分类器或文本对齐模型给 masks 赋语义。",
    ],
    pitfalls: [
      "把 promptable segmentation 说成零错误自动标注。",
      "坐标缩放取整错误导致肉眼相近但系统性偏移。",
    ],
    example:
      "病灶标注工具先用框得到三个候选，医生加一个负点去掉邻近器官；记录交互次数与最终 Dice，而非只测自动首个 mask。",
    compareTo: ["unet", "mask-rcnn", "clip"],
  },
  {
    id: "vision-language-models",
    source: {
      label:
        "Alayrac et al.: Flamingo—A Visual Language Model for Few-Shot Learning (2022)",
      url: "https://arxiv.org/abs/2204.14198",
    },
    title: "VLM 与 Cross-Attention：让图像进入语言模型",
    englishTitle: "Vision-Language Models and Cross-Attention",
    category: "representation",
    level: "高级",
    duration: "14 分钟",
    icon: "◫",
    summary:
      "视觉编码器把图像变成 tokens，cross-attention 让文本 query 读取视觉 key/value；再区分对齐、生成和 grounded prediction。",
    intuition:
      "文本 token 像提出问题，视觉 tokens 像可查阅的证据表。cross-attention 决定当前词从哪些图像区域取信息。",
    core: "若文本 Q∈Rᴮˣᵀˣᴰ、视觉 K,V∈Rᴮˣᴾˣᴰ，则注意力权重为 [B,H,T,P]。VLM 可采用双塔对比对齐、融合编码或视觉到 LLM 的投影/cross-attention；架构决定可做检索、分类或生成。",
    equation: "CrossAttn(Qtext,Kvision,Vvision)=softmax(QKᵀ/√d)V",
    mechanicsSteps: [
      "视觉 encoder 把 H×W 图像转为 P 个 patch/region tokens；投影到语言模型兼容宽度。",
      "文本 self-attention 建模已有上下文，cross-attention 用文本 query 读取视觉 key/value。",
      "训练可组合图文对比、caption next-token、matching 与 grounding loss；每个目标监督不同能力。",
      "推理按任务解码文本或读出分类/框，并把视觉证据与语言流畅度分别评估。",
    ],
    whenToUse: [
      "图文问答、caption、视觉检索或文档理解。",
      "需要 zero/few-shot 迁移多个视觉任务。",
      "已有强视觉和语言模型，希望用投影或 adapter 连接。",
    ],
    limits: [
      "语言先验会生成图中不存在的内容；流畅答案不证明视觉 grounding。",
      "图像分辨率、视觉 token 数和多图上下文快速增加显存。",
    ],
    howToUse: [
      "先写清输出是检索分数、封闭类别还是开放生成。",
      "打印 P、T 与 cross-attention [B,H,T,P]，验证 mask。",
      "加入 text-only、image-only 与打乱图像对照，检查模型是否真看图。",
      "按 OCR、小目标、计数、关系和域外图像分层评估。",
    ],
    tuning: [
      "视觉 token 数在细节与成本间权衡。",
      "冻结 backbone 先训 connector，数据足够再逐步解冻。",
      "生成 temperature 影响多样性，不修复 grounding。",
    ],
    settings: [
      {
        name: "vision resolution / tokens",
        start: "从 backbone 预训练分辨率开始。",
        adjust: "OCR/小目标失败时提高或用多尺度裁块，同时测 token 成本。",
      },
      {
        name: "connector",
        start: "先比较线性投影与小型 cross-attention。",
        adjust: "欠对齐再增加容量，防止小数据过拟合。",
      },
      {
        name: "freeze schedule",
        start: "冻结双 backbone，只训练 connector。",
        adjust: "验证稳定后低学习率解冻顶层，并监控遗忘。",
      },
    ],
    modifications: [
      "用 query tokens 压缩大量视觉 patches。",
      "把 region/box 坐标加入 tokens，增强可定位输出。",
    ],
    pitfalls: [
      "只用 caption 指标宣称具备可靠视觉问答。",
      "few-shot 示例包含测试图或答案模板造成泄漏。",
    ],
    example:
      "文档 VQA 中把一页切成高分辨率 tiles；先用 text-only 对照确认问题不能仅凭常识回答，再检查答案引用的区域是否包含证据。",
    compareTo: ["clip", "attention", "transformer"],
  },
  {
    id: "ctc-wav2vec",
    source: {
      label: "Baevski et al.: wav2vec 2.0 (2020)",
      url: "https://arxiv.org/abs/2006.11477",
    },
    title: "CTC 与 wav2vec 2.0：从声音到文字",
    englishTitle: "CTC and wav2vec 2.0",
    category: "sequence",
    level: "进阶",
    duration: "14 分钟",
    icon: "≋",
    summary:
      "wav2vec 2.0 用无标注音频学表示；CTC 对所有能折叠为目标文本的对齐路径求和，免去帧级标注。",
    intuition:
      "录音有几百帧而文字只有几十个符号。CTC 允许模型在多数帧输出 blank，并把重复符号折叠；wav2vec 先从大量声音学会可迁移的声学单位。",
    core: "wav2vec 2.0 将 waveform 经卷积变成 latent frames，mask 后由 Transformer 建上下文，并从量化目标与 negatives 做对比学习。微调时 CTC head 输出 T×V logits；前向后向动态规划求所有合法 alignment 的总概率。",
    equation:
      "LCTC=−log Σπ:B(π)=y ∏ₜp(πₜ|x); Lcontrast=−log exp(sim(c,q+)/κ)/Σq exp(sim(c,q)/κ)",
    mechanicsSteps: [
      "waveform 按统一采样率与幅度处理，卷积 encoder 把样本压成 [B,T,D] 帧。",
      "预训练随机 mask latent spans，上下文网络预测被 mask 位置对应的量化表示，并与 negatives 对比。",
      "微调加字符/subword+blank head；CTC 动态规划允许 blank 和重复，要求输入帧数足够覆盖标签。",
      "解码用 greedy 或 beam，可加语言模型；WER 先规范化文本再统计替换、删除、插入。",
    ],
    whenToUse: [
      "转录标注少但无标注语音多。",
      "输入输出单调对齐，且不需要显式帧级 alignment。",
      "流式或非自回归 ASR 基线。",
    ],
    limits: [
      "CTC 的条件独立假设使语言建模较弱，beam LM 能补但增加延迟。",
      "采样率、语言、口音和噪声偏移会显著影响表示。",
    ],
    howToUse: [
      "先检查 audio duration、采样率、transcript 与空样本。",
      "目标标签不能去重。若目标长度为 U、相邻重复对数为 R，至少需要 encoder 帧长 T≥U+R；否则没有合法路径。",
      "冻结 feature encoder 先稳定微调，再按验证集逐层解冻。",
      "报告总体 WER 及口音、噪声、时长和说话人 cohort。",
    ],
    tuning: [
      "mask span/概率影响预训练任务难度。",
      "CTC blank bias 与 beam width 影响删除和插入。",
      "fine-tune learning rate 对预训练 encoder 应低于新 head。",
    ],
    settings: [
      {
        name: "sampling rate",
        start: "严格沿用 checkpoint 期望值。",
        adjust: "异源音频先离线高质量重采样并记录原始格式。",
      },
      {
        name: "freeze / learning rates",
        start: "先冻结卷积 encoder 数千步。",
        adjust: "head 稳定后低学习率解冻，若表示漂移则延长冻结。",
      },
      {
        name: "beam / LM weight",
        start: "先用 greedy 建立声学基线。",
        adjust: "在验证集联合调 beam、LM 和 insertion penalty。",
      },
    ],
    modifications: [
      "多语种用共享 encoder 和语言特定 tokenizer/head。",
      "需要强条件依赖时比较 RNN-T 或 encoder-decoder。",
    ],
    pitfalls: [
      "不同文本 normalization 得到不可比 WER。",
      "说话人片段随机切分让同一声音出现在训练与测试。",
    ],
    example:
      "目标 ll 有两个 l，不能去重成 l。路径 [l,l] 折叠为 l，而 [l,blank,l] 才折叠为 ll，所以至少需要 3 帧。折叠先合并路径中连续相同符号，再移除 blank；顺序反过来会丢掉合法重复。领域 ASR 微调时先检查这个帧长条件，再调 blank 与 beam。",
    compareTo: ["rnn", "contrastive-learning", "whisper"],
  },
  {
    id: "whisper",
    source: {
      label:
        "Radford et al.: Robust Speech Recognition via Large-Scale Weak Supervision (2022)",
      url: "https://arxiv.org/abs/2212.04356",
    },
    title: "Whisper：把 ASR 变成多任务序列生成",
    englishTitle: "Whisper / Encoder-Decoder Speech Recognition",
    category: "sequence",
    level: "进阶",
    duration: "13 分钟",
    icon: "♬",
    summary:
      "mel 频谱由 audio encoder 编码，text decoder 通过特殊 tokens 统一转录、翻译、语言识别和时间戳预测。",
    intuition:
      "模型先阅读整段声学图，再像语言模型一样逐 token 写转录；任务、语言和时间戳也作为 token 写进同一序列。",
    core: "音频被 pad/trim 到固定窗口并转 log-Mel spectrogram。encoder 输出声学 tokens，causal decoder 对已有文本 self-attention，并 cross-attend 音频。弱监督规模带来 zero-shot 能力，也继承训练数据噪声。",
    equation: "p(y|audio,task,lang)=∏ₜp(yₜ|y<ₜ,Encoder(logMel(audio)))",
    mechanicsSteps: [
      "把 waveform 转到 checkpoint 采样率，计算 log-Mel 并按窗口 pad/trim。",
      "audio encoder 产生 [B,Ta,D]；decoder 输入起始、语言和任务 tokens。",
      "每个文本 token 先看历史，再 cross-attend 音频；可生成文本和时间戳 tokens。",
      "长音频分窗或滑窗解码，合并重叠结果并处理无语音、重复与时间戳。",
    ],
    whenToUse: [
      "多语种转录/翻译与强 zero-shot 基线。",
      "需要统一文本生成接口和时间戳。",
      "领域有少量标注，可在强预训练模型上适配。",
    ],
    limits: [
      "生成式 decoder 可能在静音、音乐或域外音频产生幻觉文本。",
      "长音频分段、beam 与大模型增加延迟，真实流式能力有限。",
    ],
    howToUse: [
      "先做 VAD/静音检查并保留原时间轴。",
      "明确 task=transcribe/translate 与 language 设置，自动检测要单独评估。",
      "对短音频和长音频分别测 WER、实时因子和时间戳误差。",
      "建立无语音、专名、数字和重复输出的后处理测试。",
    ],
    tuning: [
      "temperature fallback 可处理解码退化，但阈值需验证。",
      "beam size 改善搜索同时增加延迟。",
      "chunk 长度与 overlap 影响上下文、重复和边界漏字。",
    ],
    settings: [
      {
        name: "model size",
        start: "先以目标设备能实时运行的最小版本建立基线。",
        adjust: "质量不足再增大，并测真实音频实时因子。",
      },
      {
        name: "language / task tokens",
        start: "已知时显式给出。",
        adjust: "多语混合才使用自动检测，并记录检测失败。",
      },
      {
        name: "chunk / overlap",
        start: "沿模型窗口，保留少量重叠。",
        adjust: "边界漏词增加重叠；重复多则改合并规则。",
      },
    ],
    modifications: [
      "领域词汇可用 prompt 或受控微调，但要测普通语言退化。",
      "低延迟场景结合 VAD、较小模型与增量分段。",
    ],
    pitfalls: [
      "把翻译输出与原语言 reference 算 WER。",
      "用同一说话人或同一长录音的相邻窗跨 split。",
    ],
    example:
      "会议转录先用 VAD 切段并保留 offset；对静音段要求空输出，对专名错误单独统计，最后把每段时间戳映射回原录音。",
    compareTo: ["ctc-wav2vec", "transformer", "decoder-models"],
  },
  {
    id: "two-tower-retrieval",
    source: {
      label:
        "Covington et al.: Deep Neural Networks for YouTube Recommendations (2016)",
      url: "https://research.google/pubs/deep-neural-networks-for-youtube-recommendations/",
    },
    title: "矩阵分解、负采样与双塔召回",
    englishTitle: "Matrix Factorization and Two-Tower Retrieval",
    category: "representation",
    level: "进阶",
    duration: "14 分钟",
    icon: "⌁",
    summary:
      "把用户与 item 编码到同一向量空间，用内积从百万候选中快速召回；负采样决定模型真正学到的边界。",
    intuition:
      "矩阵分解给每个用户和物品一张坐标；双塔把坐标改成由特征网络生成，因此新用户和新物品也能有向量。",
    core: "user tower f(u)、item tower g(i) 独立编码，score=f(u)ᵀg(i)。训练用 sampled softmax、in-batch negatives 或 pairwise loss，服务时预计算 item embeddings 并用 ANN 检索。采样分布改变训练目标，离线负样本必须来自当时可用候选。",
    equation: "s(u,i)=fθ(u)ᵀgφ(i); L=−log exp(s+)/[exp(s+)+Σj∈N exp(sj)]",
    mechanicsSteps: [
      "按用户时间构造正交互和当时可见候选，避免使用未来 catalog。",
      "user/item tower 输出 [B,D]，L2 normalization 后内积等于 cosine；不归一化时向量范数也影响分数。",
      "在 batch 内把其他正 item 当 negatives，或按 popularity/均匀分布采样，并对假负样本和采样偏差做处理。",
      "冻结 item tower 生成索引；线上计算 user 向量，ANN top-k 后交给 ranker。",
    ],
    whenToUse: [
      "候选数巨大，不能对每个 item 运行联合模型。",
      "检索、推荐或匹配需要预计算一侧 embedding。",
      "内容特征能支持冷启动。",
    ],
    limits: [
      "双塔只在最后内积，难表达精细交叉特征。",
      "离线 Recall@k 受旧策略曝光偏差影响，未曝光不等于不喜欢。",
    ],
    howToUse: [
      "先做 popularity 与矩阵分解基线。",
      "按用户时间切分，特征与负样本都遵守 cutoff。",
      "固定候选池报告 Recall@k、coverage 和 ANN recall。",
      "区分模型召回损失与近似索引损失。",
    ],
    tuning: [
      "embedding D 提高容量也增加索引内存。",
      "temperature 控制对比分布尖锐度。",
      "hard negatives 提升边界，但假负样本会伤害学习。",
    ],
    settings: [
      {
        name: "embedding dimension",
        start: "从 64–128 并测索引大小。",
        adjust: "召回欠拟合再增加；延迟/内存超限则压缩。",
      },
      {
        name: "negative sampling",
        start: "混合 in-batch 与 popularity-adjusted negatives。",
        adjust: "过易则加 hard negatives；假负高则过滤同义/已喜欢 item。",
      },
      {
        name: "retrieval temperature",
        start: "从 0.05–0.2 小范围搜索。",
        adjust: "梯度过尖或训练不稳时提高；区分不足时降低。",
      },
    ],
    modifications: [
      "多兴趣用户可输出多个 user vectors。",
      "用蒸馏让 cross-encoder/ranker 教双塔召回。",
    ],
    pitfalls: [
      "把 batch 中语义相同的 item 当负样本。",
      "更新 item tower 后忘记重建 ANN 索引。",
    ],
    example:
      "一百万文章先预计算 128 维 item embedding；线上 user tower 召回 500 篇，再由 ranker 选 20 篇，并分开监控 embedding freshness 与 ANN recall。",
    compareTo: [
      "contrastive-learning",
      "learning-to-rank",
      "matrix-factorization",
    ],
  },
  {
    id: "matrix-factorization",
    source: {
      label:
        "Koren et al.: Matrix Factorization Techniques for Recommender Systems (2009)",
      url: "https://datajobs.com/data-science-repo/Recommender-Systems-%5BNetflix%5D.pdf",
    },
    title: "矩阵分解：推荐系统的可解释坐标基线",
    englishTitle: "Matrix Factorization for Recommendation",
    category: "classical",
    level: "进阶",
    duration: "11 分钟",
    icon: "⊠",
    summary:
      "把稀疏用户—物品交互矩阵近似为两个低秩向量表，用内积和 bias 预测偏好。",
    intuition:
      "每个隐藏维度像一个由数据学出的偏好方向；用户和物品在这些方向上靠近，就得到更高分。",
    core: "显式反馈常最小化观测 rating 的平方误差；隐式反馈需区分 confidence 与 preference，或用 BPR pairwise ranking。用户、物品和全局 bias 吸收基准差异，L2 防止稀少实体向量发散。",
    equation: "r̂ui=μ+bu+bi+puᵀqi; L=Σ(u,i)∈Ω(rui−r̂ui)²+λ(||pu||²+||qi||²)",
    mechanicsSteps: [
      "建立训练时可见的 user/item ID 映射和稀疏交互 Ω。",
      "初始化 P:[U,D]、Q:[I,D] 与 bias；仅对观测或采样 pair 计算 loss。",
      "SGD/ALS 交替更新，使正交互内积上升并由正则限制范数。",
      "用 user 向量与候选 item 向量打分；冷启动回退到 popularity 或内容特征。",
    ],
    whenToUse: [
      "交互矩阵主导且需要强、快、可解释基线。",
      "作为双塔与复杂 ranker 的 sanity check。",
      "中等规模候选可用向量近邻服务。",
    ],
    limits: [
      "纯 ID 向量不能处理新用户/物品。",
      "曝光偏差与 popularity 会混入 latent factors。",
    ],
    howToUse: [
      "按用户内时间切分而非随机交互。",
      "先用 global/item/user bias，再增加 factors。",
      "隐式数据明确负采样与 confidence。",
      "报告 head/tail 与冷启动 cohort。",
    ],
    tuning: [
      "rank D 控制低秩容量。",
      "正则要按交互频率检查。",
      "负样本数与分布改变优化目标。",
    ],
    settings: [
      {
        name: "latent rank",
        start: "从 32–128 比较。",
        adjust: "训练/验证都差再加；验证过拟合则减小。",
      },
      {
        name: "regularization",
        start: "用户与 item 分开调 L2。",
        adjust: "稀少实体范数大时加强对应正则。",
      },
      {
        name: "implicit negatives",
        start: "从每个正样本 1–5 个开始。",
        adjust: "排序区分不足再增大，并校正 popularity 偏差。",
      },
    ],
    modifications: [
      "加入时间 bias 处理偏好和流行度漂移。",
      "用内容 tower 生成或正则冷启动 item 向量。",
    ],
    pitfalls: [
      "未评分项目被当明确不喜欢。",
      "全量交互拟合 ID 映射后再切分造成未来信息。",
    ],
    example:
      "电影推荐先用 bias MF；若 D 从 64 增至 256 只改善训练 RMSE、未来窗口 NDCG 下降，应增加正则或回到较低秩。",
    compareTo: ["two-tower-retrieval", "knn", "logistic-regression"],
  },
  {
    id: "learning-to-rank",
    source: {
      label: "Burges: From RankNet to LambdaRank to LambdaMART (2010)",
      url: "https://www.microsoft.com/en-us/research/publication/from-ranknet-to-lambdarank-to-lambdamart-an-overview/",
    },
    title: "Learning to Rank：从候选到有用顺序",
    englishTitle: "Learning to Rank and Ranking Losses",
    category: "classical",
    level: "进阶",
    duration: "13 分钟",
    icon: "≻",
    summary:
      "比较 pointwise、pairwise 与 listwise 目标，理解 LambdaMART 如何让梯度更关注真正会改变 NDCG 的交换。",
    intuition:
      "排序不要求每个分数绝对准确，只要求相关 item 排在不相关 item 前。列表顶部的错误比尾部交换更昂贵。",
    core: "pointwise 把每个 item 当分类/回归；pairwise 学 sᵢ>sⱼ；listwise 直接建模整个列表。LambdaRank 以交换两个 item 对 NDCG 的影响缩放 pairwise 梯度，LambdaMART 用 boosted trees 拟合这些伪梯度。",
    equation: "NDCG@k=DCG@k/IDCG@k; DCG@k=Σᵣ≤k(2^relᵣ−1)/log₂(r+1)",
    mechanicsSteps: [
      "按 query/user/time 组成候选列表，保留曝光位置、相关性与可用候选。",
      "ranker 对每个 query-item 特征产生 score；同一 query 内比较，跨 query 分数不一定同尺度。",
      "计算 item pair 的顺序错误，并按交换后 ΔNDCG 缩放梯度；树或神经模型更新。",
      "对固定候选集排序，报告 NDCG/Recall 和业务 guardrail；召回变化时单独归因。",
    ],
    whenToUse: [
      "已有候选集，需要优化搜索或推荐顶部顺序。",
      "标签存在等级或行为强弱。",
      "想结合 query-item 交叉特征，而双塔内积表达不足。",
    ],
    limits: [
      "训练日志受旧排序曝光和位置偏差影响。",
      "离线 NDCG 提升不保证长期满意度或因果增益。",
    ],
    howToUse: [
      "固定候选生成器，先比较简单 pointwise 模型。",
      "按 query/time 切分，避免同一请求跨 split。",
      "记录候选 recall 上限，ranker 无法找回缺失 item。",
      "按位置、用户活跃度与 item 流行度分析错误。",
    ],
    tuning: [
      "树深控制交叉复杂度。",
      "pair sampling 决定看到哪些顺序错误。",
      "NDCG cutoff 应对应真实界面展示深度。",
    ],
    settings: [
      {
        name: "objective",
        start: "二元反馈先比较 pointwise 与 LambdaMART。",
        adjust: "有可靠等级标签再使用 graded/listwise 目标。",
      },
      {
        name: "tree depth / leaves",
        start: "从浅树与 early stopping 开始。",
        adjust: "训练高验证低就减小交互容量。",
      },
      {
        name: "position correction",
        start: "先分位置报告点击率。",
        adjust: "有随机曝光或 propensity 时再做去偏，并做权重敏感性分析。",
      },
    ],
    modifications: [
      "用 cross-encoder 提升文本相关性，再蒸馏到更快 ranker。",
      "多目标排序加入质量、多样性与约束重排。",
    ],
    pitfalls: [
      "用被点击 item 与全库随机 item 训练，却在线只重排困难候选。",
      "候选集变化后把指标下降全归给 ranker。",
    ],
    example:
      "搜索 top-10 中把相关等级 3 的结果从第 8 移到第 2 会产生较大 ΔNDCG；LambdaMART 会比交换两个尾部结果给予更大更新。",
    compareTo: ["two-tower-retrieval", "xgboost", "logistic-regression"],
  },
  {
    id: "survival-analysis",
    source: {
      label:
        "Katzman et al.: DeepSurv—Personalized Treatment Recommender (2016)",
      url: "https://arxiv.org/abs/1606.00931",
    },
    title: "Kaplan–Meier、Cox 与 DeepSurv：有删失的时间预测",
    englishTitle: "Survival Analysis and DeepSurv",
    category: "classical",
    level: "高级",
    duration: "15 分钟",
    icon: "⌛",
    summary:
      "当部分个体尚未发生事件时，利用风险集和删失信息估计生存曲线、相对风险与非线性风险函数。",
    intuition:
      "随访结束仍未复发的人并非‘永不复发’，只知道事件时间晚于观察截止。生存模型把这条不完整信息留在风险集中。",
    core: "Kaplan–Meier 在每个事件时点乘上存活比例。Cox 模型令 hazard h(t|x)=h₀(t)exp(f(x))，partial likelihood 在事件者与当时仍在风险集者间比较。DeepSurv 用神经网络替代线性 f，但仍依赖 proportional hazards 与非信息删失假设。",
    equation:
      "Ŝ(t)=∏tᵢ≤t(1−dᵢ/nᵢ); h(t|x)=h₀(t)exp(fθ(x)); Lpartial=−Σevent[fᵢ−logΣj∈Rᵢexp(fⱼ)]",
    mechanicsSteps: [
      "每人记录 duration、event indicator 与预测时可见 covariates；按个体切分。",
      "KM 按事件时间更新 nᵢ 风险人数与 dᵢ 事件数，删失只在其后移出风险集。",
      "Cox/DeepSurv 对每个事件与其风险集计算 partial likelihood，得到相对风险分数。",
      "估计 baseline hazard 转为生存概率，并用 C-index、time-dependent Brier 和校准评估。",
    ],
    whenToUse: [
      "结局是 time-to-event 且存在右删失。",
      "需要风险排序或个体生存曲线。",
      "随访长度不一，普通二分类会丢失时间信息。",
    ],
    limits: [
      "删失依赖未观测风险时估计会偏。",
      "Cox/DeepSurv 的比例风险假设可能失效，非线性网络也不会自动修复。",
    ],
    howToUse: [
      "画 cohort flow 与 KM 曲线，检查事件/删失时间。",
      "先 Cox 线性基线，再用 DeepSurv 证明非线性增益。",
      "检查 Schoenfeld/时间交互或分层诊断 PH 假设。",
      "按时间外测试并报告风险排序与绝对概率校准。",
    ],
    tuning: [
      "网络容量相对事件数而非总人数选择。",
      "ties 方法在大量离散事件时间下很重要。",
      "time horizon 必须有足够 at-risk 样本。",
    ],
    settings: [
      {
        name: "hidden layers",
        start: "一到两层小 MLP 与 Cox 对照。",
        adjust: "重复交叉验证稳定提升再加容量。",
      },
      {
        name: "regularization",
        start: "较强 L2/dropout 起步。",
        adjust: "事件少或 C-index 波动时加强。",
      },
      {
        name: "evaluation horizon",
        start: "选业务有意义且随访充分的时点。",
        adjust: "尾部风险人数过少则缩短或报告高不确定性。",
      },
    ],
    modifications: [
      "非比例风险可用时间交互、分层 Cox 或离散时间模型。",
      "竞争风险需建 cause-specific 或 cumulative incidence，不把其他事件简单删失。",
    ],
    pitfalls: ["把删失者标为负类。", "用 C-index 高就宣称 1 年风险概率准确。"],
    example:
      "100 人中随访结束 40 人无复发，这 40 人仍贡献截止前风险集；模型必须另做 1 年校准，不能只报 C-index。",
    compareTo: ["logistic-regression", "neural-networks", "xgboost"],
  },
  {
    id: "deep-ensembles",
    source: {
      label:
        "Lakshminarayanan et al.: Simple and Scalable Predictive Uncertainty Estimation (2016)",
      url: "https://arxiv.org/abs/1612.01474",
    },
    supplementarySources: [
      {
        label: "Mukhoti et al. · Deep Deterministic Uncertainty, comparison with ensemble MI",
        url: "https://arxiv.org/abs/2102.11582",
      },
      {
        label: "Ovadia et al. · Evaluating Predictive Uncertainty Under Dataset Shift",
        url: "https://arxiv.org/abs/1906.02530",
      },
      {
        label: "Guo et al. · On Calibration of Modern Neural Networks",
        url: "https://arxiv.org/abs/1706.04599",
      },
    ],
    title: "Deep Ensembles：平均都是 0.5，模型意见一致吗？",
    englishTitle: "Deep Ensembles and Predictive Uncertainty",
    category: "training",
    level: "进阶",
    duration: "12 分钟",
    icon: "⋮",
    summary:
      "同一个包裹，三个模型分别预测迟到概率。先算平均，再看每个模型有多犹豫、模型之间有多大分歧。",
    intuition:
      "把同一个神经网络从不同的随机权重开始，分别训练三次。每次得到的模型叫一个成员（Member）。成组使用这些模型，叫深度集成（Deep Ensembles）。哪怕训练数据一样，三个成员在新订单上也可能给出不同的概率。",
    introduction: {
      question: "只看到平均概率，漏掉了什么？",
      caption:
        "假设三个成员的意见权重相同。每个数都回答同一个问题，这一单迟到的概率是多少？",
      steps: [
        ["第一单", "三个模型都报 0.5。平均是 (0.5 + 0.5 + 0.5) ÷ 3 = 0.5。每个成员对迟到、准时都各给一半概率。"],
        ["第二单", "三个成员报 0.2、0.5、0.8。平均是 (0.2 + 0.5 + 0.8) ÷ 3 = 0.5。第一个更倾向准时，第三个更倾向迟到。"],
        ["比较差异", "第一单最高与最低的预测相差 0。第二单相差 0.8 − 0.2 = 0.6。看平均值会漏掉这种分歧（Disagreement）。"],
      ],
      explain:
        "在平均概率之外，再看模型编号会有帮助吗？第一单知道成员编号也没用。第二单知道是第一个还是第三个，迟到概率就从平均的 0.5 变成 0.2 或 0.8。沿用上一课的对数损失。按每个模型自己的概率计算平均损失，就得到它的熵（Entropy）。从平均预测的熵里减去三个模型各自熵的平均值，剩下的部分就是分歧，称为互信息（Mutual Information，MI）。",
      check: [
        "第二单换成 0.05、0.5、0.95，平均数和分歧各怎样变？",
        "平均仍为 0.5。最高与最低相差 0.90，分歧变大。三个成员在这单上分歧更大，仍需实际签收时间才能知道谁猜对了。",
      ],
      experiment:
        "先把 d 调到 0，再试 0.30 和 0.45。观察平均概率不动时，成员各自的犹豫和彼此的分歧怎样变化。",
    },
    core: "上一课在看到原文后，用 −ln(p) 量出一次预测的损失。现在包裹还没送到，先按模型自己给出的概率，把两种可能结果的损失加权平均。这个平均意外程度叫熵（Entropy）。知道成员编号以后，平均能消掉多少意外？这部分叫互信息（Mutual Information，MI），在这里用来衡量成员分歧。",
    equation:
      "迟到概率 p 的熵 H(p) = −p ln p − (1−p) ln(1−p)。等权平均概率 p̄ = Σ pₘ ÷ M。分歧 MI = H(p̄) − Σ H(pₘ) ÷ M。M 是成员数，自然对数对应的单位为 nat。",
    mechanicsSteps: [
      "先固定训练集、验证集、测试集和预处理。用不同随机种子（Seed）初始化成员和打乱训练样本。单独看每个成员的验证损失，确认没有发散，再比较它们对同一批订单的预测。",
      "模型输出的是原始分数（Logits）时，先分别转为概率。两个互斥类别可用 Softmax。比如第二单，按「准时、迟到」排列是 [0.8, 0.2]、[0.5, 0.5]、[0.2, 0.8]。逐列平均得到 [0.5, 0.5]。",
      "单看第一个成员。若迟到，损失 −ln(0.2) ≈ 1.6094。若准时，损失 −ln(0.8) ≈ 0.2231。按它自己的预测加权，H(0.2) ≈ 0.2 × 1.6094 + 0.8 × 0.2231 ≈ 0.5004。",
      "第三个成员把两种结果的概率对调，熵也等于约 0.5004。第二个成员最犹豫，H(0.5) ≈ 0.6931。三个熵取平均，得到约 0.5647，叫成员内平均熵（Within-member entropy）。",
      "再算平均分布的熵（Predictive entropy）。两单的 H(0.5) 都约为 0.6931。第一单成员内平均熵也这么大，差为 0。第二单用未舍入的数相减，MI ≈ 0.1285 nat。这是按等概率抽取成员、再按该成员分布抽取标签时，成员编号和标签之间的互信息。",
      "收到签收记录以后再检查。用真实结果算准确率和负对数似然（NLL）。检查预测迟到概率约为 0.8 的一批订单里是否真有约 80% 迟到，这叫校准（Calibration）。在熟悉的线路、信息有缺损的订单和新线路上分别报告结果。",
      "若改为预测迟到时长，就用全方差公式（Law of Total Variance）。成员各报均值 μₘ 和方差 σₘ²，总方差 = 平均 σₘ² + 平均 μₘ² − (平均 μₘ)²。例如两个成员均值为 2 和 6 分钟，各自方差都是 1 分钟²。总均值为 4 分钟，总方差为 1 + (4 + 36) ÷ 2 − 16 = 5 分钟²。只取成员均值的方差会漏掉其中的 1。",
    ],
    whenToUse: [
      "预测错误代价高、已有可靠单模型、还能承担多次训练和推理时，先看集成能否改善留出数据上的概率质量。",
      "需要比较近似贝叶斯方法（Bayesian Approximation）时，把相同计算预算下的深度集成作为基线。",
      "标注名额有限时，可以把成员分歧作为主动学习（Active Learning）或人工复核的候选排序依据。另查一部分低分歧样本，防止漏掉共同错误。",
      "例如给组织切片上的小区域（Bin）分配细胞归属时，先让三个模型对同一组候选细胞给出概率，再比较分歧。如果三个模型共用的候选名单漏了正确细胞，它们可能一致选错。按独立供体留出样本，分开检查边界和内部区域的错误。",
    ],
    limits: [
      "三个模型都没见过的新线路，可能让它们同时自信地猜错。低分歧不能排除分布外输入（Out of Distribution，OOD）。",
      "同样大小的 M 个模型需要约 M 倍参数存储和前向计算量。可以并行降低等待时间，但要另算显存和吞吐量。延迟预算紧时先比较校准后的单模型。",
      "这些分量只描述眼前这组模型形成的混合分布。独立训练的权重未必是从贝叶斯后验中抽出的样本，成员也可能遗漏其他合理解。不能直接把成员内熵当成真实数据噪声（Aleatoric Uncertainty），或用分歧代表全部认知不确定性（Epistemic Uncertainty）。",
    ],
    howToUse: [
      "从一个能复现的单模型开始，保存每个成员的参数文件（Checkpoint）、随机种子、预处理和标签顺序。核对确实加载了不同文件。",
      "3 个模型各预测 32 单、每单 2 类，按成员堆成 [3, 32, 2]。只沿第一个维度平均，得到 [32, 2]。逐行检查两类概率之和是否为 1。",
      "轮流拿掉一个成员（Member Dropout），重新平均剩余概率。在同一验证集上比较 NLL 和校准，判断系统是否过于依赖某个成员。",
      "假设人工只能看 10% 的订单。在验证集上按分歧排序，交出最高的 10%，计算剩下 90% 中的错误率（Selective Risk），并与随机复核、按最大概率从低到高复核比较。固定规则后到独立测试集和新线路上核验。",
    ],
    tuning: [
      "依次比较 M = 1、3、5。用同一批订单画 NLL、人工复核后的错误率和延迟曲线。若质量提升不足以抵消服务成本，保留更小的组合。",
      "成员几乎相同时先查种子和权重。确认训练独立后，可试对训练样本做有放回重采样（Bootstrap）或改变架构。多个订单属于同一客户时，按客户一起抽，验证集保持不变。",
      "集成过于自信时可尝试温度缩放（Temperature Scaling）。对平均概率取对数，除以正数 T，再做 Softmax。T = 1 保持原样，T 大于 1 使分布更平。用独立校准数据拟合 T，再检查新数据上的效果。",
    ],
    settings: [
      {
        name: "Ensemble Size · 成员数",
        start: "先留一个单模型基线，再训练到 3 个成员。",
        adjust: "先看验证收益与显存余量，再决定是否增加到 5 个。",
      },
      {
        name: "Diversity · 成员差异",
        start: "例如用 11、22、33 三个种子，分别初始化并打乱数据。",
        adjust: "若一个成员总和另外两个相反，先核对标签顺序、训练曲线和预处理。",
      },
      {
        name: "Aggregation · 如何合并",
        start: "分类先等权平均概率。回归同时保留每个成员的均值与方差。",
        adjust: "尝试不等权时让权重非负且总和为 1。用验证数据选权重，在独立测试上与等权结果比较。",
      },
    ],
    modifications: [
      "Snapshot Ensemble 在一次训练的不同时间保存多组权重，省下重复训练成本。相邻存档可能给出很相似的预测，要重新检查成员差异。",
      "知识蒸馏（Knowledge Distillation）让单个学生模型拟合集成给出的分布，节省推理计算。若只学平均分布，前两单的目标都是 0.5，学生就无法从这个目标恢复成员分歧。",
    ],
    pitfalls: [
      "对称的三个概率可能掩盖聚合错误。用两个成员的迟到概率 0.5 和 0.9 检查代码。正确的等权概率平均是 0.7。若把二分类 Logit（对数几率）0 和 ln 9 先平均，再过 Sigmoid，会得到 0.75。",
      "只凭一次预测没分歧就跳过风险检查。新线路可能同时超出所有成员的经验，仍要看外部验证和历史错误。",
    ],
    example:
      "换成两个模型。它们若分别报 0.1 和 0.9，平均是 0.5，预测熵约为 0.693147，成员内平均熵约为 0.325083，相减约为 0.368064 nat。若都报 0.5，预测熵不变，分歧却为 0。是否交给人工要看验证结果与代价。若希望输出一组候选答案，并控制漏掉真实类别的比例，下一课会介绍 Conformal Prediction。",
    compareTo: [
      "calibration-uncertainty",
      "conformal-selective-prediction",
      "neural-networks",
      "proper-scoring-rules",
      "variational-inference-elbo",
    ],
  },
  {
    id: "conformal-selective-prediction",
    source: {
      label:
        "Angelopoulos & Bates: A Gentle Introduction to Conformal Prediction (2021)",
      url: "https://arxiv.org/abs/2107.07511",
    },
    supplementarySources: [
      {
        label: "Geifman & El-Yaniv · Selective Classification for Deep Neural Networks",
        url: "https://arxiv.org/abs/1705.08500",
      },
      {
        label: "Tibshirani et al. · Conformal Prediction Under Covariate Shift",
        url: "https://arxiv.org/abs/1904.06019",
      },
    ],
    title: "Conformal Prediction：该保留几个答案？",
    englishTitle: "Conformal and Selective Prediction",
    category: "training",
    level: "高级",
    duration: "14 分钟",
    icon: "⊘",
    summary:
      "包裹可能今天、明天或更晚送达。用九笔已签收订单定一条筛选线，看看何时保留多个答案，何时交给人工复核。",
    intuition:
      "上一课把几个模型的预测取了平均。现在只看最后的概率，哪怕只有一个模型也能做。假如只报概率最高的那天，答错就完全错过了实际日期。允许多报一天，可能减少遗漏，也会让收件人更难安排时间。",
    introduction: {
      question: "保留今天和明天，怎样才算答对？",
      caption:
        "把新订单分成互斥的三类。A 是今天，B 是明天，C 是更晚。模型给出 0.60、0.30、0.10。",
      steps: [
        ["看旧订单", "一笔旧订单在预测的次日签收。模型当时给 B 的概率是 0.40。用 1 减去真实类别的概率，得到不符合度（Nonconformity Score）1 − 0.40 = 0.60。分数越大，实际结果越出乎模型的意料。"],
        ["定筛选线", "给九笔旧订单各算一个分数，从小到大排好。先取第八个分数 0.60 当上限 q。下面会算为什么取第八个。"],
        ["试新订单", "还不知道哪天到，就分别假设 A、B、C 为真。对应分数是 0.40、0.70、0.90。只有 A 不超过 0.60，所以先报今天。"],
      ],
      explain:
        "把上限放宽到 0.80，就会保留 A 和 B。保留下来的答案合称预测集（Prediction Set）。若明天签收，第二个集合包含真实答案，叫做覆盖。若后天签收，两个集合都漏掉了。接下来用 α 表示容许漏掉真实答案的比例。目标覆盖率就是 1 − α。",
      check: [
        "筛选线上限刚好是 0.40，还能留下今天吗？",
        "能。规则是小于或等于上限，今天的分数正好是 0.40。若把上限降到 0.30，三个分数都太大，得到空集，系统可以转人工复核。",
      ],
      experiment:
        "先选「实际明天到」，把 α 从 0.20 降到 0.10。找出换了哪笔旧订单做上限，为什么新订单的概率没变，明天却被保留了。",
    },
    core: "先留出一批有真实结果的订单做校准集（Calibration Set），把训练和调参都放在别的数据上。模型固定后，用这些订单确定筛选线。这种做法叫 Split Conformal Prediction。它调整答案集合的大小，无需把模型报出的概率改写成真实频率。",
    equation:
      "x 是输入，y 是候选类别，n 是校准样本数。分数 s(x,y) = 1 − p(y|x)。取名次 k = ⌈(n+1)(1−α)⌉，上限 q 为第 k 小的分数，k > n 时用 +∞。预测集 C(x) = {y : s(x,y) ≤ q}。可交换时，P(Y ∈ C(X)) ≥ 1−α。",
    mechanicsSteps: [
      "先定目标。α 是允许漏掉真实类别的概率上限（Miscoverage），例如 α = 0.20 对应至少 80% 的边际覆盖率（Marginal Coverage）。先固定评分规则。校准订单只读真实类别的概率，不要取三类中的最大值。",
      "为什么是 n + 1？把九笔校准订单和一笔新订单放在一起，想象它也签收了。如果十笔数据的联合分布在重新排序后不变，就称为可交换（Exchangeable）。没有并列时，新订单的真实分数落在十个名次上的机会相同。",
      "要覆盖至少八成，就要容下前八名。新分数只要不超过九笔旧订单的第八小，就能排进前八。若有并列，保留相等的分数可能多覆盖一些。实际预测时不需要新订单的真值。",
      "名次从 1 开始向上取整。α = 0.15 时，10 × 0.85 = 8.5，取第 9 名。若要求 α = 0.05，就要取第 10 名，九笔校准数据不够。此时设 q 为正无穷，保留全部类别。直接改取最大分数会丢掉所需保证。",
      "新订单逐类算 1 − p。分数不超过 q 等价于概率至少为 1 − q。把某个标签留下，并不等于模型给它的概率增加了。回归问题也能这样做。若校准分数是预测与真实时长之差的绝对值，q 为 2 小时，预测 6 小时就报区间 [4, 8] 小时。",
      "在独立测试集上数真实标签落入集合的次数，再除以测试总数。也报告平均集合大小、空集和全集比例。边际保证对校准集与新样本一起取平均。一次固定切分、某个地区或某个订单都可能偏离目标。",
    ],
    whenToUse: [
      "允许给出候选类别或时长区间，且有能代表未来的已标注样本。即使用的是只能读取预测结果的黑盒模型，也能做校准。",
      "需要单一结果时，再定何时拒答（Abstention）。例如只自动接受单元素集合（Singleton），其余交给人工。先看每天能复核多少单。",
    ],
    limits: [
      "时间或域变化可能破坏可交换性。分布外检测（Out-of-Distribution Detection，OOD）关心输入是否陌生。陌生输入也可能得到一个高分答案，空集或最大概率都不能可靠地单独判断 OOD。",
      "90% 的边际覆盖率不能保证每个类别、每个群体都达到 90%。若模型没学会区分类别，满足覆盖目标的集合可能宽到无法使用。",
      "只接受单元素集合会改变统计对象。被接受的订单中答错的比例叫 Selective Risk，必须在这些订单里重新计数。若全部拒答，该比例无定义。",
    ],
    howToUse: [
      "先按部署时的独立单位分训练、调参、校准和最终测试数据。做 Spatial 预测且目标是新 Donor 时，同一 Donor 的相邻 Bin 不能当成独立新 Donor。按 Donor 隔离后，还需按目标单位定义分数和覆盖事件。",
      "冻结预处理、模型和评分函数，只用校准集定 q。保留模型版本、校准日期、样本数和分位数名次。模型更新后重算分数。",
      "上线前用已知答案的小例子检查三个边界。分数刚好等于 q 要保留，所有分数都超线时要显示空集，所有分数都通过时要显示全集。",
      "按时间、站点、类别拆分独立测试结果。记录集合覆盖率、集合大小、自动接单比例、接单后的错误率与人工工作量。另用新域样本评估 OOD 检测。",
    ],
    tuning: [
      "固定分数时，减小 α 会让预测集保持或扩大。九个校准分数的名次很粗，0.10 和 0.15 都取第九名，滑块动了也可能没有标签进出。",
      "若集合普遍过大，先在开发数据上对比基础模型或评分规则，检查各类真实标签的分数分布，再用未参与选择的校准样本确定新阈值。",
      "若测试覆盖率突然下降，先核对真值、类别列顺序、取整和等号，再看测试样本量与域变化。用近期有标签的数据重新校准，并用之后独立的数据验证。",
    ],
    settings: [
      {
        name: "Miscoverage α · 容许漏掉的比例",
        start: "根据漏掉真实答案的代价预先定目标。90% 的目标对应 α = 0.10。",
        adjust: "用开发数据估计复核成本。避免根据最终测试表现来回改 α。",
      },
      {
        name: "Calibration Split · 校准样本",
        start: "确认来源与部署对象相符。若 α = 0.05，至少要有 19 个校准分数才有可能得到有限阈值。",
        adjust: "这只是名次下限。增加独立样本并检查不同切分下的波动。用滚动窗口更新时要重查时间漂移和可交换性。",
      },
      {
        name: "Abstention Rule · 拒答规则",
        start: "先用单元素集合自动接单，空集和多元素集合都交给复核。统计一天有多少单需要人工。",
        adjust: "在独立验证集比较不同策略的接单比例、接单错误率和复核量。优先查错集中在哪些群体。",
      },
    ],
    modifications: [
      "若目标是每个预先定义的组分别达到覆盖率，可尝试 Mondrian Conformal，按组计算各自的阈值。小组样本太少时可能只能返回全集。",
      "若只有输入分布变化而给定输入的标签分布稳定，可研究 Weighted Conformal。需要有重叠的输入范围和可靠的目标域与原域密度比，估计权重会引入额外误差。",
    ],
    pitfalls: [
      "反复用校准集挑模型会让阈值带上选模偏差。选完模型后另留一份独立校准集。",
      "同叫 Coverage，问的可能是两件事。预测集覆盖率问真值在不在集合中。拒答实验里的 Coverage 问有多少样本获得自动回答，分子不同。",
    ],
    example:
      "假设 100 单中，90 单给出多个日期且全包含真值。其余 10 单只给一个日期，其中 5 单答对。集合覆盖率为 (90 + 5) ÷ 100 = 95%。若只自动接受后 10 单，接单比例是 10 ÷ 100 = 10%，复核量是 90 单，而接单错误率是 5 ÷ 10 = 50%。同一批订单，三个问题要用不同的分子和分母。",
    compareTo: [
      "calibration-uncertainty",
      "deep-ensembles",
      "logistic-regression",
      "bayes-decision-thresholds",
      "quantile-regression",
    ],
  },
  {
    id: "causal-treatment-effects",
    source: {
      label: "Hernán & Robins: Causal Inference—What If (2020)",
      url: "https://www.hsph.harvard.edu/miguel-hernan/causal-inference-book/",
    },
    title: "DAG、Propensity 与 Treatment Effect：从预测到干预",
    englishTitle: "Causal DAGs and Treatment Effects",
    category: "classical",
    level: "高级",
    duration: "16 分钟",
    icon: "⇢",
    summary:
      "先用因果图写清混杂、碰撞点与时间，再用 propensity 或 outcome models 在可识别假设下估计平均与异质处理效应。",
    intuition:
      "预测谁会好转不等于知道给治疗会不会让他好转。因果问题比较同一个体在 treatment 与 no-treatment 两个无法同时观察的世界。",
    core: "潜在结果 Y(1),Y(0) 定义 treatment effect。观测数据识别通常需要 consistency、exchangeability 和 positivity。DAG 决定该控制哪些前置混杂，不能机械控制所有变量。propensity e(x)=P(A=1|X) 可用于 matching/weighting；doubly robust 联合 outcome 与 propensity。",
    equation: "ATE=E[Y(1)−Y(0)]; e(x)=P(A=1|X); w=A/e(X)+(1−A)/(1−e(X))",
    mechanicsSteps: [
      "明确 treatment、outcome、time zero、eligibility 与 estimand，画出变量发生时间。",
      "用 DAG 选择足以阻断 backdoor 的前置混杂，不调整 treatment 后 mediator 或 collider。",
      "在训练折估 propensity/outcome，检查 overlap、极端权重和加权后 covariate balance。",
      "估计 ATE/CATE 并用 bootstrap、negative controls 与 sensitivity analysis 表达不确定性和未测混杂风险。",
    ],
    whenToUse: [
      "问题是干预效果而非风险预测。",
      "随机实验不可用但有充分的前置混杂变量。",
      "要决定谁可能受益而不是谁本来风险高。",
    ],
    limits: [
      "未测混杂无法由更复杂模型自动消除。",
      "positivity 差时模型在无支持区域外推反事实。",
    ],
    howToUse: [
      "在看结果前定义 target trial 与 estimand。",
      "DAG 由领域与时间知识构建，不由相关矩阵自动发现。",
      "报告 overlap、balance 与 effective sample size。",
      "把 predictive validation 与 causal identification 检查分开。",
    ],
    tuning: [
      "propensity clipping 降方差但改变 estimand。",
      "CATE 模型复杂度受 treatment-arm 有效样本限制。",
      "cross-fitting 减少同样本拟合 nuisance 与 effect 的偏差。",
    ],
    settings: [
      {
        name: "estimand",
        start: "先明确 ATE、ATT 或 policy value。",
        adjust: "支持集不足时限制目标人群，而非强行外推。",
      },
      {
        name: "propensity bounds",
        start: "可视化分布，不先武断截断。",
        adjust: "极端权重时报告多种阈值敏感性。",
      },
      {
        name: "effect model",
        start: "线性/树 DR learner 基线。",
        adjust: "异质性有重复证据再增加深度模型。",
      },
    ],
    modifications: [
      "随机试验可直接估计平均效果，再用预先指定模型探索 heterogeneity。",
      "纵向 treatment 需要 g-methods 处理 time-varying confounding。",
    ],
    pitfalls: [
      "用 outcome 预测重要性宣称 treatment 因果作用。",
      "调整 collider 或 treatment 后变量制造偏差。",
    ],
    example:
      "高风险患者更常接受治疗，直接比较结局会低估治疗；先在共同支持人群平衡 treatment 前变量，再估计效应并报告权重敏感性。",
    compareTo: ["logistic-regression", "offline-rl", "xgboost"],
  },
  {
    id: "imitation-learning",
    source: {
      label:
        "Ross et al.: A Reduction of Imitation Learning to No-Regret Online Learning (2011)",
      url: "https://arxiv.org/abs/1011.0686",
    },
    title: "Behavior Cloning、DAgger 与 GAIL：从示范学策略",
    englishTitle: "Imitation Learning, DAgger, and GAIL",
    category: "reinforcement",
    level: "高级",
    duration: "15 分钟",
    icon: "➟",
    summary:
      "Behavior cloning 只看专家状态；DAgger 收集学习者访问状态的专家动作；GAIL 通过判别器让 occupancy measure 接近专家。",
    intuition:
      "照着专家历史开车，一旦自己偏离路线就会进入没见过的状态。DAgger 让学习者实际开，再请专家标注怎样纠正。",
    core: "BC 是监督学习，分布偏移导致误差随 horizon 累积。DAgger 迭代混合专家/学习者 rollout，把访问状态加入数据。GAIL 训练 discriminator 区分 expert 与 policy state-action，再用 RL 让策略骗过它；学到的是行为分布而非显式奖励。",
    equation:
      "D←D∪{(s,π*(s)):s∼dπ}; minπ maxD Eexpert logD(s,a)+Eπ log(1−D(s,a))",
    mechanicsSteps: [
      "先用专家 trajectories 按完整 episode 切分，训练 BC 并做 closed-loop rollout。",
      "DAgger 用当前/混合策略访问环境，专家为这些状态给动作，再聚合重训。",
      "逐轮降低专家混合比例，记录干预次数、状态覆盖和安全失败。",
      "GAIL 交替更新 discriminator 与 policy optimizer，并用真实任务回报/约束验证是否学到正确目标。",
    ],
    whenToUse: [
      "有高质量示范但难手写 reward。",
      "模拟器或安全环境中可查询专家纠正。",
      "机器人/控制中需要从示范初始化再强化。",
    ],
    limits: [
      "DAgger 需要专家在线标注学习者状态，可能昂贵或危险。",
      "GAIL 训练不稳定且可模仿表面行为，不保证目标语义。",
    ],
    howToUse: [
      "先建立 BC 和 expert performance 上界。",
      "评估必须 closed-loop，不只算动作分类准确率。",
      "定义专家查询、安全 override 和数据版本。",
      "按 episode seed/场景报告成功率与 intervention。",
    ],
    tuning: [
      "DAgger mixing schedule 平衡安全与覆盖。",
      "GAIL discriminator capacity/updates 过强会让 policy 梯度枯竭。",
      "entropy bonus 保持探索但可能降低精确控制。",
    ],
    settings: [
      {
        name: "expert mixing β",
        start: "从较高专家比例逐轮衰减。",
        adjust: "失败危险就慢降；覆盖不足且环境安全可快降。",
      },
      {
        name: "aggregation rounds",
        start: "每轮固定 rollout 数并看错误是否饱和。",
        adjust: "新状态仍频繁出现则继续收集。",
      },
      {
        name: "GAIL update ratio",
        start: "policy 与 discriminator 近似平衡。",
        adjust: "判别准确率长期接近 100% 时减少其更新或容量。",
      },
    ],
    modifications: [
      "safe DAgger 用不确定性触发专家接管。",
      "先 BC 再 offline/online RL，用示范提高初始安全与样本效率。",
    ],
    pitfalls: [
      "随机拆 trajectory 让相邻状态泄漏。",
      "只看 imitation loss，不运行策略看 compounding error。",
    ],
    example:
      "机械臂 BC 在标准起点成功率 90%，轻微偏移后 40%；DAgger 收集偏移状态的专家纠正后，闭环成功率提升，而动作准确率可能变化很小。",
    compareTo: ["offline-rl", "actor-critic", "model-based-rl"],
  },
  {
    id: "safe-rl-pomdp",
    source: {
      label: "Achiam et al.: Constrained Policy Optimization (2017)",
      url: "https://arxiv.org/abs/1705.10528",
    },
    title: "POMDP 与 Safe RL：看不全时仍守约束",
    englishTitle: "Partial Observability and Safe Reinforcement Learning",
    category: "reinforcement",
    level: "高级",
    duration: "15 分钟",
    icon: "⚑",
    summary:
      "用 belief 或 recurrent state 处理部分可观测性，用 CMDP 把奖励与成本分开，并在策略更新中限制安全成本。",
    intuition:
      "agent 看到的是带噪快照，不是完整世界；同时‘得高分’不能补偿一次不可接受事故，所以安全成本需要独立约束。",
    core: "POMDP 以 observation 替代真实 state，策略依赖 history 或 belief。CMDP 最大化 expected return，同时要求 Jc(π)≤d。Lagrangian 用 multiplier 权衡，CPO 类方法在 trust region 内近似满足成本约束；任何训练期保证都依赖模型与估计。",
    equation: "maxπ Jᵣ(π) s.t. Jc(π)≤d; L(π,λ)=Jᵣ(π)−λ(Jc(π)−d)",
    mechanicsSteps: [
      "区分隐藏 state、可见 observation、reward、cost 与硬约束。",
      "用 frame stack、RNN state 或显式 belief 汇总历史，并测试 state reset。",
      "分别估计 reward return 与 cost return/advantages，不能把成本简单混成奖励后隐藏。",
      "策略更新限制 KL/step，并更新 λ 或解约束子问题；在 worst-case scenarios 做独立安全测试。",
    ],
    whenToUse: [
      "传感器不足、延迟或噪声使当前观测不满足 Markov。",
      "存在碰撞、剂量或资源等不可交换约束。",
      "可在模拟器和受控阶段逐步上线。",
    ],
    limits: [
      "期望成本约束不等于每条轨迹都安全。",
      "稀有事故估计方差大，模拟器遗漏的 failure mode 无法被保证。",
    ],
    howToUse: [
      "先写 hard constraints 与可优化 cost 的区别。",
      "建立 rule-based safe baseline 和 emergency fallback。",
      "按 episode 记录 cost 分布、CVaR 和最差 cohort。",
      "从 offline/shadow 到小流量上线并保留人工 override。",
    ],
    tuning: [
      "cost limit d 应来自需求，不能为提升 reward 偷调。",
      "λ 学习率过大振荡，过小长期违反约束。",
      "recurrent horizon 与 burn-in 影响 belief 质量。",
    ],
    settings: [
      {
        name: "cost limit",
        start: "由系统安全规范预先固定。",
        adjust: "只有需求变化才改，并重新验证。",
      },
      {
        name: "Lagrange multiplier",
        start: "小正值与慢更新。",
        adjust: "持续违规提高；在边界剧烈振荡则减小步长。",
      },
      {
        name: "history / memory",
        start: "先 frame stack，再比较 GRU。",
        adjust: "需要更长隐藏信息且数据足够时增加记忆。",
      },
    ],
    modifications: [
      "shield 在动作执行前拦截已知不安全动作。",
      "risk-sensitive/CVaR 目标关注尾部成本，而非只看期望。",
    ],
    pitfalls: [
      "把负 reward 当作绝对安全保证。",
      "训练平均 cost 达标就忽略单次灾难轨迹。",
    ],
    example:
      "机器人 reward 鼓励速度，cost 记录碰撞；即使平均回报高，也要求碰撞率上限和 shield，且对传感器遮挡场景单独测试 recurrent policy。",
    compareTo: ["ppo", "offline-rl", "model-based-rl"],
  },
  {
    id: "quantization",
    source: {
      label:
        "Jacob et al.: Quantization and Training for Integer-Arithmetic-Only Inference (2017)",
      url: "https://arxiv.org/abs/1712.05877",
    },
    supplementarySources: [
      {
        label: "Nagel et al. · A White Paper on Neural Network Quantization",
        url: "https://arxiv.org/abs/2106.08295",
      },
      {
        label: "Xiao et al. · SmoothQuant",
        url: "https://arxiv.org/abs/2211.10438",
      },
    ],
    title: "Quantization：用整数怎样存下 −0.3？",
    englishTitle: "Post-Training Quantization and Quantization-Aware Training",
    category: "training",
    level: "进阶",
    duration: "13 分钟",
    icon: "▥",
    summary:
      "把模型的权重存成小整数，再从整数读回近似值。先用一个负数算出偏差，再看压缩后的模型能省多少空间，能否在目标设备上加速。",
    intuition:
      "想象一把从 −1 到 1 的尺，只能记录离刻度最近的编号。要保存 −0.3，可以记下 −2，前提是知道每一格代表多少。这种用有限个值近似原数的做法叫量化（Quantization）。",
    introduction: {
      question: "存了 −2，怎么知道原来大约是多少？",
      caption: "一组权重共用一把尺。每个权重用 4 位二进制数（4 bit）记录，刻度编号从 −7 到 7。",
      steps: [
        ["先算一格", "每个 bit 可以是 0 或 1，4 bit 有 16 种编码。本例为了让正负刻度对称，只用其中 15 种。0 到 1 有 7 段，每格长度 Scale = 1 ÷ 7。"],
        ["存成整数", "原数 −0.3 除以每格长度，得到 −2.1。它离 −2 比离 −3 近，所以存整数 −2。这一步叫舍入（Rounding）。"],
        ["读回来", "用编号乘每格长度，得到 −2 ÷ 7 ≈ −0.285714。这叫反量化（Dequantization）。读回值比原数大约 0.014286。"],
      ],
      explain: "若输入是 1.8，最近的合法刻度只能是 1。超出范围后把值限制在端点，叫截断（Clipping）。只增加位数，尺子的两端仍在 −1 和 1，超出的部分依然丢失。",
      check: [
        "从 4 bit 增加到 5 bit，−0.3 一定更准吗？",
        "5 bit 时正半轴有 15 格。−0.3 × 15 = −4.5，刚好在 −5 与 −4 中间。按本例的并列规则取 −4，读回约 −0.266667，绝对误差约 0.033333，反而更大。新网格更密，但旧刻度未必保留。",
      ],
      experiment: "选 −0.3，试 4 bit 和 5 bit，再选范围外的 1.8。找出哪种误差即使增到 8 bit 也消不掉。",
    },
    core: "权重（Weight）是训练学到的数，激活值（Activation）是网络处理某个输入时产生的中间数。两者都可以用整数表示。仿射量化（Affine Quantization）要保存每格长度 s 和零点 z。零点是实数 0 对应的整数编号。本例对称，z = 0。若用无符号整数，零点也可以放在中间，例如 s = 0.1、z = 128 时，编号 125 代表 −0.3。",
    equation: "原数 r → 整数 q = clip(round(r ÷ s) + z, qmin, qmax) → 读回值 r̂ = s × (q − z)。qmin 和 qmax 是允许存储的最小、最大整数。",
    mechanicsSteps: [
      "保留原始浮点模型作基线。先用验证集测任务指标、批大小为 1 的延迟和峰值内存。确认目标设备支持哪些位数、层和数据布局。第 20 课的 Mixed Precision 仍在用浮点数，这里要把数值映射到整数刻度。",
      "决定范围。权重已知，可以直接读取。静态量化中，激活值依赖输入，要用代表部署场景的样本估计范围。这也叫 Calibration。本课用它定数值刻度，上一课用带真值的分数定预测集上限。",
      "用 b 位对称量化时，本例最大编号 Q = 2^(b−1) − 1，最小编号 −Q，步长 s = 范围上限 ÷ Q。4 位用 −7 到 7，8 位用 −127 到 127。有些实现还使用最负的那个整数，核对导出的实际范围和半格舍入规则。",
      "逐个除以 s、舍入、限制在合法范围，再读回。4 位下，−1、−0.3、0.2、0.9 依次存成 −7、−2、1、6。读回误差用读回值减原数。平方后取平均，得到均方误差（MSE）约 0.001327。",
      "训练后量化（Post-Training Quantization，PTQ）先把训练好的模型直接转换。若误差太大且允许再训练，可做量化感知训练（Quantization-Aware Training，QAT）。前向用 Fake Quantization 模拟舍入后读回的值，反向常用 Straight-Through Estimator 在范围内近似传递梯度。训练时仍保留浮点权重。",
      "实际部署时，整数乘积常用更宽的类型累加，再按输出尺度转换。导出后在目标设备上测冷启动、稳定延迟、吞吐和分组质量。只做浮点模拟能看误差，不能证明整数运算会更快。",
    ],
    whenToUse: [
      "模型下载太大、设备内存装不下，或推理时间主要花在搬运权重上。先评估只压缩权重（Weight-only）的收益。",
      "目标 CPU 或边缘设备有高效整数算子时，可从权重和激活都用 INT8 的 PTQ 开始。若已有浮点基线，能直接测量速度与质量的变化。",
      "有代表性的训练数据和微调预算，且 PTQ 后的任务指标仍低于要求时，再比较 QAT。",
    ],
    limits: [
      "低位数需要运行时（Runtime）和计算内核（Kernel）支持。频繁还原浮点、重新排列数据或打包整数，可能抵消加速。",
      "少数极端值可能拉宽整层范围。LayerNorm、Softmax 或首尾层可能很敏感，要逐层验证是否保留较高精度。权重误差小也可能改变接近决策阈值的样本。",
    ],
    howToUse: [
      "先固定输入尺寸、预处理、设备与 Batch Size，保存基线结果。按耗时排序，确认准备量化的层确实占了主要时间。",
      "从非测试数据中挑选代表部署场景的输入。做图像任务时检查亮度、背景、稀有类别和采集来源。记录哪些层的激活经常超出范围。",
      "用相同输入逐层对比浮点输出与读回值。先定位误差突然变大的第一层，单独恢复这一层为浮点，观察验证指标是否恢复。",
      "确定方案后，在留出的独立测试集报告总体和各组的任务指标。在部署设备复测文件大小、峰值内存和端到端延迟。",
    ],
    tuning: [
      "整张量共用步长（Per-tensor）简单。若两个输出通道的最大绝对值分别是 1 和 10，4 位共用步长 10/7 时，小通道的 0.2 会变成 0。分通道（Per-channel）可让小通道用 1/7，保留更多细节，代价是额外的尺度和计算支持。",
      "先看最小值和最大值，再对比按分位数（Percentile）或分布差异选择的范围。范围过窄会截掉极端值，过宽会让中间刻度太粗。比较受损的样本是哪一组。",
      "QAT 可从低于原训练的学习率开始短程微调。若验证损失突然升高，先查尺度、截断比例和模拟规则是否与设备一致，再考虑延长训练。",
    ],
    settings: [
      {
        name: "Bit Width · 位数",
        start: "先测设备支持的 INT8。演示用 4 bit 便于手算。",
        adjust: "内存仍超限时再试更低位数。先保留敏感层为 FP16 或 FP32，记录额外转换开销。",
      },
      {
        name: "Calibration · 范围校准",
        start: "静态激活量化可先用几百个代表性输入，再逐步加样本，检查范围是否稳定。",
        adjust: "稀有场景掉点时补入对应来源的校准样本，保持最终测试集独立。只量化权重有时无需激活校准。",
      },
      {
        name: "Granularity · 共用刻度的范围",
        start: "硬件支持时先试权重按输出通道分别定步长，激活按运行时支持选择。",
        adjust: "若误差集中于少数通道，查极端值。速度不升则查运行时是否真的执行整数内核。",
      },
    ],
    modifications: [
      "动态量化（Dynamic Quantization）可在运行时根据当前激活定范围，适合输入变化较大的情形，也多了计算范围的开销。",
      "SmoothQuant 让某通道的激活除以一个因子，同时让对应权重乘以该因子。浮点乘积不变，把部分极端值的压力转到权重一侧，再评估量化收益。",
    ],
    pitfalls: [
      "一百万个 FP32 权重的原始数值占 4 MB，换成 INT8 占 1 MB。实际文件还有尺度、偏置和未转换的层，峰值内存还包括中间结果。",
      "反复用测试集选范围会让评估偏乐观。用校准样本估计范围，用验证集选方案，最后再跑独立测试。",
    ],
    example:
      "假设一个组织图像 CNN 量化后，小目标召回从 18/20 降到 14/20。先逐个比对哪些目标被漏掉，比较首层是否出现大量截断。固定其余层，单独恢复首层精度，再独立试扩大校准图像的亮度范围。分别测召回和延迟。若小目标来自同一张切片，还需要在独立切片上复查。下一课换一种压缩思路，看看如何训练更小的模型或删掉整组通道。",
    compareTo: ["mixed-precision", "distillation-pruning", "neural-networks"],
  },
  {
    id: "distillation-pruning",
    source: {
      label:
        "Hinton et al.: Distilling the Knowledge in a Neural Network (2015)",
      url: "https://arxiv.org/abs/1503.02531",
    },
    title: "Knowledge Distillation：小模型向大模型学什么？",
    englishTitle: "Knowledge Distillation and Structured Pruning",
    category: "training",
    level: "进阶",
    duration: "13 分钟",
    icon: "✂",
    summary:
      "给同一张图片打分。两个模型都选了猫，为什么还要让小模型继续学？先看三个类别的概率，再比较蒸馏和剪枝怎样降低部署成本。",
    intuition:
      "把已经训练好的模型叫 Teacher，把准备部署的小模型叫 Student。训练时让 Student 同时参考真实答案和 Teacher 对各个类别的判断，这叫知识蒸馏（Knowledge Distillation）。Teacher 通常只在训练时出现。",
    introduction: {
      question: "都猜对了猫，还差在哪里？",
      caption: "假设图里是一只猫。三个数依次对应猫、狗和汽车，先用普通的 Softmax 把模型的原始分数（Logits）变成概率。",
      steps: [
        ["真实答案", "猫的标签是 [1, 0, 0]。这种硬标签（Hard Label）只告诉模型正确类别。"],
        ["Teacher", "原始分数 [2, 0, −1] 先分别取指数，约为 [7.389, 1, 0.368]，再各自除以总和 8.757，得到约 [0.844, 0.114, 0.042]。这组三类概率叫软目标（Soft Target）。"],
        ["Student", "原始分数 [1, 0, 0]，概率约为 [0.576, 0.212, 0.212]。它也首选猫，但给狗和汽车同样的概率。Teacher 觉得这张图更像狗一些。"],
      ],
      explain: "温度（Temperature，T）是在取指数之前用来除每个分数的正数。T = 1 时就是普通的 Softmax。调到 2，Teacher 的分数先变成 [1, 0, −0.5]，概率变成约 [0.629, 0.231, 0.140]。最大的概率变小，其余类别更容易看清。Teacher 的偏好也可能有误，要用真标签验证。",
      check: [
        "把温度调到 4，汽车会超过狗吗？",
        "不会。除以同一正数，再取指数和归一化，保留了原来的大小顺序。温度很高时，三类概率会越来越接近各占三分之一。",
      ],
      experiment: "先试 T = 1，再试 2 和 4。比较猫的概率差，然后看推动 Student 改变分数的梯度为什么没有跟着缩小到零。",
    },
    core: "用 KL Divergence 衡量两个概率分布的差异。这里以 Teacher 的分布 q 为参照，Student 的分布记为 p。对每个类别算 q × ln(q/p)，再加起来。单项可以是负数，总和非负。两个分布相同时总和为零。",
    equation: "总损失 L = α × CE(真标签, Student 在 T=1 的概率) + (1−α) × T² × KL(q || p)。q 和 p 都用同一个蒸馏温度 T。α 是真实标签损失所占的权重。",
    mechanicsSteps: [
      "冻结 Teacher，按部署设备的内存和延迟选 Student。先只用真标签训练同样大小的 Student，留作基线。这里的交叉熵（Cross-Entropy，CE）等于真实类别概率的负对数。",
      "对同一张图分别计算两个模型的原始分数。核对类别顺序，再除以同一个温度 T 做 Softmax。若是语言模型，还要核对 Tokenizer 和预测位置。",
      "只看蒸馏这一项。在 T = 2 时，猫的 Teacher 概率约 0.629，Student 约 0.452。猫这一项为 0.629 × ln(0.629 ÷ 0.452) ≈ 0.207。加上狗和汽车的项，KL 约 0.07415，乘 4 后约 0.29661。",
      "对 Student 的原始分数求导。未乘 T² 时梯度为 (p − q) ÷ T。温度高时，概率差也通常随 1/T 缩小，因此常乘 T² 补偿。补偿后猫的梯度约为 2 × (0.452 − 0.629) ≈ −0.354。若直接对分数做梯度下降，会把猫的分数往上推。实际训练更新网络参数。",
      "按 α 把真标签损失和蒸馏损失合起来，更新 Student。验证和部署时通常只跑 Student，并把温度恢复到 1。对照只用真标签的基线，看各组表现是否真的改善。",
      "剪枝（Pruning）是另一种压缩方法。非结构化剪枝把个别权重置零。结构化剪枝移除整条通道、Attention Head 或 Block，重建更小的计算图后微调。可以先剪枝再蒸馏，最后重新导出，在目标设备上测质量、大小、内存和延迟。",
    ],
    whenToUse: [
      "部署时只能运行小模型，但训练时能调用更强的 Teacher，或已有对齐的输出分数。优先比较蒸馏与只用硬标签。",
      "已有模型，且设备能明显加速更窄的矩阵运算时，尝试结构化剪枝。",
      "上一课的量化改变数值表示。这里也可以先训练或剪出小模型，再单独验证量化的收益。",
    ],
    limits: [
      "Student 太小、输入缺失关键信息或 Teacher 对某组样本常犯错时，模仿可能无益。",
      "大量零权重仍可能存放在原尺寸矩阵中。没有稀疏计算支持，推理时仍会执行这些乘法。",
    ],
    howToUse: [
      "固定输入、训练预算、数据切分和设备目标。先算只用真标签的 Student，再看它与 Teacher 的差距。",
      "在验证集上改变一个设置，比较各类别召回、校准和损失。对比时保留 Student 架构和预处理。",
      "逐层删除一小组通道，同步修改下游通道数和残差连接。短程微调，再检查哪一组数据退化最多。",
      "导出紧凑模型，确认推理不依赖 Teacher。用独立测试集复查，并报告真实设备上固定批大小的耗时和内存。",
    ],
    tuning: [
      "先比较 T = 1、2、4。若目标过于集中，试着提高温度。若接近均匀，检查各类差异和梯度，避免只看最高概率。",
      "先看两项损失各自产生的梯度。α 增大时更依赖标签，α = 1 就回到硬标签基线。两项系数相等也不保证梯度大小相等。",
      "用相同设备比较剪枝比例、延迟和任务质量。若通道更少但速度没变，检查实际矩阵形状和设备偏好的通道倍数。",
    ],
    settings: [
      {name:"Temperature · 温度", start:"训练先取 T = 2，与 1 和 4 对照。", adjust:"两端温度必须一致。若梯度突然变小，检查 T²、批次平均和类别求和的顺序。"},
      {name:"Hard Loss Weight · 真标签权重", start:"试 α = 0.5 并保留 α = 1 的基线。", adjust:"Teacher 在关键群体上系统性出错时，提高 α 并单看这个群体的验证结果。"},
      {name:"Structured Pruning · 结构化剪枝", start:"先在一个耗时层试删 10% 的输出通道，微调后再试 20%。", adjust:"若验证指标恶化或延迟不降，恢复该层并对比其他瓶颈层。"},
    ],
    modifications: [
      "可匹配中间特征或注意力图。维数不同时，先定义如何把特征对齐。进入本课的 Cross Modal Distillation 实验，试着打乱配对。",
      "已有较大 ResNet 时，可以让更窄的网络学习它的输出。另做一组先剪枝再蒸馏的对照，检查是否恢复丢失的能力。",
    ],
    pitfalls: [
      "训练时裁剪的区域不一致、顺序错位或标签索引不同，都会让 Student 模仿错误对象。",
      "只把参数置零就报告速度提升。先从导出的模型核对结构，再实测延迟。",
    ],
    example:
      "换成 Spatial 项目。假设训练时同一区域有 H&E 和 RNA，部署时只有 H&E。Teacher 可以使用 RNA 学习区域特征，Student 只读配对图像。先按 Donor 切分，再在训练集里对齐区域。对比正确配对、打乱配对和只用图像标签的 Student，在独立 Donor 上都只给 Student 图像。即使训练损失很低，也不能断言它能恢复图像中缺乏线索的 RNA 信号。下一课把选出的模型导出，核对线上输入和预测。",
    compareTo: ["quantization", "transfer-lora", "resnet"],
  },
  {
    id: "model-serving-monitoring",
    source: {
      label:
        "Sculley et al.: Hidden Technical Debt in Machine Learning Systems (2015)",
      url: "https://papers.nips.cc/paper/5656-hidden-technical-debt-in-machine-learning-systems",
    },
    title: "导出、服务与监控：让训练结果在真实系统中成立",
    englishTitle: "Model Export, Serving, and Monitoring",
    category: "training",
    level: "进阶",
    duration: "15 分钟",
    icon: "⌁",
    summary:
      "同一个模型，离线算一次只要 100 毫秒，线上为什么可能要等 550 毫秒？从请求到达、排队、计算到返回，逐段找原因。",
    intuition:
      "上一课训练出更小的 Student。把它接到应用中，每来一张图就返回一次预测，这叫模型服务（Model Serving）。模型文件只保存了部分信息。归一化、类别顺序和版本也要一致。即使算出的类别完全正确，返回太慢也会影响使用。",
    introduction: {
      question: "第二张图什么时候算完？",
      caption: "一个 Worker 是一次处理一个请求的执行单元。假设每隔 50 毫秒到一张图，处理一张需要 100 毫秒。",
      steps: [
        ["第 1 张", "时刻 0 到达，马上开始，时刻 100 完成。等待 0，耗时 100 毫秒。"],
        ["第 2 张", "时刻 50 到达，等到 100 才能开始，时刻 200 完成。从到达到完成的延迟（Latency）是 200 − 50 = 150 毫秒。"],
        ["第 10 张", "时刻 450 到达，900 开始，1000 完成。排队等了 450 毫秒，加上计算的 100 毫秒，共 550 毫秒。"],
      ],
      explain: "十张图的延迟从 100 到 550，每次多 50，平均为 325 毫秒。把延迟从小到大排序，按 Nearest Rank 算第 95 百分位（p95），10 × 0.95 = 9.5，向上取整取第 10 个，正好是 550。样本很少时，这个数很容易受单次慢请求影响。",
      check: ["换成两个独立 Worker，第 3 张还需要排队吗？","不用。第 2 张在时刻 50 交给第二个 Worker。第 3 张到达的时刻是 100，第一个 Worker 刚好空出来。若请求突然集中到达或两个 Worker 争用同一块 GPU，结果就可能不同。"],
      experiment: "先从 1 调到 2，比较平均延迟和 p95，再试 3。观察排队时间降到零后，多一个 Worker 还能省掉哪段时间。",
    },
    core: "export 需固定 input signature、dynamic axes、dtype 与算子支持。服务需 batching、timeout、fallback 和版本路由。监控分为 system metrics、data quality/drift、prediction distribution、delayed performance 与 cohort guardrails；drift 是调查信号，不自动等于质量下降。",
    equation:
      "total latency = queue + preprocess + inference + postprocess + network; SLI measured per version and cohort",
    mechanicsSteps: [
      "把训练预处理与后处理封装成版本化函数，建立 golden inputs/outputs。",
      "导出 ONNX/目标 runtime，比较 eager 与 exported outputs、dynamic shapes 和异常输入。",
      "在目标硬件测冷启动、p50/p95/p99、batch=1 与吞吐；设置 timeout、fallback 和 canary。",
      "上线记录模型/特征版本、输入摘要、预测和反馈 join key，按时间与 cohort 监控并演练回滚。",
    ],
    whenToUse: [
      "任何要离开 notebook 的模型。",
      "多团队共享特征、runtime 或在线反馈。",
      "需要持续更新、审计或回滚。",
    ],
    limits: [
      "没有及时标签时只能监控 proxy，不能直接知道准确率。",
      "分布统计正常也可能发生 Concept Drift 或系统性偏差。",
    ],
    howToUse: [
      "先写 serving contract 与 SLO。",
      "用生产样本建立 shadow/canary 比较。",
      "每次发布绑定数据、代码、权重与 schema 版本。",
      "告警必须指向负责人、阈值理由与响应动作。",
    ],
    tuning: [
      "batch window 在吞吐与单请求延迟间权衡。",
      "dynamic shape 范围越宽，编译优化越难。",
      "drift 阈值应由历史正常波动和行动成本确定。",
    ],
    settings: [
      {
        name: "batching",
        start: "低延迟先 batch=1，记录队列。",
        adjust: "吞吐不足再加短 batching window 并约束 p99。",
      },
      {
        name: "canary traffic",
        start: "从极小比例与可回滚 cohort 开始。",
        adjust: "system 和 quality guardrail 稳定后逐步扩大。",
      },
      {
        name: "monitor windows",
        start: "分钟级系统、日级数据、标签到达后性能。",
        adjust: "按业务季节性与反馈延迟设置多时间窗。",
      },
    ],
    modifications: [
      "champion/challenger 在 shadow 中持续比较。",
      "无法获得标签时加入人工抽检与 targeted review。",
    ],
    pitfalls: [
      "只监控 HTTP 200 和平均延迟。",
      "训练与服务各自实现 tokenizer/normalization。",
    ],
    example:
      "模型 A 离线更准，但线上 p99 超时触发空结果；完整监控会同时显示队列、fallback 率、输入 drift 与延迟标签性能，而不是只看平均 accuracy。",
    compareTo: ["quantization", "mixed-precision", "data-leakage"],
  },
];
