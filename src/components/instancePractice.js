// A six-pixel, single-class example. All pixels are foreground in both maps.
// Match disjoint instances using exact integers before rounding for display.
function evaluatePartition(bits) {
  const runs = [];
  let first = 1;
  for (let last = 1; last <= 6; last++) {
    if (last !== 6 && !(bits & (1 << (last - 1)))) continue;
    const size = last - first + 1;
    const pairs = [1, 4].map((start) => {
      const overlap = Math.max(
        0,
        Math.min(last, start + 2) - Math.max(first, start) + 1,
      );
      const union = 3 + size - overlap;
      return { overlap, union, hit: 2 * overlap > union };
    });
    runs.push({ first, last, size, pairs });
    first = last + 1;
  }
  const hits = runs.flatMap((run) => run.pairs.filter((pair) => pair.hit));
  const tp = hits.length,
    fp = runs.length - tp,
    fn = 2 - tp;
  const denom = tp + 0.5 * (fp + fn);
  const sum = hits.reduce((s, p) => s + p.overlap / p.union, 0);
  return {
    runs,
    tp,
    fp,
    fn,
    denom,
    sum,
    rq: tp / denom,
    sq: tp ? sum / tp : null,
    pq: sum / denom,
  };
}

function mountInstances(root, site, recordPart) {
  const key = site + ":instances:v1";
  const layouts = { merged: 0, perfect: 4, shift: 2, split: 5 };
  const gaps = [1, 2, 3, 4, 5];
  const fmt = (x) => (x == null ? "未定义" : Number(x.toFixed(3)).toString());
  function read() {
    let data;
    try {
      data = JSON.parse(sessionStorage.getItem(key));
    } catch {}
    return {
      bits:
        Number.isInteger(data?.bits) && data.bits >= 0 && data.bits < 32
          ? data.bits
          : 0,
      answer: ["same", "lower"].includes(data?.answer) ? data.answer : "",
      inspect:
        typeof data?.inspect === "string" && /^[AB][1-6]$/.test(data.inspect)
          ? data.inspect
          : "A1",
      concentrated: data?.concentrated === true,
    };
  }
  let state = read(),
    saved = true;
  const q = (s) => root.querySelector(s);
  root.innerHTML = `
    <h2 id="instances-title">Dice 满分，细胞数就对吗？</h2>
    <p>6 个合成像素来自同类细胞 A 和 B。点 ＋ 或 − 改预测边界，看看哪些对象能配对。</p>
    <div class="pq-board">
      <div>
        <div class="pq-modes" role="group" aria-label="分割示例">
          <button type="button" data-layout="merged">合并</button>
          <button type="button" data-layout="perfect">对齐</button>
          <button type="button" data-layout="shift">偏一格</button>
          <button type="button" data-layout="split">多切一刀</button>
        </div>
        <div class="pq-chart">
          <div class="pq-head"><b>真值 · 2 个</b><span>像素编号 1–6</span></div>
          <div class="pq-truth" role="img" aria-label="真值 A 占 1 到 3，B 占 4 到 6"><span>A</span><span>B</span></div>
          <div class="pq-number" aria-hidden="true">${[1, 2, 3, 4, 5, 6].map((n) => "<span>" + n + "</span>").join("")}</div>
          <div class="pq-prediction" role="img"></div>
          <div class="pq-cuts" role="group" aria-label="编辑预测边界">${gaps.map((g) => `<button data-cut="${g}" type="button" aria-label="在像素 ${g} 和 ${g + 1} 之间切开"></button>`).join("")}</div>
          <div class="pq-head"><b class="pq-count"></b><span>＋ 切开　− 合上</span></div>
        </div>
        <div class="pq-live" role="status" aria-atomic="true">
          <div><span>Dice <b data-metric="dice">1</b></span><span>PQ <b data-metric="pq"></b></span></div>
          <p class="pq-reason"></p>
        </div>
      </div>
      <div id="instances-pairs" tabindex="-1">
        <h3>点分数算 IoU，超过 0.5 才匹配</h3>
        <table aria-label="预测对象与真值逐对比较，分数为交集像素数除以并集像素数">
          <thead><tr><th scope="col">预测</th><th scope="col">对 A</th><th scope="col">对 B</th><th scope="col">匹配</th></tr></thead>
          <tbody></tbody>
        </table>
        <p class="pq-sample" role="status"></p>
        <div class="pq-metrics">
          <span>配对 TP <b data-metric="tp"></b></span>
          <span>误检 FP <b data-metric="fp"></b></span>
          <span>漏掉 FN <b data-metric="fn"></b></span>
        </div>
        <p class="pq-denom"></p>
        <p class="pq-formula"></p>
      </div>
    </div>
    <div class="pq-breakdown">
      <h3>分开看轮廓和检出</h3>
      <p>前景 Dice = 2 × 6 / (6 + 6) = 1，因为每个像素都被预测为前景。Segmentation Quality（SQ）只平均已匹配的 IoU。Recognition Quality（RQ）还会惩罚未匹配的预测和漏掉的真值。</p>
      <div class="pq-quality">
        <span>SQ <b data-metric="sq"></b></span><span>RQ <b data-metric="rq"></b></span>
      </div>
      <p class="pq-product"></p>
    </div>
    <div id="instances-rna" class="pq-transfer" tabindex="-1">
      <h3>边界偏一格，RNA 计数会差多少？</h3>
      <p>这里同一基因共有 12 个合成计数。横轴为像素编号，虚线表示预测边界。先试「偏一格」，再切换分布，比较 P1 和 A 的计数。</p>
      <div class="pq-modes" role="group" aria-label="合成 RNA 分布">
        <button type="button" data-rna="even">均匀分布</button><button type="button" data-rna="peak">集中在第 3 格</button>
      </div>
      <div class="pq-histogram">
        <div class="pq-rna" role="img"></div>
        <div class="pq-number" aria-hidden="true">${[1, 2, 3, 4, 5, 6].map((i) => "<span>" + i + "</span>").join("")}</div>
      </div>
      <div class="pq-totals" role="status"></div>
      <div class="pq-local" role="group" aria-label="就地对比分界">
        <button type="button" data-local="perfect">对齐</button>
        <button type="button" data-local="shift">偏一格</button>
      </div>
      <button class="pq-up" type="button" data-pq-up>↑ 回到图，调整边界</button>
    </div>
    <div id="instances-quiz" class="pq-challenge" tabindex="-1">
      <h3>如果只把第 3 格的 RNA 移到第 2 格，预测和真值边界都不变，PQ 会怎样？</h3>
      <div class="pq-modes" role="group" aria-label="判断 PQ 的变化">
        <button type="button" data-pq-answer="lower">一定下降</button><button type="button" data-pq-answer="same">保持不变</button>
      </div>
      <p class="pq-feedback" role="status"></p>
    </div>
    <p class="pq-note">这里按单一类别、无重叠的实例计算 <a href="https://arxiv.org/abs/1801.00868" target="_blank" rel="noopener noreferrer">Panoptic Quality ↗</a>。真实数据还要区分类别、背景和忽略区域。
    ${site === "bio" ? "核与完整细胞要分开评分。没有可信的实例真值时，不能用分配到的 RNA 多来代替 PQ。" : "比较分割模型时，在独立图像上分别检查小对象、拥挤区域和稀有类别，避免只看像素均值。"}
    <a href="https://doi.org/10.1038/s41592-026-03272-x" target="_blank" rel="noopener noreferrer">Spatial 分割评估 ↗</a> 还考察表达和形态等不同维度。以上数字仅供练习。</p>`;

  const pressed = (name, value) => {
    for (const el of root.querySelectorAll("[" + name + "]"))
      el.setAttribute("aria-pressed", String(el.getAttribute(name) === value));
  };
  function inspectPair(runs) {
    const index = Number(state.inspect[1]) - 1;
    const run = runs[index],
      label = state.inspect[0];
    const pair = run.pairs[label === "A" ? 0 : 1];
    pressed("data-iou", state.inspect);
    const { overlap, union } = pair;
    const compare =
      overlap * 2 === union
        ? "= 0.5，等于门槛仍不匹配"
        : pair.hit
          ? "> 0.5，匹配"
          : "< 0.5，不匹配";
    q(".pq-sample").textContent =
      `P${index + 1} 对 ${label} 的交集是 ${overlap} 格，并集是 ${run.size} + 3 − ${overlap} = ${union} 格。IoU = ${overlap}/${union} ${compare}。`;
  }
  function draw() {
    const { bits, concentrated, answer } = state;
    const { runs, tp, fp, fn, sum, denom, sq, rq, pq } =
      evaluatePartition(bits);
    const pred = q(".pq-prediction");
    const cells = runs.map(
      (r, i) =>
        `P${i + 1} 占 ${r.first === r.last ? r.first : r.first + " 到 " + r.last}`,
    );
    pred.setAttribute("aria-label", "预测 " + cells.join("，"));
    pred.innerHTML = runs
      .map(
        (r, i) => `<span style="grid-column:span ${r.size}">P${i + 1}</span>`,
      )
      .join("");
    for (const g of gaps) {
      const el = q('[data-cut="' + g + '"]');
      const active = !!(bits & (1 << (g - 1)));
      el.setAttribute("aria-pressed", String(active));
      el.textContent = active ? "−" : "+";
    }
    q(".pq-count").textContent = "预测 · " + runs.length + " 个";
    pressed(
      "data-layout",
      Object.keys(layouts).find((k) => layouts[k] === bits),
    );
    for (const [name, value] of Object.entries({ tp, fp, fn, pq, sq, rq }))
      q('[data-metric="' + name + '"]').textContent = fmt(value);
    pressed(
      "data-local",
      Object.keys(layouts).find((k) => layouts[k] === bits),
    );
    q(".pq-reason").textContent =
      bits === 0
        ? "P1 对 A、B 的 IoU 都是 0.5，刚好不达标。试试从中间切开。"
        : bits === 4
          ? "边界对齐，A、B 都完整匹配。试试再切一刀。"
          : runs.length === 2
            ? "预测数量正确，分界线却偏了 " +
              Math.abs(runs[0].last - 3) +
              " 格。Dice 看不见这处错位。"
            : tp === 2
              ? "两个真值都找到了匹配，但仍有 " + fp + " 个预测未匹配。"
              : "分得太碎或跨过真值边界，只有 " + tp + " 对通过匹配。";
    q("tbody").innerHTML = runs
      .map((run, i) => {
        const match = run.pairs.findIndex((pair) => pair.hit);
        return `<tr><th scope="row">P${i + 1}</th>${run.pairs.map((p, j) => `<td><button type="button" data-iou="${"AB"[j]}${i + 1}" data-hit="${p.hit}" aria-label="P${i + 1} 对 ${"AB"[j]}，IoU 为 ${p.overlap}/${p.union}">${p.overlap}/${p.union}</button></td>`).join("")}<td>${match < 0 ? "无" : "✓ " + "AB"[match]}</td></tr>`;
      })
      .join("");
    if (Number(state.inspect[1]) > runs.length) state.inspect = "A1";
    inspectPair(runs);
    q(".pq-denom").textContent =
      `分母 = TP + (FP + FN)/2 = ${tp} + (${fp} + ${fn})/2 = ${denom}`;
    const fractions = runs.flatMap((r) =>
      r.pairs.filter((p) => p.hit).map((p) => p.overlap + "/" + p.union),
    );
    q(".pq-formula").textContent =
      `PQ = 匹配的 IoU 之和 ÷ 分母 = (${fractions.join(" + ") || 0}) ÷ ${denom} ≈ ${fmt(pq)}`;
    q(".pq-product").textContent = tp
      ? `SQ ≈ ${fmt(sum)} ÷ ${tp}，RQ = ${tp} ÷ ${denom}。用未舍入值相乘，SQ × RQ ≈ ${fmt(pq)}。`
      : "没有匹配对，SQ 的分母为 0。直接用上面的 PQ 公式，分子为 0，所以 PQ = 0。";
    const counts = concentrated ? [1, 1, 7, 1, 1, 1] : [2, 2, 2, 2, 2, 2];
    pressed("data-rna", concentrated ? "peak" : "even");
    const total = (lo, hi) =>
      counts.slice(lo - 1, hi).reduce((a, b) => a + b, 0);
    const totals = runs.map(
      (r, i) => "P" + (i + 1) + " = " + total(r.first, r.last),
    );
    const bars = q(".pq-rna");
    bars.setAttribute(
      "aria-label",
      "6 格计数依次为 " + counts.join("、") + "。" + cells.join("，"),
    );
    if (!bars.children.length)
      bars.innerHTML = "<span><b></b><i></i></span>".repeat(6);
    counts.forEach((n, i) => {
      const bar = bars.children[i];
      bar.classList.toggle("pq-end", Boolean(bits & (1 << i)));
      bar.firstChild.textContent = n;
      bar.lastChild.style.height = n * 6 + "px";
    });
    q(".pq-totals").innerHTML =
      `<p>真值　A = ${total(1, 3)}，B = ${total(4, 6)}</p><p>预测　${totals.join("，")}</p><p>${bits === 2 ? `第 3 格被分给了 P2，P1 相比 A 少 ${counts[2]} 个计数。变的是计数，PQ 仍为 ${fmt(pq)}。` : bits === 0 ? "A 和 B 的计数都进了 P1。总数没变，两个细胞的信号却混到了一起。" : bits === 4 ? "P1 和 A、P2 和 B 的计数相等。边界对齐，PQ = 1。" : "点下方的「偏一格」，比较 P1 与 A 的计数差。"}</p>`;
    pressed("data-pq-answer", answer);
    q(".pq-feedback").textContent = answer
      ? (answer === "same" ? "判断正确。" : "再看分子。") +
        "PQ 只用实例匹配和像素重叠。若第 2、3 格分属不同预测对象，计数会变，PQ 仍相同。"
      : "";
  }
  const events = new AbortController();
  const config = { signal: events.signal };
  root.addEventListener(
    "click",
    (event) => {
      const el = event.target.closest("button");
      if (!el) return;
      const { cut, layout, rna, pqAnswer, local, iou } = el.dataset;
      recordPart(
        iou
          ? "instances-pairs"
          : local || rna
            ? "instances-rna"
            : pqAnswer
              ? "instances-quiz"
              : "instances",
      );
      const anchor = local || rna ? el.getBoundingClientRect().top : null;
      if (cut) state.bits ^= 1 << (Number(cut) - 1);
      else if (layout || local) state.bits = layouts[layout || local];
      else if (iou) state.inspect = iou;
      else if (rna) state.concentrated = rna === "peak";
      else if (pqAnswer) state.answer = pqAnswer;
      else if (el.hasAttribute("data-pq-up")) {
        q('[data-layout="shift"]').focus({ preventScroll: true });
        root.scrollIntoView({ block: "start", behavior: "instant" });
        return;
      } else return;
      if (iou) inspectPair(evaluatePartition(state.bits).runs);
      else {
        draw();
        // The table above may have changed height. Keep this local comparison
        // pinned to the pressed control on a narrow screen.
        if (anchor !== null)
          window.scrollBy({
            top: el.getBoundingClientRect().top - anchor,
            behavior: "instant",
          });
      }
      try {
        sessionStorage.setItem(key, JSON.stringify(state));
        saved = true;
      } catch {
        saved = false;
      }
    },
    config,
  );
  window.addEventListener(
    "pageshow",
    (event) => {
      if (event.persisted && saved) {
        state = read();
        draw();
      }
    },
    config,
  );
  draw();
  return () => events.abort();
}

export { mountInstances };
