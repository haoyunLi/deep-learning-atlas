// A sensitivity exercise on the same two matched cells as the main diagram.
// The threshold is synthetic. It is never used to estimate the boundary.
export function attachBoundary(root, columns, state, save, render, signal) {
  const panel = root.querySelector(".pl-bridge");
  const find = (sel) => panel.querySelector(sel);
  const range = find("input");
  const exampleCut = () =>
    state.reference ?? (state.value === 6 ? 5 : 12 - state.value);
  function read(cut) {
    const overlap = (n) => Math.min(n, 6) / Math.max(n, 6);
    return {
      cut,
      count: columns.slice(0, cut).reduce((n, x) => n + x, 0),
      mean: ((overlap(cut) + overlap(12 - cut)) * 50).toFixed(2),
    };
  }
  function row(name, example) {
    const { cut, count, mean } = example;
    const hit = count >= state.threshold;
    return `<div class="pl-trial-row">
      <span>${name} · ${cut} 列</span><span>平均 IoU ${mean}%</span>
      <span class="pl-units" aria-hidden="true">${Array.from(
        { length: 12 },
        (_, i) =>
          '<i class="' +
          (i < count ? "is-counted " : "") +
          (i + 1 === state.threshold ? "is-rule" : "") +
          '"></i>',
      ).join("")}</span>
      <strong>${count} G · ${hit ? "达到" : "未达"}</strong>
    </div>`;
  }
  function refresh() {
    panel.open = state.bridge === true;
    range.value = String(state.threshold);
    const t = state.threshold;
    const a = read(exampleCut());
    const b = read(state.value);
    const lo = Math.min(a.count, b.count),
      hi = Math.max(a.count, b.count);
    find("output").textContent = "G ≥ " + t;
    range.setAttribute("aria-valuetext", "G 大于或等于 " + t);
    find(".pl-trials").innerHTML =
      row(state.reference === null ? "示例" : "对照", a) + row("当前", b);
    const same = a.count === b.count;
    const changed = lo < t && t <= hi;
    const description =
      a.cut === b.cut
        ? "两次边界重合。换一组边界再试。"
        : a.mean === b.mean
          ? "平均 IoU 相同，A 的计数相差 " + (hi - lo) + "。"
          : same
            ? "扫过的列没有 G，IoU 变了，A 的计数没变。"
            : "边界扫过 " + (hi - lo) + " 个 G。";
    find(".pl-consequence").textContent =
      description +
      (changed
        ? "只有计数较高的一次达到阈值。"
        : t <= lo
          ? "两次都达到阈值。"
          : "两次都未达到阈值。");
    const response = find(".pl-verdict");
    const stamp = [a.cut, b.cut, t].join("/");
    if (state.thresholdAnswer?.stamp !== stamp) state.thresholdAnswer = null;
    const choice = state.thresholdAnswer;
    response.hidden = choice?.stamp !== stamp;
    if (response.hidden) {
      response.textContent = "";
      return;
    }
    const correct = choice.none ? same : !same && t === lo + 1;
    const reason = same
      ? "两次都是 " + lo + " 个 G。任何同一阈值都会给出相同结果。"
      : choice.none
        ? "两次计数不同。把阈值放在较小值的下一格，看看只有哪一行能达到。"
        : !changed
          ? t <= lo
            ? "较小的计数也达到了阈值。再调高一点。"
            : "较大的计数也达不到。把阈值降到两数之间，试试等号。"
          : !correct
            ? "已经分开了。再往下调，找到刚好排除 " + lo + " 的第一格。"
            : "要让一行未达、一行达到，需要 " +
              lo +
              " < T ≤ " +
              hi +
              "。最小整数 T = " +
              (lo + 1) +
              "。";
    response.textContent = (correct ? "判断正确。" : "再试一次。") + reason;
  }
  panel.addEventListener(
    "toggle",
    () => {
      if (panel.open !== state.bridge) {
        state.bridge = panel.open;
        save();
      }
    },
    { signal },
  );
  range.addEventListener(
    "input",
    () => {
      state.bridge = panel.open;
      state.threshold = range.valueAsNumber;
      state.thresholdAnswer = null;
      refresh();
      save();
    },
    { signal },
  );
  panel.addEventListener(
    "click",
    (e) => {
      const button = e.target.closest("button");
      if (!button) return;
      e.stopPropagation();
      const { trial, thresholdTest } = button.dataset;
      state.bridge = panel.open;
      if (trial) {
        const y = button.getBoundingClientRect().top;
        [state.reference, state.value] = trial === "score" ? [5, 7] : [7, 8];
        state.thresholdAnswer = null;
        render();
        const delta = button.getBoundingClientRect().top - y;
        if (Math.abs(delta) > 0.5)
          window.scrollBy({ top: delta, behavior: "instant" });
      } else {
        const cut = exampleCut();
        state.thresholdAnswer = {
          stamp: [cut, state.value, state.threshold].join("/"),
          none: thresholdTest === "none",
        };
        refresh();
      }
      save();
    },
    { signal },
  );
  return refresh;
}

export const boundaryPanel = `
  <details class="pl-bridge">
    <summary>同分的两条边界，结论相同吗？</summary>
    <div class="pl-bridge-grid">
      <div>
        <p>每格代表一个 G transcript。Cell A 的计数达到竖线标出的 T 就过线。选择一组边界会同步更新上方对照。</p>
        <div class="pl-buttons">
          <button type="button" data-trial="score">5 → 7 列 · 同均分</button>
          <button type="button" data-trial="count">7 → 8 列 · 同计数</button>
        </div>
        <div class="pl-trials"></div>
        <label for="pl-threshold">判定阈值 T <output for="pl-threshold"></output></label>
        <div class="pl-range"><span>1</span><input id="pl-threshold" type="range" min="1" max="12" step="1" autocomplete="off" aria-describedby="pl-threshold-result"><span>12</span></div>
        <p id="pl-threshold-result" class="pl-consequence" role="status"></p>
      </div>
      <div>
        <h2>让两次判断不同，T 最小是多少？</h2>
        <p>拖动阈值，找出最小整数。如果怎么调都分不开，选「无解」。</p>
        <div class="pl-buttons">
          <button type="button" data-threshold-test="value">验证当前阈值</button>
          <button type="button" data-threshold-test="none">无解</button>
        </div>
        <p role="status" class="pl-verdict" hidden></p>
        <p class="pl-caveat"><b>这个判断能说明什么？</b>这里只检查边界误差会不会改变一个人为设定的计数判断。T 用于练习，不能凭单个 G 给细胞分型，也不能用达标与否来挑边界。</p>
      </div>
    </div>
  </details>`;
