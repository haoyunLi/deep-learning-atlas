// Hold the within-donor means fixed while varying the sampling weights.
// The overlap toggle changes what can be inferred, not the observed errors.
function attachDonor(root, state, save, signal) {
  const lab = root.querySelector(".pl-donor");
  const one = (selector) => lab.querySelector(selector);
  function refresh() {
    const { count, seen, choice } = state.donor;
    const other = 10 - count;
    const pooled = (count + other * 4) / 10;
    lab.open = state.donorOpen;
    for (const button of lab.querySelectorAll("button")) {
      const key = Object.keys(button.dataset)[0];
      button.setAttribute(
        "aria-pressed",
        String(state.donor[key]) === button.dataset[key],
      );
    }
    one("[data-donor-a]").textContent = count;
    one("[data-donor-b]").textContent = other;
    one(".pl-mass i").style.width = count * 10 + "%";
    one("[data-pooled]").textContent = pooled.toFixed(2);
    one("[data-macro]").textContent = ((1 + 4) / 2).toFixed(2);
    one("[data-spot-calc]").textContent =
      "(" + count + " × 1 + " + other + " × 4) ÷ 10";
    one("[data-donor-read]").textContent =
      count === 5
        ? "每人各有 5 个 spot，两种平均都给甲 50% 的权重。"
        : "按 spot 算，甲占 " + count * 10 + "%。按 donor 算，甲始终占 50%。";
    one("[data-donor-valid]").textContent = seen
      ? "训练集含甲的其他切片。表中误差不变，验证集里只有乙是新 donor。"
      : "甲、乙的全部切片都在验证集。训练时两个模型都没见过这两人。";
    const correct = choice === (seen ? "unsure" : "N");
    one("[data-donor-feedback]").textContent = choice
      ? (correct
          ? "判断正确。"
          : "再看" + (seen ? "训练名单。" : "每个人的权重。")) +
        (seen
          ? "只有乙符合条件。等权也无法消除数据泄漏。先按 donor 分组，重新训练后再验证。"
          : "两人等权时，N 的 2.00 低于 M 的 2.50。" +
            (pooled < 2
              ? "只看 spot 会反选 M，因为甲贡献了 8 个 spot，M 在甲身上的误差更小。"
              : "试试给甲分 8 个 spot，看看哪种平均会让模型排名反转。"))
      : "";
  }
  lab.addEventListener(
    "toggle",
    () => {
      if (state.donorOpen === lab.open) return;
      state.donorOpen = lab.open;
      save();
    },
    { signal },
  );
  lab.addEventListener(
    "click",
    (event) => {
      const button = event.target.closest("button");
      if (!button) return;
      event.stopPropagation();
      const { count, seen, choice } = button.dataset;
      const sample = state.donor;
      if (choice) sample.choice = choice;
      else if (count && sample.count !== +count) {
        sample.count = +count;
        sample.choice = "";
      } else if (seen && sample.seen !== +seen) {
        sample.seen = +seen;
        sample.choice = "";
      }
      state.donorOpen = true;
      refresh();
      save();
    },
    { signal },
  );
  return refresh;
}

const donorPanel = `
<details class="pl-bridge pl-donor">
 <summary>换个 donor，还选同一个模型吗？</summary>
 <div class="pl-bridge-grid">
  <div>
   <p>用 H&amp;E 预测同一基因的表达。10 个合成 spot 来自两位 donor。MAE 是绝对误差的平均值，越小越好。</p>
   <table class="pl-swap-table">
    <caption>只改变采样比例，固定每人的 MAE</caption>
    <thead><tr><th scope="col">donor</th><th scope="col">spot 数</th><th scope="col">模型 M</th><th scope="col">模型 N</th></tr></thead>
    <tbody><tr><th scope="row">甲</th><td data-donor-a></td><td>1</td><td>2</td></tr>
    <tr><th scope="row">乙</th><td data-donor-b></td><td>4</td><td>2</td></tr></tbody>
   </table>
   <div class="pl-buttons" role="group" aria-label="分配十个 spot">
     <button type="button" data-count="8">甲 8 乙 2</button>
     <button type="button" data-count="5">各 5 个</button>
     <button type="button" data-count="2">甲 2 乙 8</button>
   </div>
   <p class="pl-donor-label">计算 M 的 MAE，和 N 的 2.00 比</p>
   <div class="pl-donor-row"><span>spot 等权</span><span data-spot-calc></span><b data-pooled></b></div>
   <div class="pl-mass" aria-hidden="true"><i></i></div>
   <div class="pl-donor-row"><span>donor 等权</span><span>(1 + 4) ÷ 2</span><b data-macro></b></div>
   <div class="pl-mass" aria-hidden="true"><i style="width:50%"></i></div>
   <p class="pl-pair-weights"><span>甲的权重</span><span>乙的权重</span></p>
   <p data-donor-read role="status"></p>
  </div>
  <div>
   <h2>目标是两位新 donor，每人等权</h2>
   <div class="pl-buttons" role="group" aria-label="训练时是否见过验证集的 donor">
    <button type="button" data-seen="0">两人都留出</button>
    <button type="button" data-seen="1">训练见过甲</button>
   </div>
   <p data-donor-valid role="status"></p>
   <p class="pl-donor-question">按这个目标，本轮验证支持选谁？</p>
   <div class="pl-buttons" role="group" aria-label="根据验证结果选模型">
    <button type="button" data-choice="M">模型 M</button>
    <button type="button" data-choice="N">模型 N</button>
    <button type="button" data-choice="unsure">证据不足</button>
   </div>
   <p class="pl-pair-verdict" data-donor-feedback role="status"></p>
   <p class="pl-donor-note">两位 donor 只能演示选型。要判断推广是否稳定，还要看更多独立 donor 的逐人误差，最终用未参与选型的测试集评分。</p>
   <p class="pl-caveat"><a href="https://proceedings.neurips.cc/paper_files/paper/2024/file/60a899cc31f763be0bde781a75e04458-Paper-Datasets_and_Benchmarks_Track.pdf#page=6" target="_blank" rel="noopener noreferrer">HEST-1k · 第 6 页 ↗</a> 按患者划分数据，用 Pearson correlation 评测。这里另用 MAE 做手算，数字与上方单个 spot 的练习相互独立。</p>
  </div>
 </div>
</details>`;

export { attachDonor, donorPanel };
