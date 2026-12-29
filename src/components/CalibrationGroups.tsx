import { useState } from "react";

const key = "atlas.calibration-groups.v1";
const groups = [
  { name: "白天", total: 90, correct: 84 },
  { name: "夜间", total: 10, correct: 6 },
];
const views = ["全部订单", ...groups.map((g) => g.name)];
function restoreGroup() {
  try {
    const index = Number(sessionStorage.getItem(key));
    if (Number.isInteger(index) && views[index]) return index;
  } catch {
    /* The tabs also work without storage. */
  }
  return 0;
}
const rounded = (n: number) => Number(n.toFixed(1));

export default function CalibrationGroups() {
  const [selected, setSelected] = useState(restoreGroup);
  const active = groups.filter((_, i) => !selected || i + 1 === selected);
  const total = active.reduce((n, g) => n + g.total, 0);
  const correct = active.reduce((n, g) => n + g.correct, 0);
  const observed = (100 * correct) / total,
    gap = rounded(90 - observed);
  return (
    <div className="order-feedback calibration-groups">
      <div role="group" aria-label="按时段查看预测结果">
        {views.map((name, i) => (
          <button
            type="button"
            key={name}
            aria-pressed={selected === i}
            onClick={() => {
              setSelected(i);
              try {
                sessionStorage.setItem(key, String(i));
              } catch {
                /* Keep the in-memory choice. */
              }
            }}
          >
            {name}
          </button>
        ))}
      </div>
      <div className="calibration-sample">
        <div>
          <div
            className="calibration-dots"
            role="img"
            aria-label="每行十单。上面九行是白天，最后一行是夜间。白天猜对 84 单，夜间猜对 6 单。未选时段变淡。"
          >
            {groups.map((g, i) =>
              Array.from({ length: g.total }, (_, j) => (
                <i
                  key={g.name + j}
                  data-correct={j < g.correct}
                  data-muted={!!selected && selected !== i + 1}
                />
              )),
            )}
          </div>
          <small>● 猜对　× 猜错　每行 10 单</small>
        </div>
        <div role="status" aria-atomic="true">
          <strong>
            {views[selected]} · 猜对 {correct} / {total} 单
          </strong>
          <div className="calibration-bars">
            <span>模型信心</span>
            <i>
              <b style={{ width: "90%" }} />
            </i>
            <b>90%</b>
            <span>实际正确</span>
            <i>
              <b style={{ width: observed + "%" }} />
            </i>
            <b>{rounded(observed)}%</b>
          </div>
          <p>
            {gap === 0
              ? "白天猜对 84 单，夜间猜对 6 单。总共猜对 90 单，恰好对上 90%。切到夜间，再看一次。"
              : `这一组的信心比实际正确率${gap > 0 ? "高" : "低"} ${Math.abs(gap)} 个百分点。${selected === 2 ? "10 单里只猜对 6 单。再多猜对一单，正确率就会提高 10 个百分点。" : "白天的订单占九成，所以对总体正确率影响更大。"}`}
          </p>
        </div>
      </div>
    </div>
  );
}
