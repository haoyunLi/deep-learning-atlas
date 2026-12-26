// Each transfer check changes one assumption of an existing question.
// These short, ungraded checks are intentionally separate from study progress.
export type ExerciseVariation = {
  question: string;
  options: [string, string, string];
  answer: 0 | 1 | 2;
  steps: [string, string];
};

export const exerciseVariations: Record<string, ExerciseVariation> = {
  "knn-mechanism": {
    question:
      "kNN 回归的 3 个邻居目标值为 [2, 4, 9]。把等权平均换成权重 [3, 1, 1] 的加权平均，预测是多少？",
    options: ["5", "3.8", "19"],
    answer: 1,
    steps: [
      "加权求和得到 3 × 2 + 1 × 4 + 1 × 9 = 19。",
      "除以权重和 5 得 3.8。最小目标值的权重变大，预测从 5 向 2 移动。",
    ],
  },
  "knn-decision": {
    question:
      "kNN 的两列特征已用训练集统计量做好缩放。k = 1 时训练集几乎全对，验证集随个别噪声点剧烈变化。接下来比较什么？",
    options: [
      "在验证集比较几个更大的 k",
      "让每个测试点单独拟合缩放器",
      "把原始长度单位再改一次",
    ],
    answer: 0,
    steps: [
      "当前症状是预测依赖单个邻居。先固定特征与切分，只改 k。",
      "比较验证误差及其波动。k 太大也会混入其他类别，所以保留小 k 作为对照。",
    ],
  },
  "expectation-maximization-mechanism": {
    question:
      "E-step 中，某个样本的前两项未归一化权重为 0.12、0.08。再加入第三个成分，权重为 0.20。第一个 responsibility 变成多少？",
    options: ["0.60", "0.12", "0.30"],
    answer: 2,
    steps: [
      "三个候选共享分母 0.12 + 0.08 + 0.20 = 0.40。",
      "第一个成分占 0.12 / 0.40 = 0.30。它的原始分数没变，新增候选改变了归一化结果。",
    ],
  },
  "em-objective-diagnostics-mechanism": {
    question:
      "Gaussian mixture 有两个样本 x = [0, 2]，把第一成分对它们的 responsibilities 改成 [0.6, 0.2]。M-step 更新后第一成分的均值是？",
    options: ["0.4", "0.5", "1.0"],
    answer: 1,
    steps: [
      "第一个成分的有效样本数为 0.6 + 0.2 = 0.8。两个数来自不同样本，无需加成 1。",
      "用加权和除以有效样本数，(0 × 0.6 + 2 × 0.2) / 0.8 = 0.5。",
    ],
  },
  "spatial-assignment-mechanism": {
    question:
      "一个 bin 只有两个候选 cell，cost = [0.2, 1.2]。把两项 cost 同时加 3，再按 exp(−cost) 归一化，第一个 cell 的 responsibility 怎么变？",
    options: ["仍约 0.731", "变成 0.5", "缩小到原来的 exp(−3) 倍"],
    answer: 0,
    steps: [
      "两个未归一化权重都乘了 exp(−3)。约掉共同因子后，第一项仍是 1 / (1 + exp(−1)) ≈ 0.731。",
      "两个候选的相对偏好没变。若要识别两者都不合适的 bin，还需要背景候选或独立的拒绝规则。",
    ],
  },
  "spatial-assignment-decision": {
    question:
      "把固定 cost 表的 bin-to-cell 匹配改为允许付费查询疑难 bin 的新观测。观测会改变候选概率，预算只够查询两次。什么因素使 sequential decision 值得评估？",
    options: [
      "候选数量大",
      "输出是 soft assignment",
      "本次查询会改变下一次可用的信息和预算",
    ],
    answer: 2,
    steps: [
      "两次查询相互依赖。首个观测会更新信息，首个动作也消耗预算。",
      "先用 greedy 查询作基线，再比较能规划后续动作的策略。存在序列依赖也不能保证 RL 更优。",
    ],
  },
  "attention-mechanism": {
    question:
      "两个 logits 原本都是 0。只给第一项加 ln 3，第一项的 softmax 权重是多少？",
    options: ["1/2", "3/4", "1/4"],
    answer: 1,
    steps: [
      "取指数得到 [3, 1]，只有第一项变了。",
      "第一项权重为 3 / (3 + 1) = 3/4。给全部 logits 加同一常数才会在归一化时抵消。",
    ],
  },
  "attention-heads-mechanism": {
    question:
      "保持 d_model = 512，V 的总投影宽度也固定为 512。把它从均分给 8 个 heads 改为均分给 16 个。每个 head 的 V 维度和拼接后的总维度是多少？",
    options: ["64 和 1024", "32 和 256", "32 和 512"],
    answer: 2,
    steps: [
      "从固定的 512 维里等分出 16 份，每份是 32 维。",
      "拼接后 16 × 32 = 512。若只固定 d_model，拼接后再用输出投影改变宽度也可行。本题还固定了 V 的总宽度。",
    ],
  },
  "transformer-mechanism": {
    question:
      "现在做单个 token 的 decode，query 长度固定为 1。已有 KV cache 长度从 L 变为 2L，仅读取这些缓存时，attention score 元素数变成几倍？",
    options: ["2 倍", "4 倍", "不变"],
    answer: 0,
    steps: [
      "对一个 head，当前 query 只产生一行分数。与缓存的 L 个 keys 配对时是 1 × L。",
      "改成 1 × 2L 后元素数翻倍。整段 prefill 同时增加了行数和列数，才有平方关系。",
    ],
  },
  "reinforcement-learning-mechanism": {
    question:
      "动作 A 立刻得 3 后结束。动作 B 立刻得 0，下一步确定得 4 后结束。只把折扣 γ 从 0.9 降到 0.5，哪个 return 更大？",
    options: ["B", "两者一样", "A"],
    answer: 2,
    steps: [
      "A 的 return 是 3，B 的 return 是 0 + 0.5 × 4 = 2。",
      "此时 A 更高。原来 γ = 0.9 时 B 能得到 3.6。只比较未折扣的总奖励会漏掉这次选择反转。",
    ],
  },
  "ppo-mechanism": {
    question:
      "保留 r = 1.4 和 ε = 0.2，只把 advantage 从 +2 改成 −2。PPO-Clip 的单样本目标 min(rA, clip(r, 1−ε, 1+ε)A) 是多少？",
    options: ["−2.4", "−2.8", "+2.4"],
    answer: 1,
    steps: [
      "未裁剪项是 1.4 × (−2) = −2.8，裁剪项是 1.2 × (−2) = −2.4。",
      "min 取 −2.8。提高负 advantage 动作的概率会让目标变差，这一方向仍受惩罚。",
    ],
  },
  "cohort-design-mechanism": {
    question:
      "预测日仍为 t₀，horizon 为 14 天，只把 gap 改为 0。沿用左开右闭的约定，哪天的事件会计入标签？",
    options: ["第 14 天", "预测时点 t₀", "第 15 天"],
    answer: 0,
    steps: [
      "起点是 t₀ + 0，终点是 t₀ + 0 + 14 天。",
      "窗口是 (t₀, t₀ + 14 天]，右端点包含在内。lookback 只影响从哪里开始查历史特征。",
    ],
  },
  "gcn-mechanism": {
    question:
      "路径 1—2—3 上每个节点都有自环，特征为 [2, 0, 4]，W = 1。把 symmetric normalization 换成按行取均值，中心节点激活前是多少？",
    options: ["6/√6", "2", "3"],
    answer: 1,
    steps: [
      "中心行包含两个邻居和自己，共 3 项。按行归一化后每项权重都是 1/3。",
      "结果是 (2 + 0 + 4) / 3 = 2。若按对称归一化，还要用到发送节点的度数。",
    ],
  },
  "gat-mechanism": {
    question:
      "两个候选的特征仍为 1 与 3。把 logits 都设为 0，softmax 加权和是多少？",
    options: ["0", "2.5", "2"],
    answer: 2,
    steps: [
      "同分的两个候选经 softmax 后各得 1/2 的权重。",
      "输出为 1/2 × 1 + 1/2 × 3 = 2。分数为零的边仍能传递信息。",
    ],
  },
  "bio-graph-construction-mechanism": {
    question:
      "同一 section 中 A、B、C 位于 0、3、10 μm。另一 donor 的 D 位于 0 μm。构建无自环的组织内 radius graph，半径从 4 改为 8 μm，哪些点相连？",
    options: ["A—B 与 B—C", "仅 A—B", "A—B、B—C 与 A—D"],
    answer: 0,
    steps: [
      "同一 section 的三组距离分别是 3、7 和 10 μm，前两组进入半径。",
      "D 来自独立坐标系。即便坐标数字相同，也不能用它建立这条组织内物理边。",
    ],
  },
  "bio-gcn-propagation-mechanism": {
    question:
      "两个相连节点都有自环，Sx 给每个节点取两者的平均值。第一步得到 x = [1, 9]，再做一步 0.8x + 0.2Sx。两个节点的 feature gap 变成多少？",
    options: ["8", "0", "6.4"],
    answer: 2,
    steps: [
      "第二轮输入是 [1, 9]。Sx 再次得到 [5, 5]，新特征为 [1.8, 8.2]。",
      "gap 从 8 缩到 8.2 − 1.8 = 6.4。这个例子里每层保留上层差值的 80%，叠层仍会持续平滑。",
    ],
  },
  "bio-gcn-propagation-decision": {
    question:
      "模型层数不变，只移除疑似跨 boundary 的边后，rare-type recall 回升。接下来怎样区分边的位置和单纯减少边数的影响？",
    options: ["直接增加层数", "对照随机移除等量边并重复抽样", "只看训练 loss"],
    answer: 1,
    steps: [
      "固定 split、特征和训练方法。对照组随机删等量边，条件允许时再匹配节点度数。",
      "在独立 section 对比 boundary 与内部区域的 recall 变化。只有定向删边更稳定地改善边界时，才支持位置因素的解释。",
    ],
  },
  "bio-gat-attention-mechanism": {
    question:
      "同一 target 的 logits = [ln 2, 0, 0]，τ = 1。只改第二条边，把 messages 从 [1, 4, 0] 改成 [1, 1, 0]。softmax 加权后的总 message 是多少？",
    options: ["0.75", "1.5", "0.5"],
    answer: 0,
    steps: [
      "logits 固定，所以权重仍是 [0.5, 0.25, 0.25]。",
      "逐项相乘得到 [0.5, 0.25, 0]，和为 0.75。相同 attention 可以对应不同的实际贡献。",
    ],
  },
  "bio-gat-attention-decision": {
    question:
      "一个 target 原有两条同分边。旧边的 logits 不变。新增两条边，四条边的 logits 完全相同，一起做 softmax。每条旧边的 attention 会怎样？",
    options: ["保持 1/2", "降为 1/4", "两条旧边的权重都归零"],
    answer: 1,
    steps: [
      "把共同的 logit 记作 z。原来每条边占 exp(z) / (2 × exp(z)) = 1/2，加入两条同分边后占 1/4。",
      "旧边分数完全没变。跨 section 中看到权重下降时，要先检查候选集合和归一化分母。",
    ],
  },
  "bio-graphsage-sampling-mechanism": {
    question:
      "20 个邻居中只有 1 个 rare neighbor。改为均匀、有放回地独立抽 5 次，一次都没抽到它的概率是？",
    options: ["75%", "约 22.6%", "约 77.4%"],
    answer: 2,
    steps: [
      "每次漏掉它的概率都是 19/20。抽取后放回，下一次仍面对相同候选。",
      "连续漏掉五次的概率为 (19/20)⁵ ≈ 77.4%。允许重复抽中同一邻居，会略微减少覆盖。",
    ],
  },
  "bio-count-vae-mechanism": {
    question:
      "固定 gene 的 mean μ = 4，只把 NB inverse dispersion θ 从 4 调到 8。新的 variance 是多少？",
    options: ["6", "8", "4"],
    answer: 0,
    steps: [
      "代入 Var = μ + μ²/θ，得到 4 + 16/8 = 6。",
      "θ 越大，额外方差越小。在这个参数化下，θ 趋于无穷时方差趋近均值 4。",
    ],
  },
  "bio-contrastive-design-mechanism": {
    question:
      "一个 positive 排在首位，后面是两个 negatives。把 exp(s/τ) 从 [2, 1, 1] 同比例变为 [6, 3, 3]。InfoNCE loss 怎样变化？",
    options: ["升到 ln 3", "仍是 ln 2", "降到 0"],
    answer: 1,
    steps: [
      "positive 的归一化概率仍是 6 / (6 + 3 + 3) = 1/2。",
      "取 −ln(1/2) 仍得 ln 2。统一缩放全部指数项与加入一个新的 negative 对分母的影响不同。",
    ],
  },

  // Computer vision
  "cnn-mechanism": {
    question:
      "输入宽 32，kernel 宽 3，stride = 2，两侧各 padding 1。只把 dilation 从 1 改成 2，标准 Conv2d 输出宽是多少？",
    options: ["16", "15", "17"],
    answer: 1,
    steps: [
      "3 个采样点之间有 2 个间隔。间隔改为 2 后，有效核宽为 1 + 2 × (3 − 1) = 5。",
      "补齐后宽为 34。能完整放下的窗口数是 ⌊(34 − 5) / 2⌋ + 1 = 15。仍用核宽 3 会多算一个位置。",
    ],
  },
  "vit-mechanism": {
    question:
      "ViT 输入保持 224 × 224，patch 不重叠且不加特殊 token。把 patch 边长从 16 减到 8，每个 head 的完整 attention score 矩阵元素数变成几倍？",
    options: ["2 倍", "4 倍", "16 倍"],
    answer: 2,
    steps: [
      "每边 patch 数从 14 到 28。整张图的 token 数从 196 到 784，变为 4 倍。",
      "每个 query 都与所有 keys 配对。行列各增为 4 倍，矩阵元素数增为 16 倍。4 倍只算了一条轴。",
    ],
  },
  "unet-decision": {
    question:
      "同一批接触的细胞仍只有前景和背景标签。任务从逐个计数改为估计视野内前景面积占比，先评估哪个方案？",
    options: [
      "保留二分类 U-Net，比较预测与标注的前景占比误差",
      "先补齐每个对象的 ID，只看计数误差",
      "固定按每个连通区域一个细胞，报告实例召回率",
    ],
    answer: 0,
    steps: [
      "目标只依赖前景像素总数。对每张图分别用前景像素数除以视野内总像素数，与标注占比比较。",
      "两块相邻前景即使连在一起，面积也可能完全正确。计数和实例召回会惩罚这类合并，却回答不了占比偏差有多大。",
    ],
  },
  "detection-metrics-nms-mechanism": {
    question:
      "两个框 A、B 的 IoU 为 0.391，A 分数更高，NMS 阈值为 0.3，两个框都已通过分数筛选。只把 B 改成另一类别，按类别分别执行 Greedy NMS，最后保留哪些？",
    options: ["仅 A", "仅 B", "A 与 B"],
    answer: 2,
    steps: [
      "按类别先分组，每组现在只有一个框。A 和 B 均为本组最高分。",
      "两框不参与同一轮抑制。只留 A 的推理把同一个阈值错误地应用到了跨类别框对上。",
    ],
  },

  // ML and evaluation
  "xgboost-mechanism": {
    question:
      "XGBoost 某叶的梯度和 G = 4、Hessian 和 H = 2，学习率 η = 0.3。无其他约束，只把 L2 正则 λ 从 1 提到 4。该叶对 raw score 的增量是多少？",
    options: ["−0.2", "−2/3", "−0.4"],
    answer: 0,
    steps: [
      "先算叶权重 −G / (H + λ) = −4 / 6 = −2/3。λ 增大让分母变大。",
      "再乘学习率 0.3 得 −0.2。−2/3 漏了 shrinkage，−0.4 沿用了旧 λ。",
    ],
  },
  "class-imbalance-mechanism": {
    question:
      "10,000 个样本有 100 个阳性。模型原来全判阴性。现在只降低阈值，找回 80 个阳性，同时错报 120 个阴性。阳性 recall 与 precision 分别是多少？",
    options: ["40% 与 80%", "80% 与 40%", "80% 与 98.6%"],
    answer: 1,
    steps: [
      "100 个真实阳性中找回 80 个，recall = 80 / 100 = 80%。",
      "被判为阳性的有 80 + 120 = 200 个，precision = 80 / 200 = 40%。98.6% 是全体样本的 accuracy，分母不同。",
    ],
  },
  "bayes-decision-thresholds-mechanism": {
    question:
      "分类器给出正类概率 0.3。判对成本为 0，误报成本为 2，漏报成本为 8。只把人工复核的固定总成本从 1 提高到 1.6，哪种动作的期望成本最低？",
    options: ["人工复核", "直接判负", "直接判正"],
    answer: 2,
    steps: [
      "判正时误报概率为 0.7，期望成本 0.7 × 2 = 1.4。判负时漏报概率为 0.3，期望成本 0.3 × 8 = 2.4。",
      "1.4 小于复核的 1.6，改为判正。照搬 0.5 阈值会忽略漏报成本比误报高。",
    ],
  },
  "pca-decision": {
    question:
      "训练集内拟合 PCA，第一主成分解释 95% 方差。只把保留维度从 1 改成 2，同一分类器的验证 recall 明显上升。怎样判断第二方向是否稳定有用？",
    options: [
      "按 95% 方差阈值直接舍弃第二方向",
      "固定切分，在各训练折重拟合 PCA 和分类器，配对比较验证 recall",
      "把测试集也用于挑选主成分数以减小估计波动",
    ],
    answer: 1,
    steps: [
      "PCA 只看特征方差。低方差方向也可能恰好把两类分开，单次 recall 上升也可能来自抽样波动。",
      "在相同折比较保留 1 维与 2 维的 recall 差值。把测试集用于选维度会失去独立的最终检查。",
    ],
  },

  // Agent reasoning and evaluation
  "agent-reliability-budgets-mechanism": {
    question:
      "一次模拟工具调用独立成功的概率为 0.8，成功立即停止。把最多尝试次数从 3 次减到 2 次，均包含首次。最终成功率和期望调用次数是多少？",
    options: ["96% 和 1.2 次", "96% 和 2 次", "80% 和 1.2 次"],
    answer: 0,
    steps: [
      "只有连续失败两次才失败。概率为 0.2 × 0.2 = 0.04，因此成功率为 96%。",
      "第一次一定调用，第二次只在首次失败时发生。期望为 1 + 0.2 = 1.2 次。把尝试上限当均值会高估预算。",
    ],
  },
  "agent-evaluation-mechanism": {
    question:
      "同一任务共运行 5 次，其中 3 次成功。把抽取次数从 2 改为 3，在已记录的 5 次中均匀、不放回抽取。至少成功一次和三次全成功的概率分别是多少？",
    options: ["93.6% 与 21.6%", "100% 与 10%", "90% 与 30%"],
    answer: 1,
    steps: [
      "失败记录只有 2 条，不可能抽出 3 条失败记录。因此至少成功一次的概率为 100%。",
      "从 5 条中选 3 条有 10 种组合，恰好三条成功只有 1 种。0.6³ = 21.6% 对应独立重复抽样，与这里的不放回抽样不同。",
    ],
  },
  "hybrid-retrieval-reranking-decision": {
    question:
      "问答结果漏掉关键文档。只改变一条诊断证据，现在确认文档已进入初检前 20，重排后位列第 8，生成器只读取前 5。最能定位问题的对照是什么？",
    options: [
      "保持最终前 5 不变，只增加初检候选数",
      "不改输入，只改变生成温度",
      "固定候选和生成器，把关键文档换到前 5，比较回答与引用",
    ],
    answer: 2,
    steps: [
      "关键证据已经被召回，但在重排截断时丢失。先保留相同阅读预算，用关键文档替换前 5 中的一项。",
      "若回答和引用明显改善，优先查重排与截断。只扩初检且固定最终输入，生成器仍看不到这份证据。",
    ],
  },
  "agent-state-checkpoints-decision": {
    question:
      "模拟工作流中 A、B 都基于 revision 7 计算。A 已提交为 8。只改一条规则，B 的结果现在是可合并的独立新增项，系统提供原子版本检查。如何保留 A 和 B？",
    options: [
      "B 直接把预期版本改为 8，写入基于 7 的整份旧快照",
      "重新读取 8，合并 B 的新增项，按版本 8 条件提交",
      "丢弃 B 的新增项，把版本冲突记为成功",
    ],
    answer: 1,
    steps: [
      "B 手里的完整快照没有 A 的更新。只改版本号会让过时内容通过比较，覆盖已经提交的变化。",
      "在新快照上应用明确允许合并的增量，再条件提交。若版本又变化，就重新核对，避免把冲突当成功。",
    ],
  },

  // Training dynamics
  "batch-normalization-mechanism": {
    question:
      "训练时 BatchNorm2d 的 NCHW 输入原为 [8, 32, 16, 16]。只把 batch 降到 1，不做跨设备同步。一个通道的均值由多少个值计算？",
    options: ["1", "8192", "256"],
    answer: 2,
    steps: [
      "固定一个通道后，剩下的统计轴为 N、H、W。现在有 1 × 16 × 16 = 256 个值。",
      "8192 混入了其他通道。batch 为 1 也仍有空间位置可用，但这些位置可能高度相关，不能视作 256 张独立图。",
    ],
  },
  "gradient-clipping-mechanism": {
    question:
      "真实梯度 g = [3, 4]，阈值为 2。只把 global L2 norm clipping 改为每个分量独立截到 [−2, 2]，结果和新 L2 范数是多少？",
    options: ["[2, 2]，范数 √8", "[1.2, 1.6]，范数 2", "[2, 2]，范数 2"],
    answer: 0,
    steps: [
      "3 和 4 都超过 2，逐分量截断后得到 [2, 2]。",
      "向量长度为 √(2² + 2²) = √8，大于 2。只有全局范数裁剪才按统一系数 2/5 缩放到 [1.2, 1.6]。",
    ],
  },
  "learning-rate-schedules-mechanism": {
    question:
      "每个 epoch 从 400 改成 401 个 micro-batch，仍累积 4 次更新一次，训练 10 个 epochs。每个 epoch 末尾都单独更新不足 4 个的余量，不跳步。按 optimizer update 计的日程共有几步？",
    options: ["1,000 步", "1,003 步", "1,010 步"],
    answer: 2,
    steps: [
      "每个 epoch 包含 100 组完整累积和 1 组余量，共 101 次更新。",
      "每轮都结清，10 × 101 = 1,010。先算 4,010 再除以 4 并向上取整，会把不同轮次的余量拼在一起。",
    ],
  },
  "mixed-precision-decision": {
    question:
      "同一 FP16 实验中，只改变首次异常的位置。forward 全部有限，首次 Inf 出现在乘 65536 后的 backward，同一批数据用较小缩放倍数则正常。该如何验证并处理？",
    options: [
      "照常提交含 Inf 的梯度，再降低下一步学习率",
      "跳过本次更新，降低 loss scale，复查 unscale 后的梯度与 FP32 参照",
      "继续增大 loss scale，观察 Inf 是否自行消失",
    ],
    answer: 1,
    steps: [
      "同一输入只在高 scale 的反传中出现 Inf，提示放大后的中间梯度超出表示范围。降低 scale 是直接对照。",
      "先跳过非有限更新，再核对还原尺度后的结果。学习率在梯度计算之后生效，无法挽救已经溢出的梯度。",
    ],
  },

  // Language model inference and evaluation
  "kv-cache-mechanism": {
    question:
      "32 层，T = 4096，8 个 KV heads，head_dim = 128，每元素 2 字节。只把 batch 从 1 增到 3，各序列都存满 T，互不共享前缀。K 和 V 共占多少 MiB？",
    options: ["1,536 MiB", "768 MiB", "512 MiB"],
    answer: 0,
    steps: [
      "一条序列同时存 K 与 V。2 × 32 × 4096 × 8 × 128 × 2 字节 = 512 MiB。",
      "三条独立序列共 3 × 512 = 1,536 MiB。768 MiB 漏算了 K 或 V 中的一份，512 MiB 只计了单条序列。",
    ],
  },
  "grouped-query-attention-mechanism": {
    question:
      "固定 8 个 query heads、每个 head 的维度、长度和精度。GQA 的 KV heads 从 2 改成 4。相对于 8 个 KV heads 的标准 MHA，缓存元素数占几分之几？每组共享几个 query heads？",
    options: ["1/4，每组 4 个", "1/2，每组 2 个", "1/2，每组 4 个"],
    answer: 1,
    steps: [
      "缓存存的是 K 和 V。相同条件下大小正比于 KV heads 数，所以占 4 / 8 = 1/2。",
      "8 个 query heads 分给 4 组，每组 2 个。把共享数固定在 4 沿用了修改前的分组。",
    ],
  },
  "language-model-evaluation-mechanism": {
    question:
      "4 个有效目标 token 原先的正确标签概率都为 0.25。只把最后一个的概率降到 1/64，其余不变。按平均 token NLL 计算，新的 perplexity 是多少？",
    options: ["19", "约 5.22", "8"],
    answer: 2,
    steps: [
      "4 个正确标签概率连乘为 (1/4)³ × (1/64) = 1/4096。",
      "PPL = 4096 的四次方根 = 8。19 是先求每个概率的倒数再取算术均值，忽略了 NLL 在对数空间取平均。",
    ],
  },
  "retrieval-augmented-generation-decision": {
    question:
      "同一批 RAG 问题的回答正确率很低。只改一项诊断结果，换成人工核对且足以回答的短证据后，正确率仍低。下一轮先做哪组对照？",
    options: [
      "固定原检索结果，增加同义词扩展",
      "固定正确证据，核查实际输入是否完整，再对比原文摘取和自由回答",
      "只扩大检索库并提高召回数量",
    ],
    answer: 1,
    steps: [
      "送入正确证据仍失败，扩大候选集合无法解释这一现象。先确认序列化、模板或截断有没有让证据消失。",
      "若能摘取原文却答错，再查组合推理和评分规则。若摘取也失败，就优先排查证据读取。",
    ],
  },

  // RL and policy evaluation
  "q-learning-mechanism": {
    question:
      "保持 Q(s,a) = 2、r = 1、γ = 0.9、α = 0.5。只把样本改成真正的终止转移，不是超时截断。即使缓存里下一状态的最大 Q 为 4，本次更新后 Q(s,a) 是多少？",
    options: ["1.5", "3.3", "1"],
    answer: 0,
    steps: [
      "真正终止后没有未来回报，TD target 只有即时奖励 1。沿用缓存中的 4 会错误地继续 bootstrap。",
      "更新为 2 + 0.5 × (1 − 2) = 1.5。直接写成 1 又忽略了学习率。",
    ],
  },
  "double-dqn-mechanism": {
    question:
      "非终止转移，r = 0，γ = 1，下一状态的 target Q = [2, 6]。只把 online Q 从 [5, 4] 改为 [5, 7]。Double DQN 更新用的 target 是多少？",
    options: ["2", "7", "6"],
    answer: 2,
    steps: [
      "online 网络现在偏好第二个动作，因为 7 大于 5。",
      "由 target 网络读取第二个动作的值，0 + 1 × 6 = 6。7 来自选动作的网络，2 则沿用了旧动作。",
    ],
  },
  "off-policy-evaluation-mechanism": {
    question:
      "4 条日志的 importance weights 从 [4, 0, 0, 0] 改为 [2, 1, 1, 0]。权重总和不变，按 ESS = (Σρ)² / Σρ² 计算，新的 ESS 是多少？",
    options: ["4", "8/3", "3"],
    answer: 1,
    steps: [
      "权重和为 4，平方和为 2² + 1² + 1² = 6，所以 ESS = 16 / 6 = 8/3。",
      "3 只数了非零项。第一条仍有较大权重，因此有效样本数低于三个等权样本。",
    ],
  },
  "off-policy-evaluation-decision": {
    question:
      "在某状态，目标策略总选 A。只把旧策略选 A 的概率从 0 改为 0.001。日志里该状态出现 1,000 次，恰好 1 次选 A。如何判断这部分的离线估计？",
    options: [
      "已有理论支持，但唯一匹配样本的权重为 1,000，应报告覆盖与不确定性",
      "出现过 A 就足以稳定比较两种策略",
      "仍然完全没有支持，重要性权重必定无定义",
    ],
    answer: 0,
    steps: [
      "旧策略概率已大于 0。唯一匹配项的比值为 1 / 0.001 = 1,000，其他动作在该状态的目标概率为 0。",
      "这部分只有一个样本承载全部权重，估计对它的奖励极敏感。有支持解决了分母为零的问题，却没有保证精度。",
    ],
  },

  "segmentation-task-metrics-decision": {
    question:
      "显微图任务从估计总数改为准确定位每个细胞。GT 有 10 个对象，预测把其中 2 个合并成 1 个，又把另 1 个拆成 2 个，其余均正确。仅看总数误差为零，该补什么评价？",
    options: [
      "按专家标注做一对一实例匹配，另报 merge 和 split",
      "只提高前景 Dice 的计算精度",
      "只按视野报告细胞总数的绝对误差",
    ],
    answer: 0,
    steps: [
      "合并让数量少 1，拆分让数量多 1，预测仍有 10 个。总数误差抵消，逐个对象的边界和身份仍然有错。",
      "按预先规定的重叠标准做一对一匹配，再查多对一和一对多的重叠。即使所有前景像素都正确，前景 Dice 也无法揭示这些实例错误。",
    ],
  },
  "layer-normalization-decision": {
    question:
      "Transformer 输入为 [B, T, D]，每个 token 单独做 LayerNorm。现在只把序列左端补齐到更长的 T，同一 token 的输入向量和模型参数不变，刚过 LayerNorm 的值却明显变化。先检查什么？",
    options: [
      "把 γ 和 β 全部冻结",
      "检查推理时是否更新了 BatchNorm 的 running mean",
      "检查是否错误地把时间轴和 padding 位置也纳入均值与方差",
    ],
    answer: 2,
    steps: [
      "沿最后的 D 维计算时，固定 token 的统计量只取决于该向量。加长其他位置不会改动它的归一化结果。",
      "直接核对 normalized_shape 和归约轴。若连 T 一起求均值，补齐值就会参与计算。冻结仿射参数修复不了统计轴错误。",
    ],
  },
  "agent-workflows-decision": {
    question:
      "模拟报告流程原来总是 retrieve → extract → validate。现在只增加一种情况，若唯一的必填字段缺失，就按固定模板请求补充并等待。目标是可复核且调用次数可预测，先怎样改？",
    options: [
      "在现有流程加入缺失检查、等待状态和明确的恢复条件",
      "让多个 Agent 独立猜测缺失字段并多数投票",
      "让规划器反复检索，直到能自行补出字段",
    ],
    answer: 0,
    steps: [
      "唯一新增分支有明确触发条件，能用字段检查直接判定。缺失时保存进度，收到补充后再验证。",
      "用完整输入和缺失输入分别测试路径与调用次数。重复检索或投票都不能替代所要求的补充信息，还会让预算更难预测。",
    ],
  },
};
