// The same ten synthetic validation items are used in both lessons. An
// abstention removes a prediction from the risk denominator, never from coverage.
function mountCoverage(root, site) {
  const key = site + ":coverage-practice:v1";
  const original = [99, 97, 95, 94, 92, 90, 85, 80, 75, 70];
  const groups = [
    ["all", "总体"],
    ["interior", "内部"],
    ["boundary", "边界"],
  ];
  const items = original.map((score, index) => ({
    score,
    group: index < 6 ? "interior" : "boundary",
    correct: index < 8,
  }));
  const scoreAt = (i, mode) =>
    mode === "swap" && (i === 0 || i === 9) ? original[9 - i] : original[i];
  const pct = (n, d) => Math.round((n / d) * 1000) / 10 + "%";
  const f = (value) => (value / 100).toFixed(2);
  function read() {
    let saved;
    try {
      saved = JSON.parse(sessionStorage.getItem(key));
    } catch {}
    const t = saved?.threshold;
    return {
      threshold:
        Number.isInteger(t) && t >= 50 && t <= 100 && t % 5 === 0 ? t : 90,
      mode: saved?.mode === "swap" ? "swap" : "base",
      answer: ["90", "85", "none"].includes(saved?.answer) ? saved.answer : "",
    };
  }
  let state = read();
  const q = (s) => root.querySelector(s);
  root.innerHTML = `
    <h2 id="rc-title">准确率 100%，边界点呢？</h2>
    ${site === "ai" ? "<p>换到 Spatial 分类。现在每个点只预测一个标签，分数越高越愿意自动回答。这里的 Coverage 数的是回答了多少点。上一个实验数的是预测集覆盖了多少真实答案。</p>" : ""}
    <p>10 个合成验证点，预测和真值固定。只接受分数 ≥ <b>τ</b> 的点。调高 τ，谁被排除了？</p>
    <div class="rc-grid">
      <div>
        <div class="rc-actions" role="group" aria-label="分数排序">
          <button type="button" data-rc-case="base">原始分数</button>
          <button type="button" data-rc-case="swap">交换 1 和 10 的分数</button>
        </div>
        <div class="rc-samples">
          <div class="rc-labels"><span>内部 · 1–6</span><span>边界 · 7–10</span></div>
          <ol aria-label="按编号查看每个点的分数、预测对错和是否被接受">${items
            .map(
              (d, i) =>
                `<li data-rc-id="${i + 1}" class="${d.correct ? "rc-right" : "rc-wrong"}"><span>${i + 1}</span><b>${d.correct ? "✓" : "×"}</b><small></small></li>`,
            )
            .join("")}</ol>
          <p class="rc-legend">下排为分数　✓ 对　× 错　斜纹拒答</p>
        </div>
        <label for="rc-threshold">接受阈值 τ <output for="rc-threshold"></output></label>
        <div class="rc-range"><span>0.50</span><input type="range" min="50" max="100" step="5" autocomplete="off" id="rc-threshold"><span>1.00</span></div>
        <div class="rc-actions" role="group" aria-label="阈值示例">
          <button type="button" data-rc-t="50">全收</button>
          <button type="button" data-rc-t="85">0.85</button>
          <button type="button" data-rc-t="90">0.90</button>
          <button type="button" data-rc-t="100">全拒</button>
        </div>
      </div>
      <div>
        <p class="rc-status" role="status"></p>
        <table>
          <caption>同一批点，分母怎样变？</caption>
          <thead><tr><th scope="col">位置</th><th scope="col">Coverage<small>接受 / 全部</small></th><th scope="col">Risk<small>错判 / 接受</small></th></tr></thead>
          <tbody>${groups.map(([id, label]) => `<tr data-rc-row="${id}"><th scope="row">${label}</th><td data-rc-coverage></td><td data-rc-risk></td></tr>`).join("")}</tbody>
        </table>
        <p class="rc-explain"></p>
      </div>
    </div>
    <div class="rc-challenge">
      <h3>至少接受 1 个边界点，且所有接受的预测都正确。当前排序下，最高能设到哪档？</h3>
      <div class="rc-actions" role="group" aria-label="判断最高可行阈值">
        <button type="button" data-rc-answer="90">0.90</button>
        <button type="button" data-rc-answer="85">0.85</button>
        <button type="button" data-rc-answer="none">无解</button>
      </div>
      <p class="rc-feedback" role="status"></p>
    </div>
    <p class="rc-note">${
      site === "ai"
        ? "这里的 Coverage 是模型愿意回答的比例。Conformal coverage 看预测集包含真值的比例。τ 筛掉低分样本，α 控制预测集的目标漏盖率，两者不能互换。"
        : "边界点全部拒答时，不能用内部点的准确率描述边界。换到新 donor，要重新核对各区域的 Coverage 和 Risk，并给拒答的点安排复核。"
    }
      分数只用于排序，0.90 不保证九成正确。在验证集选阈值，另用独立测试集报告结果。
      <a href="https://proceedings.mlr.press/v97/geifman19a.html" target="_blank" rel="noopener noreferrer">SelectiveNet · 指标定义 ↗</a> 数字为教学示例。</p>`;

  const range = q("#rc-threshold");
  const marks = [...root.querySelectorAll("[data-rc-id]")];
  function draw() {
    const { mode, threshold, answer } = state;
    range.value = String(threshold);
    range.setAttribute("aria-valuetext", f(threshold));
    q("output").textContent = f(threshold);
    for (const [name, value] of [
      ["case", mode],
      ["t", String(threshold)],
      ["answer", answer],
    ]) {
      const attr = "data-rc-" + name;
      for (const button of root.querySelectorAll("[" + attr + "]"))
        button.setAttribute(
          "aria-pressed",
          String(button.getAttribute(attr) === value),
        );
    }
    const stats = { all: [0, 0, 0], interior: [0, 0, 0], boundary: [0, 0, 0] };
    items.forEach((d, i) => {
      const score = scoreAt(i, mode);
      const accepted = score >= threshold;
      const mark = marks[i];
      mark.classList.toggle("rc-off", !accepted);
      mark.querySelector("small").textContent = f(score).slice(1);
      mark.setAttribute(
        "aria-label",
        `第 ${i + 1} 点，${d.group === "interior" ? "内部" : "边界"}，分数 ${f(score)}，${d.correct ? "正确" : "错误"}，${accepted ? "接受" : "拒答"}`,
      );
      for (const group of [stats.all, stats[d.group]]) {
        group[0]++;
        if (accepted) {
          group[1]++;
          if (!d.correct) group[2]++;
        }
      }
    });
    for (const [name] of groups) {
      const [total, n, errors] = stats[name];
      const row = q('[data-rc-row="' + name + '"]');
      row.querySelector("[data-rc-coverage]").innerHTML =
        `${n}/${total} <b>${pct(n, total)}</b>`;
      row.querySelector("[data-rc-risk]").innerHTML = n
        ? `${errors}/${n} <b>${pct(errors, n)}</b>`
        : "0/0 <b>未定义</b>";
    }
    const [, n, errors] = stats.all;
    const [, border, miss] = stats.boundary;
    q(".rc-status").textContent = n
      ? `接受 ${n}/10，答对 ${n - errors}/${n}，准确率 ${pct(n - errors, n)}。边界接受 ${border}/4。`
      : "接受 0/10。没有可评分的预测，准确率和 Risk 都未定义。";
    q(".rc-explain").textContent = !n
      ? "分母为 0 时，不能把 0/0 当作零风险。试试把 τ 降到 0.95。"
      : !border
        ? "没有边界点进入评分。这里的准确率只反映被接受的内部点。"
        : threshold <= 70
          ? "最低分是 0.70，等于阈值也会被接受。调到 0.75，第一个被排除的是" +
            (mode === "swap"
              ? "答对的 1 号，Risk 从 2/10 升到 2/9。"
              : "答错的 10 号，Risk 从 2/10 降到 1/9。")
          : mode === "swap"
            ? "10 号错判得了 0.99，1 号正确却降到 0.70。高分错误被保留，提高阈值也可能使 Risk 上升。"
            : `边界接受 ${border} 个，其中错 ${miss} 个。另有 ${4 - border} 个边界点待复核。算总体 Risk 时，先分别合计错判数和接受数，再相除。`;
    const possible = mode === "base";
    q(".rc-feedback").textContent = answer
      ? (answer === (possible ? "85" : "none") ? "判断正确。" : "再看分数。") +
        (possible
          ? "7 号是得分最高的边界点。τ = 0.85 时恰好接受它，7 个预测全对。升到 0.90 就会漏掉所有边界点。"
          : "10 号既是错判又是最高分。只要接受一个点就会选中它，全部拒答又不满足边界要求。换个阈值无法修复这次排序。")
      : "";
  }
  function update(changes) {
    Object.assign(state, changes);
    draw();
    try {
      sessionStorage.setItem(key, JSON.stringify(state));
    } catch {}
  }
  const events = new AbortController();
  const config = { signal: events.signal };
  range.addEventListener(
    "input",
    () => update({ threshold: range.valueAsNumber }),
    config,
  );
  root.addEventListener(
    "click",
    (e) => {
      const el = e.target.closest("button");
      if (!el) return;
      const { rcCase, rcT, rcAnswer } = el.dataset;
      if (rcCase && rcCase !== state.mode) update({ mode: rcCase, answer: "" });
      if (rcT) update({ threshold: Number(rcT) });
      if (rcAnswer) update({ answer: rcAnswer });
    },
    config,
  );
  const restore = () => {
    state = read();
    draw();
  };
  window.addEventListener("pageshow", restore, config);
  draw();
  return () => events.abort();
}

export { mountCoverage };
