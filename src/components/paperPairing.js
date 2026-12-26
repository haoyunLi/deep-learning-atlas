// A synthetic join error after retrieval. Re-encoding the records would change
// similarities, so this exercise deliberately freezes them and swaps only y.
function attachPairing(root, state, render, save, signal) {
  const panel = root.querySelector(".pl-pairing");
  const find = (sel) => panel.querySelector(sel);
  function refresh() {
    const s = Math.round(state.value * 100),
      sum = 60 + s;
    const prediction = (2 * 60 + 8 * s) / sum,
      shuffled = (8 * 60 + 2 * s) / sum;
    const a = 60 / sum,
      b = s / sum;
    panel.open = state.pairing;
    if (state.pairTrial?.score !== s) state.pairTrial = null;
    const answer = state.pairTrial?.answer;
    for (const button of panel.querySelectorAll("[data-pair-sim]"))
      button.setAttribute(
        "aria-pressed",
        String(+button.dataset.pairSim === s),
      );
    for (const button of panel.querySelectorAll("[data-predict]"))
      button.setAttribute(
        "aria-pressed",
        String(button.dataset.predict === answer),
      );
    find("[data-sim-b]").textContent = (s / 100).toFixed(2);
    find("[data-weight-a]").textContent = (a * 100).toFixed(1) + "%";
    find("[data-weight-b]").textContent = (b * 100).toFixed(1) + "%";
    find(".pl-mass i").style.width = a * 100 + "%";
    find(".pl-pair-output").hidden = !answer;
    find("[data-aligned]").textContent = prediction.toFixed(2);
    find("[data-shuffled]").textContent = shuffled.toFixed(2);
    const outcome = s === 60 ? "same" : s > 60 ? "down" : "up";
    const verdict = find(".pl-pair-verdict");
    verdict.textContent = answer
      ? (outcome === answer ? "判断正确。" : "再看权重。") +
        (s === 60
          ? "两边各占一半。交换后平均数仍是 5，单看预测发现不了错配。"
          : s > 60
            ? "B 权重更大，却从 8 换成了 2。预测降低。"
            : "A 权重更大，从 2 换成了 8。预测升高。")
      : "";
    find(".pl-pair-error").textContent =
      "留出值为 6，绝对误差从 " +
      Math.abs(6 - prediction).toFixed(2) +
      " 变为 " +
      Math.abs(6 - shuffled).toFixed(2) +
      "。" +
      (s < 60
        ? "这次错配反而更接近实测值。单个误差更小，不能证明配对正确。"
        : "核对时要查 spot ID 和顺序，不能只看误差。");
  }
  panel.addEventListener(
    "toggle",
    () => {
      if (state.pairing !== panel.open) {
        state.pairing = panel.open;
        save();
      }
    },
    { signal },
  );
  panel.addEventListener(
    "click",
    (event) => {
      const button = event.target.closest("button");
      if (!button) return;
      event.stopPropagation();
      state.pairing = true;
      const { pairSim, predict, again } = button.dataset;
      const y = button.getBoundingClientRect().top;
      if (pairSim) state.value = Number(pairSim) / 100;
      else
        state.pairTrial = predict
          ? { score: Math.round(state.value * 100), answer: predict }
          : null;
      if (pairSim) render();
      else refresh();
      if (again !== undefined) {
        const target = find("[data-predict]");
        target.focus({ preventScroll: true });
        target.scrollIntoView({ block: "center", behavior: "instant" });
      } else {
        const dy = button.getBoundingClientRect().top - y;
        if (Math.abs(dy) > 1) window.scrollBy({ top: dy, behavior: "instant" });
      }
      save();
    },
    { signal },
  );
  return refresh;
}
const pairingPanel = `
<details class="pl-bridge pl-pairing">
 <summary>RNA 接错行，误差一定变大吗？</summary>
 <div class="pl-bridge-grid">
  <div>
    <p>用 H&amp;E 检索后，先固定权重。假设按行号读取 RNA，忽略了 spot ID，结果 A、B 的表达值接反了。</p>
    <div class="pl-buttons" role="group" aria-label="设置与 B 的相似度">
      <button type="button" data-pair-sim="30">B 低 · 0.30</button>
      <button type="button" data-pair-sim="60">并列 · 0.60</button>
      <button type="button" data-pair-sim="90">B 高 · 0.90</button>
    </div>
    <div class="pl-pair-weights"><span>A · 0.60</span><span>B · <span data-sim-b></span></span></div>
    <div class="pl-mass" aria-hidden="true"><i></i></div>
    <div class="pl-pair-weights"><span>权重 A <b data-weight-a></b></span><span>权重 B <b data-weight-b></b></span></div>
    <table class="pl-swap-table">
     <caption>同一个基因，交换两行的表达值</caption>
     <thead><tr><th scope="col">参考</th><th scope="col">按 ID 取值</th><th scope="col">接反后</th></tr></thead>
     <tbody><tr><th scope="row">A</th><td>2</td><td>8</td></tr><tr><th scope="row">B</th><td>8</td><td>2</td></tr></tbody>
    </table>
  </div>
  <div>
    <h2>接反后，加权预测怎样变？</h2>
    <p>哪边权重更大？它拿到多少？</p>
    <div class="pl-buttons" role="group" aria-label="预测接反后的变化">
      <button type="button" data-predict="up">升高</button>
      <button type="button" data-predict="same">不变</button>
      <button type="button" data-predict="down">降低</button>
    </div>
    <p role="status" class="pl-pair-verdict"></p>
    <div class="pl-pair-output" hidden>
      <div class="pl-pair-calc"><span>正确 · 2 × wA + 8 × wB</span><b data-aligned></b></div>
      <div class="pl-pair-calc"><span>接反 · 8 × wA + 2 × wB</span><b data-shuffled></b></div>
      <p class="pl-pair-error"></p>
      <button type="button" data-again>隐藏答案，重新预测</button>
    </div>
    <p class="pl-caveat">这是合成示例。权重 wA、wB 各等于自身相似度除以两者之和，计算用未舍入值。实测 RNA 只在最后评分。若编码前就错配，连权重也可能改变。</p>
  </div>
 </div>
</details>`;

export { attachPairing, pairingPanel };
