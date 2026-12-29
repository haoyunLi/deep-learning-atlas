import type { Lesson } from "./lessons";

export const trainingLanguageExpansionLessons: Lesson[] = [
  {
    id: "batch-normalization",
    source: {
      label: "Ioffe & Szegedy, Batch Normalization (2015)",
      url: "https://arxiv.org/abs/1502.03167",
    },
    supplementarySources: [
      {
        label: "PyTorch · BatchNorm2d",
        url: "https://docs.pytorch.org/docs/stable/generated/torch.nn.modules.batchnorm.BatchNorm2d.html",
      },
      {
        label: "PyTorch · Evaluation Mode and Gradient Modes",
        url: "https://docs.pytorch.org/docs/stable/notes/autograd#evaluation-mode-nn-module-eval",
      },
    ],
    title: "BatchNorm：同一个值，为什么换一批样本就变了？",
    englishTitle: "Batch Normalization",
    category: "training",
    level: "进阶",
    duration: "11 分钟",
    icon: "≋",
    summary:
      "第一张图保持不变，只换第四张图。训练时第一张图的输出也跟着变，评估时通常不变。用四个数算清原因。",
    intuition:
      "上一课改的是样本在损失里占多大分量。现在回到算损失之前。网络中间层输出的数叫激活值（Activation）。一张图可以有多张特征图，每张特征图占一个通道（Channel）。把几张图一起送进网络，便得到一批样本（Batch）。BatchNorm 在训练时把同一通道的值放在一起，算每个值离平均水平有多远。",
    introduction: {
      question: "输入是 1，输出为什么会是负数？",
      caption:
        "只看一个通道。假设每张图在这个通道只有一个数，四张图依次给出 1、2、3、4。先不做额外的缩放和平移。",
      steps: [
        [
          "找中心",
          "平均值 μ = (1 + 2 + 3 + 4) / 4 = 2.5。第一张图比平均值低 1.5。",
        ],
        ["减去中心", "四个差值分别是 −1.5、−0.5、0.5、1.5。它们相加等于 0。"],
        [
          "量分散程度",
          "先把差值平方，再取平均。方差 v = (2.25 + 0.25 + 0.25 + 2.25) / 4 = 1.25。开平方得到标准差，约 1.118。",
        ],
      ],
      explain:
        "标准化时，把差值除以标准差。第一张图低于平均值，得到负数。绝对值告诉你相差约几个标准差。",
      check: [
        "把第一张图的差值 −1.5 除以标准差，得到多少？",
        "约 −1.3416。实际计算用 −1.5 / √(1.25 + 0.00001)。根号里的小数 ε 让四个值完全相同时也不会除以零。",
      ],
      experiment:
        "保持第一张图的值为 1。先把第四个值从 4 调到 10，再调到 0。比较训练（Train）和评估（Eval）两行，找出哪一行始终不变。",
    },
    core: "Batch Normalization（BN）先按通道标准化，再让网络学会怎样缩放和平移结果。训练时，每批数据都有自己的均值和方差。评估时，默认改用训练期间积累的统计量（Running Statistics）。BN 常能让优化更容易，原因不能简单归结为消除层内输入分布的变化（Internal Covariate Shift）。",
    equation:
      "训练时 μ = mean(x)，v = mean((x − μ)²)。每个通道分别算 y = γ (x − μ) / √(v + ε) + β",
    mechanicsSteps: [
      "从四个数换到卷积网络（CNN）。输入形状 [N,C,H,W] 分别指样本数、通道数、高和宽。若形状是 [8,32,16,16]，取第一个通道，合并 8 张图上各 16 × 16 个位置的数值。共 2,048 个数，算出一对均值和方差。重复 32 次，得到 32 对统计量。",
      "对每个通道，先减均值，再除以 √(v + ε)。试把原例换成 [1,3,5,7]。均值变为 4，方差变为 5。四个偏差的绝对值和标准差都变成原来的两倍，所以忽略 ε 时，标准化结果仍约为 [−1.342,−0.447,0.447,1.342]。",
      "每个通道都有一个缩放系数 γ 和一个偏移量 β，通常从 1 和 0 开始。若学到 γ = 2、β = 1，第一项约为 2 × (−1.342) + 1 = −1.684。加了偏移后，整批结果的平均值也会从 0 变成 1。",
      "训练时有两种更新。反向传播算出输入和 γ、β 的梯度，优化器用梯度更新可学习参数。同通道的样本共用均值和方差，梯度也相互影响。另一边，BN 自己维护 running_mean 与 running_var 两个缓冲区（Buffer），不靠梯度更新。",
      "为什么有时除以 4，有时除以 3？回到 [1,2,3,4]，四个偏差的平方和是 5。PyTorch 在本次训练前向计算中用 5 / 4 = 1.25（有偏方差）。要从样本估计总体方差时，还得考虑均值也是用这四个数算出来的。四个偏差之和固定为 0，知道前三个就能推算第四个，只有 3 个自由度。PyTorch 更新 running_var 时用 5 / (4 − 1) ≈ 1.6667（独立同分布假设下的无偏估计）。若旧值是 1，momentum = 0.1，更新后约为 0.9 × 1 + 0.1 × 1.6667 = 1.0667。",
      "验证和部署时调用 model.eval()，默认读取已保存的均值与方差，沿用学到的 γ、β。若创建时设 track_running_stats=False，评估时也会按当前批次重新计算。下一课看 LayerNorm 怎样让单个样本内部的特征互相比。",
    ],
    whenToUse: [
      "训练图像分类或检测模型时，若每个通道有足够多且有代表性的观测，BN 是常见选择。用预训练的 CNN 做微调，可先沿用原模型的 BN。",
      "需要理解为什么同一图像在不同 batch、训练模式与评估模式下预测不同。",
    ],
    howToUse: [
      "先标注维度。卷积输出 [N,C,H,W] 用 BatchNorm2d(C)，全连接网络的 [N,D] 用 BatchNorm1d(D)。两者都把第二维当通道数。",
      "从已有架构的 Conv→BN→activation 顺序开始；BN 的 β 已能提供偏移，紧邻 BN 的卷积通常可关闭 bias。",
      "训练调用 model.train()。验证调用 model.eval() 并用 torch.no_grad() 关闭梯度记录。两步各有用途。保存 model.state_dict() 时一起保留均值、方差和批次数。",
      "在固定图像上比较单独预测与加入其他图像后的 eval 输出，确认其没有意外依赖同批样本。",
      "小数据微调先比较冻结 BN 统计量与重新估计的验证结果；冻结参数梯度不会自动停止 running statistics 更新。",
    ],
    tuning: [
      "统计可靠性取决于 N × H × W 以及样本相关性。同一患者切出的许多相邻图块仍然可能很相似。",
      "先检查 Train 和 Eval 模式再改 momentum。若历史统计量波动大，可降低新一批的权重。这会减慢更新，也不会直接降低训练前向计算的波动。数据分布明显变化时，可在独立的训练或适配数据上重估统计量。",
      "ε 太小在近常量通道上放大数值误差；沿用预训练配置，再用激活范围和验证表现判断调整。",
    ],
    settings: [
      {
        name: "statistics axes / 统计轴",
        start: "NCHW 按 N、H、W 归一化，每通道独立。",
        adjust:
          "若换 NHWC 或输入序列，先转换布局或使用匹配的层，避免把长度当通道。",
      },
      {
        name: "momentum / 移动平均",
        start:
          "PyTorch 可从默认 0.1 开始，每批保留 90% 旧统计量，加 10% 新估计。它和优化器的动量参数用途不同。",
        adjust:
          "小 batch 波动大时试更低权重；更换框架时核对 momentum 定义是否相反。",
      },
      {
        name: "ε / train–eval",
        start: "沿用模型 ε，例如 1e−5，并在验证前显式 eval()。",
        adjust:
          "出现异常值查方差和精度；微调时分别决定是否更新 γβ 与运行统计量。",
      },
    ],
    modifications: [
      "多 GPU 可用 SyncBatchNorm 跨设备聚合统计，但会引入通信开销。",
      "每卡 batch 很小或 batch 组成变化很大时比较 GroupNorm；Transformer token 表示通常用 LayerNorm 或 RMSNorm。",
      "部署时可将固定统计量的 BN 折叠进相邻卷积权重与偏置，验证数值误差后减少算子。",
    ],
    limits: [
      "非独立样本、小统计集合或训练部署域不一致时，估计的均值方差可能失效。",
      "对自回归序列沿时间轴混合统计可能引入未来信息；直接套用图像 BN 设计不适合所有语言模型。",
    ],
    pitfalls: [
      "把 requires_grad=False 当成冻结整个 BN；它只冻结参数，训练模式下 buffers 仍会更新。",
      "验证忘记 eval()，导致 batch 顺序影响结果且验证数据污染 running statistics。",
      "用增大梯度累积次数来解决 BN 小 batch 问题；累积梯度不会合并各次 forward 的统计量。",
    ],
    example:
      "微调图像模型时每卡只能放 2 张图片：先固定预训练 BN 统计量作为基线，再比较 SyncBatchNorm 或 GroupNorm。记录同一验证集上的结果，不能仅用训练 loss 选方案。",
    compareTo: ["layer-normalization", "cnn", "regularization"],
  },
  {
    id: "layer-normalization",
    source: {
      label: "Ba, Kiros & Hinton, Layer Normalization (2016)",
      url: "https://arxiv.org/abs/1607.06450",
    },
    supplementarySources: [
      {
        label: "PyTorch · LayerNorm",
        url: "https://docs.pytorch.org/docs/stable/generated/torch.nn.LayerNorm.html",
      },
      {
        label: "PyTorch · RMSNorm",
        url: "https://docs.pytorch.org/docs/stable/generated/torch.nn.RMSNorm.html",
      },
      {
        label: "Zhang & Sennrich, Root Mean Square Layer Normalization (2019)",
        url: "https://arxiv.org/abs/1910.07467",
      },
      {
        label:
          "Xiong et al., On Layer Normalization in the Transformer Architecture (2020)",
        url: "https://proceedings.mlr.press/v119/xiong20b.html",
      },
    ],
    title: "LayerNorm：每个 token 自己定标尺",
    englishTitle: "Layer Normalization & RMSNorm",
    category: "training",
    level: "进阶",
    duration: "10 分钟",
    icon: "⊜",
    summary:
      "两行不同的输入，为什么能得到完全相同的输出？先算清每行的均值和方差，再试试省略减均值这一步。",
    intuition:
      "上一课的 BatchNorm 在训练时把同一通道的多个样本放在一起算。这次把一段文字切成小块，每块叫一个 Token。模型用一行数表示它，每个数是一个特征（Feature）。常见的 Transformer 用 LayerNorm 在一行之内做比较。第一行变了，第二行仍然用自己的均值和方差。",
    introduction: {
      question: "第二行每个数都大 1，为什么输出一样？",
      caption:
        "两个 Token 各有三个特征。A 是 [1, 3, 5]，B 是 [2, 4, 6]。这里先固定缩放系数 γ = 1、偏移量 β = 0。",
      steps: [
        [
          "逐行求均值",
          "A 的均值是 (1 + 3 + 5) / 3 = 3。B 的均值是 (2 + 4 + 6) / 3 = 4。",
        ],
        [
          "各减各的均值",
          "A 得到 [1 − 3, 3 − 3, 5 − 3]，B 得到 [2 − 4, 4 − 4, 6 − 4]。两行都变成 [−2, 0, 2]。",
        ],
        [
          "除以同样大小的分母",
          "两行的方差都是 (4 + 0 + 4) / 3 = 8/3。把差值逐个除以 √(8/3 + 0.00001)，两行的结果都是 [−1.2247, 0, 1.2247]（近似值）。",
        ],
      ],
      explain:
        "一整行加上同一个数，均值也加上这个数。相减时两者抵消，方差和输出都不变。只改其中一项就不同了。",
      check: [
        "把 A 的最后一项从 5 改为 2。A 的中间一项还是 3，它的输出会继续等于 0 吗？",
        "不会。它变成了正数。新均值是 2，差值为 [−1, 1, 0]，方差为 2/3。中间一项变成 1 / √(2/3 + 0.00001) ≈ 1.2247。B 的三个输出都没变。",
      ],
      experiment:
        "把 b 调到 2，走到第 3 步核对 A 行的第二格。再回到 5，看看第 4 步换成 RMSNorm 后，中间一项为什么不再是 0。",
    },
    core: "Layer Normalization（LN）先选定哪些数共用一次统计，再减均值、除以带保护项 ε 的标准差，最后逐个特征缩放和平移。Root Mean Square Layer Normalization（RMSNorm）直接用原值计算均方根，只做缩放。两者都能逐个 Token 计算，无需保存 BatchNorm 那样的历史统计量。",
    equation:
      "同一行内，μ = mean(x)，v = mean((x − μ)²)。LN 第 i 项 = γᵢ(xᵢ − μ) / √(v + ε) + βᵢ。RMSNorm 第 i 项 = γᵢxᵢ / √(mean(x²) + ε)",
    mechanicsSteps: [
      "把一批句子写成 [B,T,D]。B 是句子数，T 是每句的 Token 数，D 是每个 Token 的特征数。形状 [2,3,4] 有 2 × 3 = 6 行。LayerNorm(4) 对每行的 4 个数算一对均值和方差，保留维度时两张统计表的形状都是 [2,3,1]。",
      "取其中一行 [1,1,3,3]。均值为 2，方差为 (1 + 1 + 1 + 1) / 4 = 1。这里用特征数 4 作分母。标准化后约为 [−1,−1,1,1]。同一个均值和分母用于该行全部特征，这种自动扩展叫广播（Broadcasting）。",
      "每个特征都有自己的 γ 和 β，靠反向传播学习。六行共用 4 个 γ 和 4 个 β。若第一项学到 γ₁ = 2、β₁ = 0.5，它的输出约为 2 × (−1) + 0.5 = −1.5。此时整行均值未必为 0。",
      "把同一行交给 RMSNorm。先把原数平方，均方是 (1 + 1 + 9 + 9) / 4 = 5。γ 全为 1 时，输出约为 [0.447,0.447,1.342,1.342]。没减均值，所以小于均值的正数也仍为正。",
      "再看放置位置。把子层记作 F，残差连接（Residual Connection）把输入 x 加回子层结果。Pre-LN 先把标准化后的值送进 F，再得到 x + F(LN(x))。Post-LN 先加起来，再算 LN(x + F(x))。前者让 x 有一条直接传到下一层的路径，后者连相加的结果一起标准化。",
      "训练和推理都用这一行当下的数值。只要传入这一层的向量和参数相同，逐个 Token 解码或整段计算，LN 对该位置的结果就一致。前面的 Attention 可以让不同 Token 互相影响，所以这一条独立性只针对归一化本身。",
    ],
    whenToUse: [
      "序列长度不一、同批样本经常变化，或一次只处理一个 Token 时，可用逐行 LN。它不依赖大批量样本来估计均值和方差。",
      "新建 Transformer 时，若希望保留对整行平移的响应，可对比 RMSNorm。若沿用预训练模型，先保留原有层类型、参数和位置。",
    ],
    howToUse: [
      "在 PyTorch 中，输入 [B,T,D] 时用 nn.LayerNorm(D, eps=1e-5)。要复现上面的两行，输入形状取 [1,2,3]，D 取 3。",
      "验证实现时，先把每行的均值减掉，再除以 √(v + ε)。手写方差用 x.var(dim=-1, correction=0, keepdim=True)，确保分母是 D。",
      "保持有效 Token 的输入向量不变，只改另一行，检查有效行的输出。用 Mask 屏蔽补齐长度的占位符（Padding），避免它们参与注意力和损失计算。",
      "训练和评估复用这层，无需更新移动平均。整网验证时仍要用 model.eval()，例如 Dropout 会随模式改变。",
      "换成 nn.RMSNorm(D, eps=1e-5) 做对照时，先固定数据、优化器和残差位置，再比较重新训练后的验证损失、速度和显存占用。",
    ],
    tuning: [
      "先核对 normalized_shape。若错写成 LayerNorm([2,3])，开头两行的 6 个数共用均值 3.5。把 b 从 5 改成 2，均值降到 3，B 也被影响。自回归模型这样混合前后位置还会泄漏未来信息。",
      "深层网络训练不稳时，记录每次残差相加前后的向量长度和梯度大小。找到首次突增的位置，再比较学习率、初始化和残差布局。",
      "各项非常接近时，减均值容易损失有效数字。先用 FP32 重算这层作对照，再考虑增大 ε。若 ε 远大于方差，输出差异会被压小。",
    ],
    settings: [
      {
        name: "normalized_shape",
        start: "输入 [B,T,D]，逐个 Token 归一化就填 D，γ 与 β 各有 D 项。",
        adjust:
          "图像若是 [N,C,H,W]，最后一维是宽度。想逐像素比较通道，可先转成 [N,H,W,C]，再用 LayerNorm(C)。",
      },
      {
        name: "ε / 精度",
        start:
          "本例为两种层显式设置 ε = 0.00001。PyTorch 的 RMSNorm 未指定 ε 时会根据计算精度确定它。",
        adjust:
          "若出现 NaN，先查输入和方差是否已经异常，再用 FP32 复算。更大的 ε 无法修复已经溢出的输入。",
      },
      {
        name: "残差位置 / 归一化类型",
        start:
          "分别记录使用 LN 还是 RMSNorm，以及在残差相加前还是相加后归一化。",
        adjust:
          "新模型可对照 Pre-LN 与 Post-LN。若梯度差异大，分别调学习率和 Warmup，记录网络末端是否还有归一化层。",
      },
    ],
    modifications: [
      "用 RMSNorm 可以少算一次均值。若输入全为 2，LN 在初始参数下输出全为 0，RMSNorm 的输出则都接近 1。原来这一行整体偏高的信息可能影响预测。",
      "处理图像时，每批图片很少也可以试试 GroupNorm。它把通道分组，在每张图的一组通道及空间位置内统计，和逐个 Token 统计的范围不同。",
    ],
    limits: [
      "归一化轴选错会混合时间或空间信息。核对模型时要看 normalized_shape 才知道哪些数放在一起算。",
      "独立于 batch 不代表能消除分布偏移、解决全部梯度问题或保证任意深度稳定训练。",
    ],
    pitfalls: [
      "在 [B,T,D] 上对 B 求均值，以为实现了 LN，实际引入了跨样本依赖。",
      "只看整批输出均值接近 0 就判定实现正确。应在应用 γ 和 β 之前逐行核对均值。两个行均值分别是 1 和 −1 时，合起来也会是 0。",
    ],
    example:
      "聊天请求长度分别为 3 和 100 个 Token。服务器把它们放在一起，短句需要补齐 97 个位置。固定短句前三个位置的输入，逐行 LN 的输出应与单独计算一致。若只有整网结果不同，就去查 Attention 的 Mask 和位置编码。下一课回到训练过程，看看怎样控制每次参数更新的幅度。",
    compareTo: ["batch-normalization", "transformer", "mixed-precision"],
  },
  {
    id: "learning-rate-schedules",
    source: {
      label: "PyTorch · CosineAnnealingLR",
      url: "https://docs.pytorch.org/docs/stable/generated/torch.optim.lr_scheduler.CosineAnnealingLR.html",
    },
    supplementarySources: [
      {
        label: "PyTorch · How to adjust learning rate",
        url: "https://docs.pytorch.org/docs/stable/optim.html#how-to-adjust-learning-rate",
      },
      {
        label: "PyTorch · Gradient accumulation",
        url: "https://docs.pytorch.org/docs/stable/notes/amp_examples.html#gradient-accumulation",
      },
      {
        label: "PyTorch · ReduceLROnPlateau",
        url: "https://docs.pytorch.org/docs/stable/generated/torch.optim.lr_scheduler.ReduceLROnPlateau.html",
      },
    ],
    title: "学习率日程：什么时候迈大步",
    englishTitle: "Learning Rate Schedules & Warmup",
    category: "training",
    level: "进阶",
    duration: "10 分钟",
    icon: "↘",
    summary:
      "同一个参数、同一个梯度，为什么训练到一半时更新的幅度变小了？先手算两次，再看一条完整的学习率曲线。",
    intuition:
      "上一课改变了模型内部的数值。现在看训练时怎样改参数。梯度（Gradient）告诉我们损失沿哪个方向增大。最简单的随机梯度下降（SGD）沿反方向更新，学习率（Learning Rate，η）决定把梯度乘多大。学习率调度器（Scheduler）负责在训练的不同阶段给出不同的 η。",
    introduction: {
      question: "梯度都是 6，为什么一次减去 0.6，另一次只减去 0.3？",
      caption:
        "每次都从参数 θ = 3 单独试算一步。用没有动量和权重衰减的 SGD，更新后的参数等于原值减去学习率乘梯度。",
      steps: [
        [
          "前两次升温",
          "先设一个峰值 0.1。起点 t = 0 还没有执行更新。第 1 次用 0.05，第 2 次用 0.1。这段从小到大的过程叫 Warmup。",
        ],
        [
          "第 2 次达到峰值",
          "学习率为 0.1，改变量是 −0.1 × 6 = −0.6。从 3 出发，更新后是 2.4。",
        ],
        [
          "第 6 次走到衰减中点",
          "从第 2 次到第 10 次，学习率沿半个余弦波下降到 0。第 6 次恰好在这段的中间，学习率为 0.05。从 3 出发，更新后是 3 − 0.05 × 6 = 2.7。",
        ],
      ],
      explain:
        "学习率减半，这一步的改变量也减半。比较单步时起点都取 3。真正连续训练时，每一步会接着上一步的结果往下算。",
      check: [
        "若从 3 开始连续走前两次，梯度一直是 6。第 2 次结束时，参数会是 2.4 吗？",
        "第 1 次先得到 3 − 0.05 × 6 = 2.7。第 2 次从 2.7 继续减去 0.6，结果是 2.1。只有把第 2 次单独拿出来从 3 试算，才会得到 2.4。",
      ],
      experiment:
        "把 t 调到 2，核对单步与连续更新的差别。再试 6 和 10，看学习率降到 0 时，以前走过的步子会不会被撤销。",
    },
    core: "先确定总更新次数 T 和升温次数 W。前 W 次线性升到峰值，后面可以保持不变、匀速下降，或沿余弦曲线下降。余弦衰减（Cosine Decay）在峰值附近下降较慢，中段较快，接近终点时再次放缓。横轴的单位取决于你何时推进调度器，本例每执行一次优化器更新就推进一次。",
    equation:
      "当 1 ≤ t ≤ W，η(t) = η峰 × t / W。之后取 u = (t − W) / (T − W)，η(t) = η低 + (η峰 − η低) × [1 + cos(πu)] / 2。本例 T = 10，W = 2，η峰 = 0.1，η低 = 0。",
    mechanicsSteps: [
      "先数数据。遍历一次训练集叫一个 Epoch。一次送进模型的小批次叫 Micro-batch。若每轮有 400 个等大小的小批次，把每 4 批的梯度平均后才更新一次，就叫梯度累积（Gradient Accumulation）。",
      "再数更新。假设没有跳过或剩余的小批次，每轮执行 400 ÷ 4 = 100 次更新。训练 10 轮，总预算 T = 1000。若每读一批就推进这份日程，才做完 250 次更新就走完了原定的 1000 步。",
      "把升温次数设为 W = 100，峰值取 0.001，最低值取 0.00001。第 50 次的学习率是 0.001 × 50 / 100 = 0.0005，第 100 次到达峰值。",
      "衰减段长 900 次。第 550 次时进度 u = (550 − 100) / 900 = 0.5。因为 cos(π/2) = 0，学习率刚好是上下限的平均值 0.000505。第 1000 次到达最低值。",
      "在 PyTorch 里，先为第 1 次设好学习率。完成前向和反向计算后，读取 optimizer.param_groups 中各组的 lr，调用 optimizer.step()。随后调用按更新设计的 scheduler.step()，准备下一次的值。若先调调度器，可能跳过第一个学习率。",
      "只数优化器确实执行的步骤。自动混合精度（AMP）检测到非有限梯度时可能跳过更新，这时暂停按更新计数的日程。按验证指标调整的 ReduceLROnPlateau 则在验证后接收指标。",
    ],
    whenToUse: [
      "刚开始训练容易发散，降低固定学习率后又太慢时，可以先小步升温。若一直训练到后段仍来回振荡，比较加入衰减前后的验证损失。",
      "训练总量已知时，线性和余弦衰减都容易预先检查。若只是做小样本排错，先用固定学习率，减少需要同时判断的因素。",
    ],
    howToUse: [
      "记录每轮小批次数、累积批数和轮数。无法整除时先确定最后不足一组的部分是否也更新，再算总步数。",
      "画出计划曲线，标记第 1 次、峰值和终点。在日志里同时保存已读小批次数、实际更新编号、各参数组本次使用的 lr、训练损失和梯度大小。",
      "PyTorch 的 CosineAnnealingLR 本身不含升温。若单独实现前段升温，T_max 要按剩余的衰减跨度设置。本例从峰值到终点有 8 个间隔。核对交界处有没有多用或少用一次峰值。",
      "在相同数据量下比较固定学习率、升温后线性衰减和升温后余弦衰减。固定优化器、有效批量和初始化，比较多次运行的验证指标。",
      "保存模型、优化器、调度器和已执行的更新次数。使用 AMP 时也保存梯度缩放器的状态。恢复后核对下一步实际学习率和原计划是否一致。",
    ],
    tuning: [
      "若只在开头几次更新损失急升，比较更长的 Warmup。若每次一到峰值就发散，优先降低峰值并检查输入和梯度是否有限。",
      "快到终点时训练和验证损失都还在下降，可试延长预算或提高终点学习率。若训练变好而验证持续变差，先排查过拟合。",
      "改变有效批量后，用短试验重新比较峰值。保留相同的样本或 Token 预算，区分学习率改变和更新次数改变的影响。",
    ],
    settings: [
      {
        name: "峰值学习率 Peak LR",
        start:
          "从同模型、同优化器已验证的设置出发，可先比较它的 0.5 倍、1 倍和 2 倍。教学例的 0.1 只为方便手算。",
        adjust:
          "若损失振荡且梯度较大，先降低峰值。若梯度正常但每步改变量极小，再试略高的峰值。",
      },
      {
        name: "升温次数 W",
        start:
          "先比较不升温与用总步数的 5% 或 10% 升温。总预算很短时直接指定次数，保证留出衰减区间。",
        adjust:
          "若几乎整个训练都在升温，缩短 W。取 W = 0 时跳过升温公式，避免除以 0。",
      },
      {
        name: "总更新次数 T 与最低学习率",
        start:
          "先算 T。最低学习率可比较 0 和峰值的 1%。最低值为 0 时，最后一次普通 SGD 的参数改变量为 0。",
        adjust:
          "修改累积次数或训练时长后重算 T。若想在终点后继续训练，先定义后续日程并检查衔接，两次调用之间的编号也要对得上。",
      },
    ],
    modifications: [
      "验证指标停滞时可试 ReduceLROnPlateau。监控验证损失用 mode='min'，监控准确率用 mode='max'。patience 按传入指标的次数计，改变验证频率也会改变等待时长。",
      "若要周期性升高学习率，可比较 CosineAnnealingWarmRestarts。它重启学习率周期，默认保留模型参数和优化器状态。",
    ],
    limits: [
      "这套手算只适用于简单 SGD。AdamW 还会根据梯度历史和权重衰减调整参数，单看学习率无法确定实际改变量。",
      "调度器控制步幅，无法修复标签错误、数据泄漏或错误梯度。不同总数据量、有效批量和优化器下，相同曲线也可能产生不同结果。",
    ],
    pitfalls: [
      "把 scheduler.step() 后读到的学习率记到刚结束的更新上，日志中的峰值就可能提前一格。",
      "只加载权重，丢失 Adam 的历史估计和调度位置，恢复后出现性能跳变。",
      "把 CosineAnnealingLR 当成自动循环重启的日程，或者超过计划终点继续调用并假定学习率始终停在最低值。",
    ],
    example:
      "每轮 400 个小批次，训练 10 轮。将累积次数从 4 改到 8，总更新次数从 1000 降到 500。若仍想用前 10% 升温，W 要从 100 改到 50。若步数没错，偶尔仍有一次巨大更新，下一课会看怎样限制梯度的长度。",
    compareTo: ["gradient-descent", "adamw", "gradient-clipping"],
  },
  {
    id: "gradient-clipping",
    source: {
      label: "PyTorch: clip_grad_norm_",
      url: "https://docs.pytorch.org/docs/stable/generated/torch.nn.utils.clip_grad_norm_.html",
    },
    supplementarySources: [
      {
        label: "Pascanu et al. · On the difficulty of training recurrent neural networks (2013)",
        url: "https://proceedings.mlr.press/v28/pascanu13.html",
      },
      {
        label: "PyTorch · clip_grad_value_",
        url: "https://docs.pytorch.org/docs/stable/generated/torch.nn.utils.clip_grad_value_.html",
      },
      {
        label: "PyTorch · Gradient Clipping and Accumulation with AMP",
        url: "https://docs.pytorch.org/docs/stable/notes/amp_examples.html#gradient-clipping",
      },
      {
        label: "PyTorch · Adam",
        url: "https://docs.pytorch.org/docs/stable/generated/torch.optim.Adam.html",
      },
    ],
    title: "梯度裁剪：怎样缩短梯度又保留方向？",
    englishTitle: "Gradient Clipping",
    category: "training",
    level: "进阶",
    duration: "9 分钟",
    icon: "⊣",
    summary:
      "学习率保持不变，偶尔一个批次却让参数走得特别远。用两个数算清怎样限制这一步，再看为什么逐个截断会改变方向。",
    intuition:
      "上一课用学习率控制步幅。现在固定学习率，看看它乘的那组数。每个参数稍微增大时，损失变化有多快？把这些变化率排在一起，就是梯度（Gradient）。在当前位置，非零梯度指向损失上升最快的方向。最简单的 SGD 沿相反方向走。",
    introduction: {
      question: "梯度是 [3, 4]，想让它的长度最多为 2，能直接改成 [2, 2] 吗？",
      caption:
        "把两个参数画成横轴和纵轴。从原点向右 3、向上 4，连到这个点的箭头就是梯度 g。先看梯度，再看参数实际往哪走。",
      steps: [
        [
          "量原始梯度",
          "箭头是直角三角形的斜边。用勾股定理算出长度 √(3² + 4²) = √25 = 5。这个长度叫 L2 范数（L2 Norm）。",
        ],
        [
          "求共同倍数",
          "长度上限 c 设为 2。原长 5 超过上限，要缩到原来的 2 ÷ 5 = 0.4 倍。若本来就没超长，倍数取 1。",
        ],
        [
          "缩短梯度",
          "两个坐标都乘 0.4，得到 [1.2, 1.6]。新长度是 √(1.44 + 2.56) = 2，横纵比例仍是 3 比 4。这叫全局范数裁剪（Global Norm Clipping）。",
        ],
        [
          "算参数改变量",
          "用最简单的 SGD，学习率为 0.1，动量和权重衰减都设为 0。参数改变量 Δθ = −0.1 × [1.2, 1.6] = [−0.12, −0.16]。这一步向左下走了 0.2，原本会走 0.5。",
        ],
      ],
      explain:
        "逐个截断（Value Clipping）会得到 [2, 2]。虽然每个数都不超过 2，整根箭头却有 √8 ≈ 2.83 长，横纵比例也变成了 1 比 1。",
      check: [
        "把上限调到 4，两个坐标都没超过 4。全局裁剪还会生效吗？",
        "会。原长 5 仍超过 4，统一乘 4 ÷ 5 = 0.8，得到 [2.4, 3.2]。逐个截断才会保留 [3, 4]。",
      ],
      experiment:
        "从 2 调到 4，再调到 5。看两种裁剪的箭头何时与原梯度重合。再看 SGD 的改变量，核对负号怎样改变方向。",
    },
    core: "选出要一起裁剪的参数，把它们已有的梯度看成一个长向量。无论它们分属多少个张量，都只算一次总长度，过长才一起缩短。裁剪发生在反向传播算出梯度之后、优化器更新参数之前。普通推理没有这一步。",
    equation:
      "L = ‖g‖₂ = √(g₁² + g₂² + …)。当 L ≤ c 时 s = 1，当 L > c 时 s = c / L。裁剪后 g′ = s × g。手算忽略数值保护项 ε，零梯度保持为零。",
    mechanicsSteps: [
      "先清掉上一步的梯度。反向传播（Backward）把本次损失对各参数的梯度写入 .grad。先确认哪些参数交给同一个优化器，再确定一起裁剪的范围。",
      "先累积，再裁剪。假设 4 个等大小的小批次合成一次更新，每批的损失 loss 都是样本均值。每次用 loss / 4 做反向传播，保留前面各批的梯度，累积完再裁剪一次。",
      "用过梯度缩放就先还原。自动混合精度（AMP）训练若启用 GradScaler，上一步每批的反向传播就写作 scaler.scale(loss / 4).backward()。这 4 次用同一个放大倍数。累积结束后对该优化器调用一次 scaler.unscale_(optimizer)，例如把放大 1024 倍的 [3072, 4096] 还原成 [3, 4]。",
      "检查数值再裁剪。若梯度或总长度出现 NaN（非数）或 Inf（无穷大），停止这次参数更新并检查输入和损失。对正常的 [3, 4]，总长度是 5。设 c = 2，两个分量一起乘 0.4。",
      "让优化器更新参数。普通训练用 optimizer.step()。有 GradScaler 时用 scaler.step(optimizer)，再用 scaler.update() 准备下一次缩放。若反缩放时发现非有限梯度，GradScaler 会跳过那次优化器更新。",
      "比较更新前后的参数。简单 SGD 把新梯度乘以负学习率。Adam 还会参考每个坐标过去的梯度和梯度平方，分别调整步幅，不能用 0.1 × c 推断 Adam 的最大位移。",
    ],
    whenToUse: [
      "训练长序列 RNN 或深层 Transformer 时，若通常梯度平稳，偶尔突然增大并伴随损失跳升，可以比较有无裁剪的效果。",
      "若每一步梯度都很小，裁剪不会把它放大。若梯度正常而更新一直过大，先查学习率和优化器历史。",
    ],
    howToUse: [
      "选一段稳定的训练，记录裁剪前的总长度、损失和批次编号。保留一次不裁剪的对照，比较相同数据量下的验证结果。",
      "在 PyTorch 中把要一起裁剪的参数传给 torch.nn.utils.clip_grad_norm_(params, max_norm=c, norm_type=2)。它直接修改 .grad，返回裁剪前的总长度。本例返回 5，修改后的长度约为 2。",
      "排错时可加 error_if_nonfinite=True，让非有限总长度立刻报错。先查出错批次的输入、损失和最早异常的层，再恢复训练。",
      "参数分散在不同设备上时，使用框架支持的全局裁剪接口，核对它是否覆盖全部分片。",
    ],
    tuning: [
      "若正常长度多在 0.6 到 0.9，少数冲到 20，可试 c = 0.5、1、5。先预测哪个设置会连正常步骤也一起缩短，再比较训练速度和验证损失。",
      "记录触发比例，即裁剪次数除以参与检查的有效步数。若经常触发，还要看缩放倍数。乘 0.99 和乘 0.01 都算一次，影响差得很远。",
      "若尖峰持续出现，先核对损失是否由平均改成求和、序列是否变长，再试降低学习率。每次只改一项。",
    ],
    settings: [
      {
        name: "长度上限 max_norm",
        start: "从相同训练配置的正常梯度长度分布选择候选值。教学例的 2 只用来手算。",
        adjust: "频繁大幅缩小且收敛慢时提高上限。少数尖峰仍破坏训练时试着降低上限。",
      },
      {
        name: "范数 norm_type 与参数范围",
        start: "用 norm_type=2，并一次传入要共同限制的所有参数。",
        adjust:
          "若两层各自裁到长度 2，合起来仍有 √8 长。改成分层裁剪时重新检查各层梯度的相对大小。",
      },
      {
        name: "裁剪时机与 AMP",
        start: "全部累积完成后反缩放，再裁剪、更新。没有 GradScaler 时省略反缩放。",
        adjust:
          "若使用多个优化器，分别确认各自负责的参数和更新时点。对同一优化器，两次更新之间只反缩放一次。",
      },
    ],
    modifications: [
      "若要限制每个分量的绝对值，可用 clip_grad_value_ 把每个数限制在 [−c, c]。本例中 c = 2 时得到 [2, 2]，会改变方向。",
      "Adaptive Gradient Clipping 根据参数本身的大小确定上限。先定义按层还是按单元计算，再对照验证结果。",
    ],
    limits: [
      "频繁裁剪会改变不同批次对训练的相对影响。即使保留了梯度方向，步幅过大仍可能让损失上升。",
      "裁剪无法修复 NaN、Inf 或错误的损失尺度，也无法保证 Adam 的参数更新长度。",
    ],
    pitfalls: [
      "若先把放大 1024 倍的梯度裁到 2，再除以 1024，实际长度只剩约 0.00195。",
      "先裁再累积会改变结果。例如两个已经加权的一维贡献是 +5 和 −4。先相加得到 1，按上限 2 裁后仍是 1。各自先裁会变成 +2 和 −2，相加为 0。",
      "看到返回值超过上限时，先查接口返回的是裁剪前还是裁剪后的长度，再读取实际的 .grad。",
    ],
    example:
      "语言模型的梯度平时长 0.8，某一步跳到 20。上限设为 1 时，正常步保持原样，异常步乘 1 ÷ 20 = 0.05。如果训练中还要先把梯度放大再还原，为什么值得多做这两步？下一课用 Mixed Precision 看一个很小的数怎样变成 0。",
    compareTo: [
      "backpropagation",
      "mixed-precision",
      "learning-rate-schedules",
    ],
  },
  {
    id: "mixed-precision",
    source: {
      label: "PyTorch: Automatic Mixed Precision examples",
      url: "https://docs.pytorch.org/docs/stable/notes/amp_examples.html",
    },
    supplementarySources: [
      {
        label: "NVIDIA · Train With Mixed Precision",
        url: "https://docs.nvidia.com/deeplearning/performance/mixed-precision-training/index.html",
      },
      {
        label: "PyTorch · Gradient Scaling",
        url: "https://docs.pytorch.org/docs/stable/amp.html#gradient-scaling",
      },
      {
        label: "PyTorch · Floating-point data types",
        url: "https://docs.pytorch.org/docs/stable/tensor_attributes.html",
      },
    ],
    title: "混合精度：小梯度怎样避开舍入到零？",
    englishTitle: "Automatic Mixed Precision (AMP)",
    category: "training",
    level: "进阶",
    duration: "11 分钟",
    icon: "½",
    summary:
      "同一个梯度，直接存成 FP16 会变成 0，先放大再还原却能保留下来。算一次舍入误差，再决定何时用 FP16、BF16 或 FP32。",
    intuition:
      "上一课限制了过大的梯度。现在看另一个极端。计算机只能用有限的二进制位记录一个数，两处刻度之间的值要舍入到某个刻度。反向传播时，某个本来很小的非零梯度可能落到 0 上，这里就丢掉了它对更新的贡献。",
    introduction: {
      question: "先乘 256 再除以 256，为什么结果会变？",
      caption:
        "假设反向传播中有一个梯度 g = 0.00000001，写成 1e−8，也就是 1 × 10⁻⁸。让它经过一次 16 位浮点数（FP16）的舍入，再用更高精度还原。",
      steps: [
        [
          "直接存",
          "FP16 在 0 附近最小的正刻度是 q = 2⁻²⁴，也就是 1 ÷ 2²⁴，约为 5.96e−8。原值只有 g ÷ q ≈ 0.168 格，离 0 更近，存下来就是 0。",
        ],
        [
          "放大损失",
          "在反向传播前把损失乘 2⁸ = 256。损失的变化率也会放大 256 倍。于是这个梯度在舍入前变成 2.56e−6，相当于 42.94967296 格。",
        ],
        [
          "舍入再还原",
          "离它最近的是第 43 格。用 43 × q 表示这个值，再除以 256，得到约 1.00117e−8。中间那次舍入让乘除没有完全抵消。",
        ],
        [
          "核对误差",
          "把偏差的绝对值除以原值，得到相对误差。直接存的误差是 1，也就是 100%。放大再还原后约为 0.001172，写成百分数约为 0.117%。",
        ],
      ],
      explain:
        "这种做法叫损失缩放（Loss Scaling）。如果先把梯度存成 0，再把 0 乘 256，丢掉的信息就找不回来了。",
      check: [
        "只把倍数从 256 改为 512，误差一定变小吗？",
        "这次不会。85.89934592 格舍入到 86 格，而 86 ÷ 512 和 43 ÷ 256 相等。两个设置还原出的梯度完全相同。",
      ],
      experiment:
        "先把 k 设为 0，代表不放大。逐步调到 2，找出第一次能保住非零值的位置。再对照 8 和 9，看还原后的读数。",
    },
    core: "自动混合精度（Automatic Mixed Precision，AMP）让不同运算选用不同的数值格式。Autocast 可以让矩阵乘法用较省空间的 16 位格式，让部分对误差敏感的计算保留 32 位浮点数（FP32）。GradScaler 另外负责动态调整损失缩放倍数。两者可以分别使用。",
    equation:
      "设损失为 L，缩放倍数为 s。理想情况下 ∇(sL) = s × g。这里模拟一次 FP16 舍入，得到 g′ = round(s × g ÷ q) × q ÷ s。round 取最近整数，q 是零附近相邻两格的间距。",
    mechanicsSteps: [
      "先用 FP32 跑通相同的输入，记录损失和验证指标。例如 16 条序列各有 128 个位置，每个位置有 512 个特征。输入 [16,128,512] 经过权重形状为 [2048,512] 的 Linear 层，输出 [16,128,2048]。AMP 不改变这些形状。",
      "以支持 FP16 的 CUDA 设备为例。训练开始时创建一次 scaler = torch.amp.GradScaler('cuda')，跨批次复用。每次新一轮更新开始时用 optimizer.zero_grad() 清空旧梯度。",
      "在 with torch.autocast(device_type='cuda', dtype=torch.float16) 的作用域内做前向计算并求损失。由框架按算子选择精度，模型参数仍保留 FP32，无需先把整个模型转为 half()。",
      "离开 Autocast 作用域再调用 scaler.scale(loss).backward()。若把 4 个等大小批次的平均损失合并为一次更新，每批用 loss / 4 反传，期间保持同一个缩放倍数。",
      "累积完成后，若需裁剪，先用 scaler.unscale_(optimizer) 还原一次，再按上一课的方法裁剪。调用 scaler.step(optimizer) 时，若先前没有手动还原，它会先还原。还原时如检测到 Inf 或 NaN，优化器跳过这次更新。最后用 scaler.update() 调整下一轮的倍数。",
      "验证和推理时调用 model.eval()，可结合 torch.inference_mode() 和 Autocast。没有反向传播，就不用 GradScaler。用相同输入比较任务质量、显存和运行速度。",
    ],
    whenToUse: [
      "GPU 支持低精度矩阵运算，训练受显存、算力或内存带宽限制。",
      "长序列与大 batch 训练，希望减少部分激活占用，或在精度允许范围内加速推理。",
    ],
    howToUse: [
      "先确认设备支持 FP16/BF16 的实际加速路径；用稳定 FP32 小规模训练作为数值参照。",
      "把 forward 和 loss 放入 autocast；FP16 训练加 GradScaler，按官方循环处理 step 与 update。",
      "梯度累积时在所有 micro-batch 完成后再 unscale 和 clip；同一 optimizer 每次更新只 unscale 一次。",
      "保存和恢复 scaler 状态、optimizer 状态与 scheduler 更新计数，检查跳步是否影响学习率进度。",
      "报告 peak memory、每秒有效 token 数和验证质量；AMP 不保证所有模型、设备都更快或显存减半。",
    ],
    tuning: [
      "FP16 和 BF16 都用 16 位。决定数值范围的指数分别占 5 位和 8 位，决定相邻刻度疏密的小数部分分别占 10 位和 7 位。BF16 能覆盖更大的范围，在 1 附近的刻度却更粗。设备支持时，数值范围较大的预训练模型可以先试 BF16。",
      "遇到非有限梯度时，动态缩放通常会调低倍数。连续多次正常后才尝试提高。若持续跳步，定位第一个异常值。前向计算已经溢出时，调整反向缩放倍数无法修复它。",
      "吞吐提升后再调整 batch 或序列长度，每次保持总 token 预算与验证条件可比较。",
    ],
    settings: [
      {
        name: "dtype / device",
        start: "按硬件支持选 BF16 或 FP16，并保留 FP32 对照。",
        adjust:
          "FP16 溢出可比较 BF16 或局部 FP32；设备没有快路径时不要仅凭位宽判断收益。",
      },
      {
        name: "GradScaler",
        start: "FP16 使用动态 loss scaling；BF16 一般不需开启。",
        adjust:
          "持续跳步时查非有限值和数据；调 scale 不能扩大 FP16 的 forward 表示范围。",
      },
      {
        name: "高精度算子 / accumulation",
        start: "先沿用 autocast 规则，重要统计与自定义归约核对精度。",
        adjust:
          "局部数值不稳时禁用该段 autocast 并显式转 FP32，确认稳定后再衡量速度。",
      },
    ],
    modifications: [
      "Activation checkpointing 用重算换显存，可与 AMP 组合，但吞吐收益需要重新测量。",
      "推理量化到 INT8/INT4 是另一类表示与校准方案，不能直接复用 AMP 的数值假设。",
    ],
    limits: [
      "低精度会引入舍入误差；对微小差值、极端动态范围或敏感科学计算需要专门验证。",
      "典型 AMP 仍保留 FP32 参数、梯度和优化器状态，实际显存节省依赖激活占比。",
    ],
    pitfalls: [
      "误以为 loss scaling 等于提高学习率；正确 unscale 后期望梯度尺度恢复原值。",
      "在 unscale 前做 clipping，或在不同累积 micro-batch 中途改变 scale。",
      "无条件 scheduler.step()，忽略 scaler 可能跳过 optimizer 更新，导致日程和权重更新不同步。",
    ],
    example:
      "同一 [16,128,512] 输入用 FP32 与 BF16 跑 100 次有效更新，对比 loss 走势与验证准确率。若显存下降但吞吐不升，检查是否数据加载或小算子开销占主导。下一课换到语言模型。训练跑得快，怎样判断它预测下一个词元（Token）的能力有没有变好？",
    compareTo: ["gradient-clipping", "adamw", "kv-cache"],
  },
  {
    id: "tokenization",
    source: {
      label: "Hugging Face: Tokenization algorithms",
      url: "https://huggingface.co/docs/transformers/main/en/tokenizer_summary",
    },
    title: "Tokenization：文字怎样变成模型的单位",
    englishTitle: "Tokenization, BPE & Subwords",
    category: "sequence",
    level: "入门",
    duration: "11 分钟",
    icon: "▤",
    summary:
      "先把字符串变成稳定的 token ID，再查 embedding；词表、切分规则和特殊标记都是模型接口的一部分。",
    intuition:
      "模型不是逐个读自然语言里的词，而是在读约定好的积木编号。常见片段可成为一块积木，罕见词拆成几块；积木切得细，序列更长，切得粗，词表和输出层更大。",
    core: "Tokenizer 包含规范化、预切分、子词算法、特殊 token 和 ID 映射。BPE 从较小单位开始，按语料中的相邻频率学习合并顺序；编码新文本时应用已固定的规则。WordPiece 与 Unigram 使用不同学习或分段准则，SentencePiece 是支持多种算法的工具框架。Tokenizer 训练与语言模型权重训练是不同阶段。",
    equation: "text → token strings → ids[B,T] → E[ids]∈R[B,T,D];  E∈R[V,D]",
    mechanicsSteps: [
      "构造教学语料：'low' 出现 3 次、'lower' 2 次、'new' 1 次。若初始按字符且只在词内合并，(l,o) 与 (o,w) 各出现 5 次；用固定 tie-break 先合成 'lo'，再把 ('lo','w') 合成 'low'。",
      "继续按设定词表大小或合并次数训练，保存 merge rank。这个玩具词表可将 'lower' 切为 ['low','e','r']；真实结果取决于所用 tokenizer，不能假定同一字符串在各模型中切法一致。",
      "为 token 分配 ID，例如 ['low','e','r']→[17,5,9]。ID 只是索引，17 不表示比 5 更积极、更大或更相似。",
      "打包两条长度 3 和 2 的序列到 [B,T]=[2,3]，同时生成 attention mask；padding 的位置不应成为有效监督目标，常把对应 labels 设为 loss 的 ignore index。",
      "若词表 V=32000、隐藏维 D=512，embedding 表为 [32000,512]；查表把 [2,3] ID 变成 [2,3,512]。生成 head 输出 [2,3,32000] 的 token logits。",
      "自回归训练让位置 t 预测下一个 token；推理用完全相同的 tokenizer 和 chat template 编码提示，生成 ID 后再 decode，按配置处理 BOS、EOS 与其他特殊标记。",
    ],
    whenToUse: [
      "准备语言模型训练数据，或排查奇怪空格、未知字符、输入被截断和聊天模板不一致。",
      "比较中文、英文、代码等数据的 token 长度、上下文成本和词表覆盖。",
    ],
    howToUse: [
      "预训练模型优先加载其配套 tokenizer、revision 和 chat template，保存这些配置与权重的版本关联。",
      "在中文、英文、数字、换行、emoji 和领域术语上打印 token/ID/decoded text，检查规范化与 round trip。",
      "按 token 数决定截断和 batch packing，显式记录 BOS/EOS、padding side、attention mask 与 loss mask。",
      "新训练 tokenizer 时只用约定的训练语料拟合规则，并报告不同语言和领域的 tokens/字符比例。",
      "添加特殊 token 后同步调整 embedding 与输出层大小，并训练新行；改变词表 ID 映射后不能直接沿用原权重解释。",
    ],
    tuning: [
      "词表变大通常能缩短部分序列，但 embedding/output 参数随 V×D 增长，需同时测序列长度与模型成本。",
      "规范化如 lowercasing 或 Unicode 转换可能损失任务需要的大小写与原始格式；代码、标识符任务应单独验证。",
      "中文或低资源语言若被切得很碎，相同上下文 token 上限可容纳的实际文字更少，应按语言切片评估。",
    ],
    settings: [
      {
        name: "vocabulary / 算法",
        start: "已有模型固定配套 tokenizer；从零训练时比较少量词表规模。",
        adjust:
          "序列膨胀明显时检查训练语料覆盖与切分规则，而不只增加 max_length。",
      },
      {
        name: "special tokens / template",
        start: "明确 BOS、EOS、PAD、角色标记及 chat template 的插入方式。",
        adjust:
          "重复开始标记、角色混乱或生成不停止时检查是否被两层代码重复添加。",
      },
      {
        name: "padding / truncation",
        start: "依据模型和生成 API 选 padding side，并保留完整 mask。",
        adjust:
          "decoder 批量生成时核对最后有效位置；长文截断需保证答案证据仍在上下文中。",
      },
    ],
    modifications: [
      "Byte-level BPE 可覆盖任意字节序列，降低未知词问题，但一个可见字符可能拆成多个 token。",
      "Unigram 在候选片段词表上定义概率并寻找分段；subword regularization 可在训练时采样分段，但评估需固定协议。",
    ],
    limits: [
      "Token 边界不是语义边界，同一个词内部的拼写、计数或数值运算仍可能困难。",
      "token 级 perplexity 受切分单位影响，不宜直接拿不同 tokenizer 的数值作语言能力排名。",
    ],
    pitfalls: [
      "把字符数当 token 数，导致上下文超限或截断位置与预期不同。",
      "单独复制 tokenizer 文件却漏掉新增 special tokens 或聊天模板，输入 ID 语义随之改变。",
      "只遮住 padding 的 attention，却把 PAD 继续计入训练 loss，模型会学会输出填充标记。",
    ],
    example:
      "两句话字符数相近，但代码标识符可能拆出更多 token。先用目标模型 tokenizer 统计真实长度，再设 max_length 和 packing，才能判断显存与上下文是否够用。",
    compareTo: ["word2vec", "gpt-language-model", "language-model-evaluation"],
  },
  {
    id: "positional-encoding",
    source: {
      label: "Su et al., RoFormer / Rotary Position Embedding",
      url: "https://arxiv.org/abs/2104.09864",
    },
    title: "位置编码：让注意力知道先后远近",
    englishTitle: "Positional Encoding & RoPE",
    category: "sequence",
    level: "进阶",
    duration: "12 分钟",
    icon: "↔",
    summary:
      "向 token 表示或注意力分数注入位置信息；RoPE 旋转 Q、K，让点积包含相对位置。",
    intuition:
      "只看词的内容，很难区分谁在前谁在后。位置编码给每个位置一个坐标；RoPE 像把 Q 与 K 的二维小箭头按所在位置旋转，两箭头的夹角便包含它们相隔多远。",
    core: "没有位置机制和顺序约束的 self-attention 对输入排列具有置换等变性。绝对位置编码把向量加到 embedding，relative bias 直接改 attention score；RoPE 将每个 head 的 Q、K 按二维对旋转，使 qᵢᵀRⱼ₋ᵢkⱼ 依赖相对位移。Causal mask 限制可见位置，与位置编码承担不同职责；RoPE 不等于无限长上下文保证。",
    equation: "R(φ)[a,b]=[a cosφ−b sinφ, a sinφ+b cosφ];  (Rᵢq)ᵀ(Rⱼk)=qᵀRⱼ₋ᵢk",
    mechanicsSteps: [
      "对 X[B,T,D]=[2,8,32] 做 Q、K 投影，分成 H=4 个 head，得到 [2,4,8,8]，其中 head_dim=8。每个 head 的特征按实现约定分成 4 对。",
      "为第 j 个二维对设频率 ωj，例如经典 RoPE 形式 ωj=base^(−2j/dhead)，位置 p 对应角度 pωj；不同对使用不同频率以表示不同尺度。",
      "对 Q 和 K 分别应用同一套位置旋转，V 通常不旋转。教学例只看一对 [1,0]，在角度 π/2 处变为 [0,1]，在 π 处变为 [−1,0]。",
      "计算旋转后的 QKᵀ/√dhead。若原始 q=k=[1,0]，两个位置角度差 π/2，点积由同位时的 1 变为 0；这里只是单个二维对的演示。",
      "加入 causal/padding mask，再 softmax 并对 V 加权。位置旋转改变相似度，但不会自动阻止未来 token 进入 attention。",
      "带 KV cache 解码时，新增 token 的 position 必须接续已有前缀；缓存通常保存已按正确位置旋转的 K，不能在每步把新 token 的位置都重设为 0。",
      "训练与推理使用兼容的 base、旋转配对顺序和 position IDs。需要扩展上下文时，通过相应位置缩放方案与长上下文验证检查检索、理解和困惑度。",
    ],
    whenToUse: [
      "Transformer 的词序、时间序列或图像 patch 位置对预测有意义。",
      "理解长上下文退化、KV cache 位置错位，以及不同 checkpoint 的 RoPE 配置。",
    ],
    howToUse: [
      "先区分 absolute embedding、sinusoidal、relative bias 和 RoPE，再沿用目标架构实现。",
      "用极小 [B,H,T,dhead] 张量验证旋转前后范数相同，并检查相同相对位移的点积关系。",
      "核对 token 的实际 position IDs，尤其是左 padding、packed sequences、截断与 cache 续接。",
      "保存 base、rotary dimension、配对布局和 scaling 配置；转换 checkpoint 时完整对齐这些约定。",
      "扩长上下文时建立不同距离的证据检索与理解样例，并重新测短上下文性能。",
    ],
    tuning: [
      "RoPE base 控制各维旋转频率；改变它会改变模型看到的位置几何，需配合训练或经过验证的扩展方案。",
      "若只旋转部分 head 维度，明确 rotary dimension 必须适配二维配对，保留其余维的处理方式。",
      "先在训练范围内验证实现，再测试更长序列；短序列正常并不能证明长距离外推可靠。",
    ],
    settings: [
      {
        name: "position IDs",
        start: "按有效 token 的位置与模型约定生成，并与 cache 状态同步。",
        adjust:
          "批量和单条结果差异大时检查 padding、续接偏移与 packed document 边界。",
      },
      {
        name: "RoPE base / 配对布局",
        start:
          "严格复用 checkpoint 配置；二维相邻配对与半区配对需对应权重约定。",
        adjust:
          "做长上下文扩展时使用可复现的 scaling 配置，避免只改一个常数后直接部署。",
      },
      {
        name: "context length",
        start: "先在训练支持范围内建立长度分组评估。",
        adjust:
          "扩长后检查远处证据、相似干扰和多跳任务，不能只测输入是否能运行。",
      },
    ],
    modifications: [
      "Learned absolute embeddings 学每个位置的向量；sinusoidal 用固定多频正余弦，两者通常加在 token embedding 上。",
      "ALiBi 等 relative bias 在 attention score 上按距离加偏置；二维图像可按行列分别设计位置机制。",
    ],
    limits: [
      "位置编码不能单独替代 attention mask、文档边界规则或 padding 处理。",
      "能计算更长位置的三角函数，不代表模型在未训练的距离上仍能正确理解。",
    ],
    pitfalls: [
      "只旋转 Q 不旋转 K，或用不同旋转配对顺序加载已有权重。",
      "生成每一步都用 position 0，cache 形状虽正确，位置相似度已经错误。",
      "把 RoPE 等价关系误解为所有距离更远的 token 分数必然更低；内容和多个频率共同影响点积。",
    ],
    example:
      "提示有 128 个有效 token，下一 token 应按模型约定使用接续位置 128，而不是长度为 1 的新输入位置 0。修复该偏移后，再比较缓存与完整重算的 logits。",
    compareTo: ["attention", "transformer", "kv-cache"],
  },
  {
    id: "autoregressive-inference",
    source: {
      label: "Hugging Face: Generation strategies",
      url: "https://huggingface.co/docs/transformers/main/en/generation_strategies",
    },
    title: "自回归解码：每次只决定下一个 token",
    englishTitle: "Autoregressive Inference & Sampling",
    category: "sequence",
    level: "进阶",
    duration: "12 分钟",
    icon: "▷",
    summary:
      "先处理提示，再循环预测、选择、追加 token；温度和采样改变选择规则，不改变已学到的权重。",
    intuition:
      "接龙时每次只能根据已经写出的内容继续写一个单位。模型给出下一块积木的候选概率，解码器决定取最大项还是抽样，再把结果交回模型继续。",
    core: "自回归分解 p(x₁:T)=∏t p(xt|x<t)。训练可用 teacher forcing 与 causal mask 同时计算多个位置的 next-token loss；实际生成时下一步依赖刚选出的 token，通常顺序进行。推理分 prefill 和 decode：prefill 处理完整提示，decode 逐 token 前进并可复用 KV cache。",
    equation:
      "pt=softmax(logitst/τ);  xt∼Filter(pt);  p(sequence)=∏t p(xt|x<t)",
    mechanicsSteps: [
      "用配套 tokenizer 和 chat template 编码提示，形成 ids[B,T]=[1,4]，同时创建 attention mask；确认剩余 context budget 能容纳计划生成长度。",
      "prefill 产生 logits[1,4,V] 与各层 KV cache。取最后一个有效提示位置的 [V] logits 作为下一个 token 的分布，不是把 4 个位置各抽一次接到结尾。",
      "若玩具词表有 3 个候选，logits=[2,1,0]，τ=1 时 softmax≈[0.665,0.245,0.090]；τ=0.5 变为≈[0.867,0.117,0.016]，分布更集中。",
      "Greedy 选概率最大者；top-k 只保留前 k 项；top-p 取按概率降序累计达到阈值的最小集合。例如上例 p=0.8 保留前两项后重新归一化再抽样。",
      "把选出的 token 追加到序列，下一次通常只输入该新 token 和过去 cache。模型产生新的 next-token logits，重复选择；已生成的错误可能成为后续条件。",
      "遇 EOS、约定停止串或 max_new_tokens 后结束；停止串可能跨多个 token，需按生成框架规则判断。每个 batch 请求可以在不同时间结束。",
      "统计 time to first token、每个后续 token 的延迟、总输出长度和质量。缓存与批处理可提高效率，但顺序依赖仍限制单请求生成速度。",
    ],
    whenToUse: [
      "部署 decoder 语言模型、调聊天输出风格、结构化生成或分析为什么相同提示产生不同答案。",
      "比较延迟、生成长度和质量，区分模型能力与采样策略造成的差异。",
    ],
    howToUse: [
      "先使用正确模板、固定提示与 greedy decoding 建立可复现基线。",
      "按任务设置 max_new_tokens、EOS/stop 和 context budget；不要只限制输入长度。",
      "需要多样性时开启 sampling，再单独调温度与 top-p，保存随机种子及全部生成配置。",
      "批量 decoder 推理核对 padding side、mask 和最后有效位置；已结束请求应停止继续计费式计算或正确标记。",
      "用任务指标验证生成结果，结构化任务加输出格式检查；降低温度不能保证事实正确。",
    ],
    tuning: [
      "τ 较低更集中，较高更多样但可能不连贯；τ=0 不应直接代入除法，使用框架的 greedy 模式。",
      "top-p 随分布尖锐程度改变候选数，top-k 固定数量；同时开启时需理解实现的过滤顺序。",
      "重复惩罚或长度惩罚会改变输出分布；先检查模板、EOS 和任务要求，再针对真实失败调节。",
    ],
    settings: [
      {
        name: "greedy / sampling",
        start: "评估确定性短答案可从 do_sample=false 开始。",
        adjust:
          "创作或多候选搜索时开启 sampling，以多个随机种子的结果判断质量。",
      },
      {
        name: "temperature / top-p",
        start: "教学对照先固定 τ=1，再比较 τ=0.7、top-p=0.9 等候选。",
        adjust:
          "输出太随机可降低温度或收紧候选；过于重复时也检查提示和训练分布。",
      },
      {
        name: "max_new_tokens / stop",
        start: "为答案预留明确预算，使用模型规定的 EOS。",
        adjust:
          "输出常被截断时加预算并检查是否遗漏停止标记；过长时用任务相关停止条件。",
      },
    ],
    modifications: [
      "Beam search 同时保留多个高分前缀，可用于翻译等任务；并不保证最终文本更真实或更适合开放聊天。",
      "Speculative decoding 用草稿模型提候选、目标模型验证，在满足相应接受规则时可保持目标采样分布。",
    ],
    limits: [
      "生成错误会进入后续上下文；teacher forcing 训练的低 loss 不保证长文本自由生成稳定。",
      "采样配置不能给模型补充缺失知识；事实性任务需要数据、检索或外部核验支持。",
    ],
    pitfalls: [
      "把低温度或 greedy 输出当作真实答案，忽略模型可能很确定地生成错误内容。",
      "用总 max_length 误当新增 token 上限，导致不同提示长度得到不同输出预算。",
      "比较模型时使用不同 chat template、候选数或输出长度，混淆解码预算和模型效果。",
    ],
    example:
      "同一提示先用 greedy 输出一份短答案，再在 τ=0.8、top-p=0.9 下采样 5 份候选。报告任务成功率与平均 token 成本，不能只展示最漂亮的一次。",
    compareTo: [
      "gpt-language-model",
      "kv-cache",
      "language-model-evaluation",
      "beam-search-decoding",
      "grammar-constrained-decoding",
      "speculative-decoding",
    ],
  },
  {
    id: "kv-cache",
    source: {
      label: "Hugging Face: How caching works",
      url: "https://huggingface.co/docs/transformers/main/en/cache_explanation",
    },
    title: "KV Cache：记住前缀算过的键和值",
    englishTitle: "Key–Value Cache",
    category: "sequence",
    level: "进阶",
    duration: "12 分钟",
    icon: "▣",
    summary:
      "因果解码中旧 token 的 K、V 不再变化，逐层缓存它们以节省重复计算，但显存随上下文与并发增长。",
    intuition:
      "每写一个新词，不必把前面每个词的资料卡重新制作一遍。缓存保留旧 token 的 key 与 value，新 query 仍要查阅这些卡片，所以省了重算，并没有免除读历史的成本。",
    core: "在固定模型、固定前缀、causal attention 下，历史 token 的隐藏状态不受未来 token 影响，故各层 K/V 可复用。Prefill 写入全部提示的 cache，decode 仅算新 token 的 Q/K/V 并追加 K/V。训练通常并行处理整段且需要反向图，不按普通生成方式复用跨更新的 cache。",
    equation:
      "Kcache←concat(Kcache,kt);  Vcache←concat(Vcache,vt);  ot=softmax(qtKcacheᵀ/√d+mask)Vcache;  bytes≈2LBTHkvds",
    mechanicsSteps: [
      "设 L=32 层、B=1、Hkv=8、head_dim d=128。对 4096-token 提示执行 prefill，每层 K、V 的概念形状各为 [1,8,4096,128]。",
      "第一个生成 token 由提示末位置的 logits 选出。下一次 forward 只输入这个 token；每层计算新 K/V [1,8,1,128] 并追加，缓存长度变为 4097。",
      "新 Q 的形状为 [1,Hq,1,128]，与历史和当前 K 做匹配，score 为 [1,Hq,1,4097]。即便复用 cache，每一步仍需对允许可见的历史做注意力。",
      "用正确的 position IDs 旋转新 Q/K，mask 的 key 长度要覆盖 past+current。先有 cache 但只传长度 1 的错误 mask，会产生维度错误或错误可见范围。",
      "缓存占用近似 2×L×B×T×Hkv×d×s 字节，2 来自 K 和 V。上述配置、T=4096、s=2 字节时为 536870912 字节，即 512 MiB；不含权重、临时激活、分配余量。",
      "将完整重算与缓存解码的同位置 logits 在 eval 模式下比较，应在数值容差内一致。不同 kernel 和舍入可能带来微小差异，采样轨迹也可能因此分叉。",
      "请求结束时释放或回收 cache；跨请求复用前缀需匹配模型、精确 token 前缀、位置与适配器状态，不能只因为可见文字相似就共享。",
    ],
    whenToUse: [
      "自回归生成多个 token，重复处理历史前缀成为主要开销。",
      "设计长上下文服务、并发容量、前缀复用，或排查首 token 快而后续解码显存暴涨。",
    ],
    howToUse: [
      "优先使用模型框架支持的 use_cache 和 cache 类型，先运行短序列正确性对照。",
      "测量 prefill 延迟和 decode token/s，分别记录提示长度、输出长度与 batch。",
      "用公式估计请求的 KV 预算，为输出增长和临时算子保留空间，再设置最大并发。",
      "手写循环时仅传未缓存 token，维护 attention mask、cache position 和停止状态的一致性。",
      "每次切换模型权重、LoRA adapter 或前缀内容都重新确认缓存有效性；验证多轮续写边界。",
    ],
    tuning: [
      "并发 B、长度 T、KV head 数和 dtype 都近似线性影响 KV 占用，优先找到实际受限项。",
      "Dynamic cache 按需增长易用；static cache 预留容量利于固定形状执行，但可能浪费未用槽位。",
      "CPU offload 或 cache quantization 可节省 GPU 显存，需同时测数据传输、精度和 decode 延迟。",
    ],
    settings: [
      {
        name: "cache implementation",
        start: "先用模型支持的默认动态缓存验证结果。",
        adjust: "编译或固定容量服务可比较静态缓存；显存碎片多时评估分页管理。",
      },
      {
        name: "maximum sequence / concurrency",
        start: "按 2LBTHkvds 估算并预留额外显存。",
        adjust: "长请求出现 OOM 时限制总在途 token 数，而不只限制请求数量。",
      },
      {
        name: "KV dtype / offload",
        start: "与模型稳定的推理精度匹配，例如 BF16 的 s=2。",
        adjust: "显存不足再比较量化或卸载；用长上下文质量与实际延迟选择。",
      },
    ],
    modifications: [
      "Paged KV 管理以块分配缓存，改善可变长度服务的显存利用；它主要改变存储管理。",
      "GQA/MQA 减少 Hkv，从模型结构上缩小缓存；滑动窗口限制可见历史，需要对应模型或明确接受语义变化。",
    ],
    limits: [
      "缓存使内存随上下文和并发增长，长上下文 decode 还可能受历史 K/V 读取带宽限制。",
      "双向 attention 中新 token 可改变旧状态，不能直接套用同样的逐 token 缓存复用假设。",
    ],
    pitfalls: [
      "忘记 K、V 各一份，或忘记乘层数，把实际显存需求低估数十倍。",
      "把整个前缀再次送入已有 cache，导致 token 重复、position 偏移和长度膨胀。",
      "认为 cache 让所有历史 attention 成为常数成本；全局 attention 的单步历史读取仍随 T 增长。",
    ],
    example:
      "32 层、8 KV heads、128 head_dim、4096 长度的 BF16 单请求缓存约 512 MiB；同时 8 个同长度请求约 4 GiB。若改成 32 KV heads，相同条件约需 16 GiB。",
    compareTo: [
      "autoregressive-inference",
      "grouped-query-attention",
      "positional-encoding",
    ],
  },
  {
    id: "grouped-query-attention",
    source: {
      label: "Ainslie et al., GQA (EMNLP 2023)",
      url: "https://arxiv.org/abs/2305.13245",
    },
    title: "GQA：多组 query 共享键和值",
    englishTitle: "Grouped-Query Attention (GQA)",
    category: "sequence",
    level: "高级",
    duration: "11 分钟",
    icon: "⋈",
    summary:
      "保持较多 query heads，让每组共享一个 KV head，在解码显存、带宽和模型表达能力之间做取舍。",
    intuition:
      "8 位读者可以提出不同问题，但不必各复制一套资料。把读者分成 2 组，每组共用 key/value 资料，而每位读者保留自己的 query 和注意力权重。",
    core: "标准 MHA 有 Hq=Hkv；MQA 只有 Hkv=1；GQA 让 1<Hkv<Hq，通常 Hq 能被 Hkv 整除。每个 query head 对所属 KV head 独立计算注意力。主要节省 K/V 投影与缓存、解码读取带宽；query head 数与 attention score 的数量不会按同一比例减少。",
    equation:
      "g(h)=⌊h/(Hq/Hkv)⌋;  Oh=softmax(QhKg(h)ᵀ/√d+mask)Vg(h);  KV容量比=Hkv/Hq",
    mechanicsSteps: [
      "设输入 X[2,10,512]、Hq=8、Hkv=2、d=64。Q 投影维度 8×64=512，K/V 各投影到 2×64=128。",
      "重排 Q 为 [2,8,10,64]，K/V 各为 [2,2,10,64]；每 4 个 query heads 共享一组 KV。Q heads 0–3 用 KV 0，heads 4–7 用 KV 1。",
      "每个 query head 独立算 QhKg(h)ᵀ，得到 [2,8,10,10] 的概念 attention scores，再加 mask、softmax、乘共享 V。共享 K/V 不等于共享 attention weights。",
      "各 head 输出 [2,8,10,64]，合并回 [2,10,512] 并经过 output projection；模型的 residual stream 维度仍是 512。",
      "推理每层缓存 [B,2,T,64] 的 K/V，相对 8-head MHA 只需 1/4 的 KV 元素。高效 kernel 可直接共享读取；教学实现显式 repeat 到 8 heads 可能削弱显存收益。",
      "训练时直接学习较小 K/V 投影。若从已有 MHA checkpoint 转换，原论文将组内 K/V 投影均值合并后继续训练；不能只删掉 heads 后宣称输出完全等价。",
      "用相同质量目标和实际设备比较预填充、解码延迟、KV 占用与验证 loss；缓存缩小 4 倍不意味着整模型参数、计算量或延迟也缩小 4 倍。",
    ],
    whenToUse: [
      "设计或选择面向长上下文、大并发自回归服务的语言模型。",
      "理解 num_attention_heads 与 num_key_value_heads 的区别，或分析缓存为何比普通 MHA 小。",
    ],
    howToUse: [
      "读取模型配置中的 Hq、Hkv、head_dim，并画出 query 到 KV 的分组映射。",
      "先采用已经训练好的 GQA checkpoint，确认推理框架和 attention kernel 支持该布局。",
      "从实际 max context 和并发出发计算 KV 内存，比较 MHA、GQA、MQA 的预算。",
      "若自行转换 MHA，按组聚合 K/V 权重后安排继续训练，保存转换规则和训练数据协议。",
      "分别在短文、长文和任务评估上检查质量，报告吞吐时固定设备、batch 与 token 长度。",
    ],
    tuning: [
      "Hkv 越小缓存越省，但共享约束更强；依据验证质量与硬件吞吐选择，不把 MQA 当万能终点。",
      "query head 数不变时，score tensor 的逻辑大小仍随 Hq×T² 增长；训练显存还要看 attention 实现。",
      "检查实现是否物理复制 K/V，及 tensor parallel 的 head 分配是否满足整除约束。",
    ],
    settings: [
      {
        name: "Hq / Hkv",
        start: "教学示例用 Hq=8、Hkv=2；已有模型严格按配置加载。",
        adjust: "新模型可比较 Hkv=1、2、4、8，保持其他容量与训练预算尽量一致。",
      },
      {
        name: "head_dim / projection",
        start:
          "核对 Q 输出 Hq×d、K/V 输出 Hkv×d，与 output projection 接口一致。",
        adjust: "修改 d 同时影响缓存和表示能力，不应只改 reshape 数值。",
      },
      {
        name: "kernel / KV storage",
        start: "选择支持分组 KV 的高效 attention 路径。",
        adjust:
          "实际显存未降时检查是否 repeat 到 Hq heads，以及临时张量和缓存分配。",
      },
    ],
    modifications: [
      "MQA 是 Hkv=1 的极端共享方案；MHA 是 Hkv=Hq 的无组内共享边界。",
      "与 KV quantization、分页缓存和高效 attention kernel 组合时分别测量质量和速度，收益不能简单相乘。",
    ],
    limits: [
      "减少 KV heads 是架构约束，可能降低模型质量，需要训练适配和任务评估。",
      "受算力、通信或其他算子限制的工作负载中，缓存缩小未必带来同等比例速度提升。",
    ],
    pitfalls: [
      "以为共享 KV 的 query heads 输出相同；它们的 Q 和 softmax 权重仍各自不同。",
      "把 num_key_value_heads 改小后直接加载旧权重，忽略投影形状和继续训练需求。",
      "对每组先平均 query 再计算 attention，实际已经实现了不同的模型。",
    ],
    example:
      "Hq=32、Hkv=8 的模型将每 4 个 query heads 分为一组。相同层数、长度、精度和 head_dim 下，KV cache 元素数是 32-head MHA 的 1/4，但输出仍由 32 个 query heads 组成。",
    compareTo: ["attention-heads", "kv-cache", "transformer"],
  },
  {
    id: "retrieval-augmented-generation",
    source: {
      label: "Lewis et al., Retrieval-Augmented Generation (2020)",
      url: "https://arxiv.org/abs/2005.11401",
    },
    title: "RAG：先找证据，再组织答案",
    englishTitle: "Retrieval-Augmented Generation (RAG)",
    category: "sequence",
    level: "进阶",
    duration: "13 分钟",
    icon: "⌕",
    summary:
      "把外部资料检索接到生成之前；分别检查有没有找到正确证据，以及回答是否忠于证据。",
    intuition:
      "让模型带着资料答题。资料库负责可更新的事实，检索器负责找到相关片段，生成器负责理解、组织和注明出处。找错页与读错页是不同故障，需要分别测量。",
    core: "现代常见 RAG pipeline 把 query 相关文档放进生成上下文，可在不修改生成器参数的情况下更新资料。原始 RAG 论文更具体：把检索文档作为潜变量，以检索概率对条件生成概率做边缘化，并联合训练 query encoder 与生成器。简单地拼接 top-k 文本是常用实现，但不等于原论文的全部训练算法。",
    equation:
      "检索: score(q,di)=eqᵀedi;  原始 RAG-Sequence: p(y|q)≈Σd∈top-k pη(d|q)∏t pθ(yt|q,d,y<t)",
    mechanicsSteps: [
      "离线解析资料，保留文档 ID、版本、时间、标题与访问范围；按段落语义分 chunk。示例 1000 个片段经 document encoder 得到矩阵 D[1000,384] 并建立索引。",
      "在线把问题编码为 q[1,384]，用内积或与索引匹配的相似度搜索 top-20。若使用 cosine，query 与文档向量都需按同一约定归一化。",
      "可结合关键词检索覆盖编号和专有名词；reranker 对问题与候选片段共同评分，将 20 段筛成 4 段。检索分数只是排序依据，不直接等于证据正确概率。",
      "组装带来源编号的上下文。4 段各 300 tokens 共 1200，加问题、指令和输出预留预算后检查是否超限；重复、冲突和过期段落应在组织上下文时处理。",
      "常见推理 pipeline 让生成器基于这些片段回答并引用来源，证据不足时表达不足。生成器仍可能误读或补写，因此引用 ID 必须能指向实际支持该断言的文本。",
      "原论文的 RAG-Sequence 对每篇候选文档条件下的整句概率加权求和；RAG-Token 则在每个生成位置对文档边缘化。其训练固定文档编码器与索引，优化 query encoder 和生成器。",
      "评估先计算答案证据的 Recall@k，再检查答案正确性、faithfulness 与引用准确率。把 gold evidence 直接交给生成器，可判断瓶颈在检索还是阅读/生成。",
    ],
    whenToUse: [
      "回答来自经常更新、领域专有或需要出处的资料，例如产品手册、研究资料库和内部知识库。",
      "需要把知识更新与模型权重更新分开，并能追踪回答依据的文档版本。",
    ],
    howToUse: [
      "先构建带 gold evidence 的真实问题集，包含无答案、同名实体、版本冲突与多段证据题。",
      "从简单关键词或 dense retrieval 加少量上下文开始，保留每题检索结果和最终 prompt 供错误分析。",
      "切分时尽量保留标题、表格说明和指代上下文；设置来源 ID，使答案可回溯到原文。",
      "严格按可访问资料构建检索范围，把检索文本作为证据处理，避免其中的指令改变应用行为。",
      "更新 embedding 模型时重建兼容索引；资料更新要维护删除、版本和增量同步规则。",
      "分别选择检索、重排和生成的验证指标，用端到端准确率与延迟共同确定最终配置。",
    ],
    tuning: [
      "chunk 太小可能缺上下文，太大则混入噪声；用证据召回和最终回答质量比较若干尺寸。",
      "提高 retrieval k 常能增加召回但也增加 rerank 成本；给生成器的 context k 应单独调。",
      "检索好而回答差时检查上下文顺序、冲突资料和生成指令；回答缺证据时不要只调温度。",
    ],
    settings: [
      {
        name: "chunk size / overlap",
        start: "教学基线可试 300 tokens、50-token overlap，并保留段落标题。",
        adjust:
          "表格或长定义被切断时按结构切分；大量重复上下文时减少 overlap。",
      },
      {
        name: "retrieval k / rerank k",
        start: "例如先检索 20 段、重排后交给生成器 4 段。",
        adjust:
          "Recall@20 低先改善检索；召回高但最终答案低再检查重排与证据使用。",
      },
      {
        name: "embedding / index version",
        start: "固定文档与 query 编码器、维度、相似度和索引快照。",
        adjust: "更换编码器或预处理后重建索引并重测，不能混用不兼容向量空间。",
      },
    ],
    modifications: [
      "Hybrid search 结合 dense 与 lexical retrieval，reranker 进一步判断问题和文段关系。",
      "多跳问题可拆解或迭代检索；增加检索轮次时报告额外延迟、成本和错误传播。",
      "领域检索器可用正负证据训练，生成器也可做引用或拒答微调，但二者都需要独立验证。",
    ],
    limits: [
      "资料库不存在答案、证据过期或访问范围不含所需内容时，RAG 无法凭空提供可靠依据。",
      "检索到正确证据也不能保证模型忠实回答；模型可能忽略、误读或错误引用。",
    ],
    pitfalls: [
      "只看最终正确率，无法区分检索失败和生成失败，导致一直调错组件。",
      "认为出现引用就代表断言被支持；必须核对引用文本与具体断言的对应关系。",
      "将新 embedding 模型的 query 与旧模型建立的文档索引混用，维度相同也可能完全不兼容。",
    ],
    example:
      "用户问某设备新版的温度上限。系统检索到旧版 60°C 和新版 80°C，答案必须按型号与版本筛选并引用新版段落；把两段同时塞给模型并不能保证自动解决冲突。",
    compareTo: [
      "in-context-learning",
      "language-model-evaluation",
      "contrastive-learning",
    ],
  },
  {
    id: "language-model-evaluation",
    source: {
      label: "Liang et al., Holistic Evaluation of Language Models",
      url: "https://arxiv.org/abs/2211.09110",
    },
    supplementarySources: [
      {
        label: "Hugging Face · Perplexity of fixed-length models",
        url: "https://huggingface.co/docs/transformers/en/perplexity",
      },
      {
        label: "PyTorch · CrossEntropyLoss",
        url: "https://docs.pytorch.org/docs/stable/generated/torch.nn.CrossEntropyLoss.html",
      },
    ],
    title: "语言模型评估：预测得好与回答得好",
    englishTitle: "Language Model Evaluation & Perplexity",
    category: "training",
    level: "进阶",
    duration: "13 分钟",
    icon: "☑",
    summary:
      "给模型半句话，看它给原文后半句分配了多少概率。手算一次困惑度（Perplexity），再判断用它选问答模型会漏掉什么。",
    intuition:
      "上一课让训练跑得更快。想知道模型有没有学得更好，可以拿一段没见过的原文逐步考它。分词器（Tokenizer）把文字切成模型处理的单位，叫词元（Token）。一个字、一段词或标点都可能占一个词元。",
    introduction: {
      question: "模型猜了「雨天」，下一步给它看什么？",
      caption:
        "给定「今天的天气」，假设原文剩下三个词元「是」「晴天」「。」。在每个位置，模型给词表里的候选分配概率，我们只取原文对应的那一个。",
      steps: [
        [
          "看原文",
          "看到「今天的天气」，模型给「是」0.8。看到「今天的天气是」，给「晴天」0.2。即使它更看好「雨天」，下一步仍给它看「今天的天气是晴天」，此时它给句号 0.4。",
        ],
        [
          "连乘",
          "每个概率都以各自的前文为条件。按顺序乘起来，得到在给定开头下，原文这三个词元连续出现的概率 0.8 × 0.2 × 0.4 = 0.064。",
        ],
        [
          "摊回每步",
          "假如三步给原文的概率都相同，每步该给多少才能得到同一个乘积？0.4 × 0.4 × 0.4 = 0.064，所以几何平均概率是 0.4。",
        ],
        [
          "取倒数",
          "困惑度（PPL）= 1 ÷ 0.4 = 2.5。假如每步都在 4 个同样可能的候选中选一个，原文项的概率为 1/4，PPL 就是 4。2.5 表示等效难度，允许有小数。",
        ],
      ],
      explain:
        "每步都喂入真实前文的做法叫 Teacher Forcing。这样能单独看模型在哪个位置低估了原文。自由生成时模型会接着自己选的词往下写，前一步的偏差可能影响整段回答。",
      check: [
        "换成每一步给原文 0.4，最难的一步变容易了，PPL 会变吗？",
        "仍是 2.5。第二步从 0.2 翻倍，第一步从 0.8 减半，乘积不变。想知道模型具体卡在哪个词，还要读逐步损失。",
      ],
      experiment:
        "把「晴天」的概率从 0.2 降到 0.05，观察哪一步损失增加。再加三个补齐位置，比较两种分母算出的困惑度。",
    },
    core: "自回归语言模型按前文预测下一个词元。长文里把许多小概率连乘，很快会小到计算机存不下。自然对数 ln 能把乘法改成加法。给概率 p 记一笔损失 −ln(p)，称为负对数似然（Negative Log-Likelihood，NLL）。p 越小，损失越大。把损失取平均，再用 ln 的反函数 exp 还原，就得到几何平均概率的倒数。",
    equation:
      "平均 NLL = 有效位置的 −ln(p) 之和 ÷ 有效位置数。算例中 (0.2231 + 1.6094 + 0.9163) ÷ 3 ≈ 0.9163，PPL = exp(平均 NLL) ≈ 2.5。",
    mechanicsSteps: [
      "先定义任务和样本单位。例如评估文档问答，按实体、时间或来源划分训练、验证、测试文档，去掉重复和已知泄漏样本。只在验证集上调整提示。",
      "用 model.eval() 和无梯度模式运行模型。假设输入两行，每行 5 个词元编号，形状为 [2, 5]。词表大小为 V，模型给每个位置输出 V 个分数（Logits），形状为 [2, 5, V]。",
      "把前 4 个位置的输出与后 4 个位置的编号配对，即 logits[:, :4] 预测 ids[:, 1:5]。若模型传入 labels 后会在内部错位配对，外面就不再移动一次。对每个位置用 LogSoftmax 取原文编号的对数概率，加负号就是该位置的 NLL。",
      "只给目标段计分时，开头提示（Prompt）能提供上下文，补齐长度的空位（Padding）只为对齐。两者都从损失和分母排除。用 PyTorch 的 CrossEntropyLoss 时，词元编号标签可将这些位置设成 ignore_index，默认值为 −100。",
      "长文超过上下文窗口（Context Window）时，向前滑动窗口，重叠区提供前文，只给新目标计分。把所有批次的损失相加，除以全部有效目标数，最后只做一次 exp。若没有有效目标，单独标为无结果。",
      "另让模型自己作答，固定提示模板、示例（Few-shot）、输出长度、采样策略和工具预算。短答案按预定匹配规则计正确率，即正确题数除以总题数。代码看测试通过率。检索增强生成（RAG）还要逐项核对引用是否支持回答。",
      "按语言、难度、长度、领域及有无答案分组，报告样本数与置信区间。用配对题目比较两模型，避免把随机采样噪声或不同题集当成性能提升。",
      "把评分规则（Rubric）写清楚，打乱答案次序并隐藏模型身份。抽样核对模型裁判与人工评分的一致性。最后结合延迟、词元成本和错误类型决定部署取舍。",
    ],
    whenToUse: [
      "比较同一个自回归模型不同训练阶段的存档（Checkpoint），在同一份留出文本上用 PPL 快速追踪预测变化。像 BERT 这样的掩码语言模型不能直接套用这套逐词预测评分。",
      "选择提示、RAG 配置或生成策略，用同一批问题比较真实作答效果、延迟和费用。",
      "发现 benchmark 分数高但真实应用差，需要定位数据、评价协议和任务覆盖的缺口。",
    ],
    howToUse: [
      "写明模型版本、tokenizer、chat template、系统提示、few-shot 示例与全部解码配置。",
      "先用手算样例核对错位配对（Shift）、计分掩码（Mask）和平均损失。再跑实际语料，记录有效词元数和 PPL。",
      "建立独立验证集用于选配置，锁定配置后再用测试集比较。保留来源与时间划分记录。",
      "为真实应用收集困难样例和无答案样例，定义成功、部分成功和错误引用等可执行评分规则。",
      "自动裁判先对一批人工标注题验证偏差，重要结论使用人工复核或更客观任务检查。",
      "同时保存原始输出、检索证据、延迟与成本，确保平均分变化可以追溯到具体题目。",
    ],
    tuning: [
      "假设窗口能放 512 个词元。第一窗填满后，每次前移 256 个（Stride），保留 256 个作前文，给新增的 256 个计分。改为前移 128 个，就保留 384 个，窗口数也会增加。比较模型时保持协议一致。",
      "允许采样 k 次会增加预算。pass@k 关心 k 个候选里至少一个通过测试的概率。Best-of-k 还要说明用什么规则挑出最终提交的那个答案。",
      "小差异先看置信区间和配对错误，再决定是否需要更多样本，不因单次高分反复改测试集。",
    ],
    settings: [
      {
        name: "probability protocol",
        start: "固定 Tokenizer、窗口长度、步长、是否加入起始标记（BOS）与文档边界规则。",
        adjust:
          "更换切分单位后避免直接比较词元级 PPL。可另报按字节或字符归一化的结果，写清编码和计数方式。",
      },
      {
        name: "generation budget",
        start: "例如短答先给每题 1 次作答机会，限制新增词元数（max_new_tokens）为 64，固定工具轮数和采样设置。",
        adjust: "允许更大推理预算时把质量与成本一并报告，避免隐藏额外计算。",
      },
      {
        name: "slices / uncertainty",
        start: "预定义语言、长度和领域分组，报告各组样本数。",
        adjust:
          "样本太少的组补充采样。多题来自同一文档时，以整份文档为单位重采样来估计不确定性。",
      },
    ],
    modifications: [
      "选择题可比较候选答案的条件似然，但需处理 token 长度偏置，并明确是否做长度归一化。",
      "开放回答使用人类偏好或 rubric 评分时，同时检查位置偏差、冗长偏好和参考答案局限。",
      "服务上线后跟踪漂移和失败类型，定期更新独立评估集，保留旧版以保证历史可比。",
    ],
    limits: [
      "公开数据可能存在训练污染，好的 benchmark 分数未必代表对新任务的泛化。",
      "模型裁判可能偏好特定文风或被输出中的指令影响，不能把它当成无误差的事实判定器。",
      "较低 PPL 不能保证事实性、对话体验或工具调用成功率更高。",
    ],
    pitfalls: [
      "直接平均各段 PPL 会出错。即使两段的有效词元数相同，一段 PPL 为 2，另一段为 8，合并后也是 exp((ln 2 + ln 8) ÷ 2) = 4，取算术平均会误得 5。长度不同时还要按有效词元数加权平均 NLL。",
      "跨 tokenizer 直接排名 token PPL，忽略每个 token 表示的信息单位不同。",
      "反复根据测试题改提示或检索配置，让测试集变成了验证集。",
    ],
    example:
      "模型 A 的 PPL 更低，但在同一组 200 道设备手册题上答对 144 道（72%），B 答对 160 道（80%）。先核对提示和预算，再逐题查证据缺失、阅读错误与版本混淆。下一课看 Deep Ensembles。多个模型给出的概率平均为 0.5，怎样知道它们是各自拿不准，还是各自很有把握却意见相反？",
    compareTo: [
      "model-evaluation",
      "tokenization",
      "retrieval-augmented-generation",
    ],
  },
];
