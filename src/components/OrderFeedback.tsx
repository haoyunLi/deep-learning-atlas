import { useState } from "react";

const cases = [
  {
    task: "预测快递",
    name: "Supervised Learning",
    fields: ["2 kg", "12 km", "？"],
    goal: "顾客选了哪家？",
    signal:
      "查历史订单，实际选了 B。训练时拿这个标签核对预测，预测时不能偷看它。",
  },
  {
    task: "补全重量",
    name: "Self-Supervised Learning",
    fields: ["遮住", "12 km", "空白"],
    goal: "被遮住的重量是多少？",
    signal:
      "先把已知的 2 kg 藏起来，再用它检查模型。答案来自原表，省去了另找人标注的步骤。",
  },
  {
    task: "订单分组",
    name: "Unsupervised Learning",
    fields: ["2 kg", "12 km", "空白"],
    goal: "哪些订单的重量和距离相似？",
    signal:
      "拿很多订单一起聚类。按相似度分组，不需要正确组号。第 2 组也未必对应快递 B。",
  },
  {
    task: "少量标签",
    name: "Semi-Supervised Learning",
    fields: ["2 kg", "12 km", "空白"],
    goal: "100 单中只有 10 单记了公司，怎样用上其余 90 单？",
    signal:
      "用 10 单核对公司标签，再要求同一未标注订单的两种等价表示给出相近预测。若只用前 10 单训练，仍是普通有监督学习。",
  },
  {
    task: "派送决策",
    name: "Reinforcement Learning",
    fields: ["2 kg", "12 km", "B"],
    goal: "快递 B 已接单，下一站走哪条路线？",
    signal:
      "模型选择路线，之后才知道是否准时、花了多少成本。用这些奖惩改进选择，让长期回报提高。",
  },
];
const key = "atlas.order-feedback.v1";
function restore() {
  try {
    const index = Number(sessionStorage.getItem(key));
    if (Number.isInteger(index) && cases[index]) return index;
  } catch {
    /* Selection still works when storage is disabled. */
  }
  return 0;
}

export default function OrderFeedback() {
  const [index, setIndex] = useState(restore);
  const current = cases[index];
  return (
    <div className="order-feedback">
      <div role="group" aria-label="换个任务，看哪些信息能用">
        {cases.map(({ task }, i) => (
          <button
            key={task}
            type="button"
            aria-pressed={i === index}
            onClick={() => {
              setIndex(i);
              try {
                sessionStorage.setItem(key, String(i));
              } catch {
                /* tab only */
              }
            }}
          >
            {task}
          </button>
        ))}
      </div>
      <div aria-live="polite" aria-atomic="true">
        <dl>
          {["重量", "距离", "快递公司"].map((name, i) => (
            <div key={name}>
              <dt>{name}</dt>
              <dd>{current.fields[i]}</dd>
            </div>
          ))}
        </dl>
        <p>
          <strong>{current.goal}</strong>
        </p>
        <p>{current.signal}</p>
        <p lang="en">{current.name}</p>
      </div>
    </div>
  );
}
