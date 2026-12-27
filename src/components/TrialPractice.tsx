import { useEffect, useState } from "react";
import { rememberReading } from "../lib/readingPosition";
import { trialCountForQuery } from "../lib/search";
import "./trial-practice.css";

const storageKey = "dla-trials-v1";
const ids = [1, 2, 3, 4, 5];
const initial = { passed: "123", k: 2, answer: "" };
const percent = (p: number) => Number((100 * p).toFixed(2)) + "%";

function restore(requested?: number) {
  try {
    const saved = JSON.parse(sessionStorage.getItem(storageKey) || "null");
    if (
      typeof saved?.passed === "string" &&
      /^1?2?3?4?5?$/.test(saved.passed) &&
      ids.includes(saved.k) &&
      ["", "any", "all"].includes(saved.answer)
    ) {
      return {
        passed: saved.passed,
        k: Number(saved.k),
        answer: String(saved.answer),
      };
    }
  } catch {
    /* Practice also works without tab storage. */
  }
  return { ...initial, k: requested ?? initial.k };
}

// Enumerate the 31 nonempty subsets once, in the order students list them by hand.
function subsets(start: number, size: number): number[][] {
  if (size === 0) return [[]];
  const groups: number[][] = [];
  for (let i = start; i <= ids.length - size; i++)
    for (const rest of subsets(i + 1, size - 1)) groups.push([ids[i], ...rest]);
  return groups;
}
const bySize = ids.map((k) => subsets(0, k));

export default function TrialPractice({
  reading,
  search,
}: {
  reading: string;
  search: string;
}) {
  const query =
    new URLSearchParams(new URLSearchParams(reading).get("atlas") || "").get(
      "q",
    ) || "";
  const requested = trialCountForQuery(query);
  const [state, setState] = useState<typeof initial>(() => restore(requested));
  const { k, passed, answer } = state;
  useEffect(() => {
    const onRestore = (event: PageTransitionEvent) => {
      if (event.persisted) setState(restore(requested));
    };
    window.addEventListener("pageshow", onRestore);
    return () => window.removeEventListener("pageshow", onRestore);
  }, [requested]);
  function change(patch: Partial<typeof initial>) {
    const next = { ...state, ...patch };
    setState(next);
    try {
      sessionStorage.setItem(storageKey, JSON.stringify(next));
    } catch {
      /* tab only */
    }
  }
  const success = (i: number) => passed.includes(String(i));
  const c = passed.length;
  const combinations = bySize[k - 1].map((group) => ({
    group,
    hits: group.filter(success).length,
  }));
  const total = combinations.length;
  const all = combinations.filter((g) => g.hits === k).length;
  const none = combinations.filter((g) => g.hits === 0).length;
  const any = total - none;
  const p = c / 5;
  return (
    <section
      className="trial-lab"
      id="trials"
      aria-labelledby="trials-title"
      tabIndex={-1}
      onFocus={() => rememberReading("agent-evaluation", reading, "trials")}
    >
      <h2 id="trials-title">至少一次，还是次次成功？</h2>
      <p>
        同一任务有 5 次模拟记录。点编号切换成败，每组取 k 条，不重复、不计顺序。
      </p>
      <div className="trial-board">
        <div>
          <div className="trial-head">
            <b>成功 {c}/5 次</b>
            {requested && (
              <button
                type="button"
                className="trial-requested"
                onClick={() => change({ k: requested })}
              >
                回到 k = {requested}
              </button>
            )}

            <button
              type="button"
              data-trials-reset
              onClick={() => change(initial)}
            >
              重置示例
            </button>
          </div>
          <div
            className="trial-controls"
            role="group"
            aria-label="切换每次运行的成败"
          >
            {ids.map((i) => (
              <button
                key={i}
                data-trial={i}
                type="button"
                aria-pressed={success(i)}
                aria-label={`第 ${i} 次成功`}
                onClick={() =>
                  change({
                    passed: ids
                      .filter((n) => (n === i ? !success(n) : success(n)))
                      .join(""),
                  })
                }
              >
                {i} <b>{success(i) ? "✓" : "×"}</b>
              </button>
            ))}
          </div>
          <div className="trial-range">
            <label htmlFor="trials-k">每组 k = {k}</label>
            <input
              id="trials-k"
              type="range"
              min={1}
              max={5}
              step={1}
              value={k}
              onChange={(e) => change({ k: e.target.valueAsNumber })}
            />
          </div>
          <dl className="trial-results" aria-live="polite" aria-atomic="true">
            <div>
              <dt>pass@{k} · 至少一次</dt>
              <dd data-count="any">
                {any}/{total} <b>{percent(any / total)}</b>
              </dd>
            </div>
            <div>
              <dt>pass^{k} · 全部成功</dt>
              <dd data-count="all">
                {all}/{total} <b>{percent(all / total)}</b>
              </dd>
            </div>
          </dl>
        </div>
        <div>
          <h3>
            逐组核对 · C(5, {k}) = {total} 组
          </h3>
          <ol className="trial-subsets" data-size={k}>
            {combinations.map(({ group, hits }) => (
              <li
                key={group.join("")}
                data-subset={group.join("")}
                data-hits={hits}
                data-outcome={hits === 0 ? "none" : hits === k ? "all" : "some"}
                aria-label={`第 ${group.join("、")} 次，成功 ${hits} 次`}
              >
                <span>{group.join("·")}</span>{" "}
                <b>{hits === 0 ? "×" : hits === k ? "✓" : "◐"}</b>
              </li>
            ))}
          </ol>
          <p className="trial-key">
            ✓ 全成 {all}　◐ 部分 {any - all}　× 全败 {none}
          </p>
          <p className="trial-rule">
            先排除全败的 {none} 组，至少成功一次的有 {total} − {none} = {any}{" "}
            组。若要求全部成功，只能从成功的 {c} 条中选 {k} 条，
            {c < k ? "凑不够一组" : `共有 ${all} 组`}。
          </p>
        </div>
      </div>
      <div className="trial-model">
        <h3>换个问题，未来再跑 {k} 次呢？</h3>
        <p>
          假设各次独立同分布（IID），成功概率固定为 p = {c}/5 = {p}
          。前一次成功不会改变下一次的概率。
        </p>
        <div className="trial-math">
          <span>
            至少一次　1 − (1 − {p})<sup>{k}</sup>
          </span>
          <b data-model="any">{percent(1 - (1 - p) ** k)}</b>
        </div>
        <div className="trial-math">
          <span>
            全部成功　{p}
            <sup>{k}</sup>
          </span>
          <b data-model="all">{percent(p ** k)}</b>
        </div>
        <p>
          {k === 1
            ? "只选一次时，两种成功标准相同。试试选两次。"
            : c === 0 || c === 5
              ? "五条记录结果相同，两种算法的读数恰好相等。样本很少，还不能断言未来每次都一样。"
              : `从记录中选，若第一条成功，第二条有 ${c - 1}/4 的机会成功。按独立模型算，第二次仍是 ${c}/5。把样本比例当作已知 p 代入，通常会得到不同的数。`}
        </p>
      </div>
      <div className="trial-question" id="trials-check" tabIndex={-1}>
        <h3>
          Agent
          每次都直接提交，不能事后挑选。要评估连续多次都成功的概率，用哪个指标？
        </h3>
        <div className="trial-answers">
          {(["any", "all"] as const).map((option) => (
            <button
              type="button"
              key={option}
              data-trials-answer={option}
              aria-pressed={answer === option}
              onClick={() => change({ answer: option })}
            >
              {option === "any" ? "pass@k" : "pass^k"}
            </button>
          ))}
        </div>
        <p role="status">
          {answer === "all"
            ? "判断正确。只要有一次失败，整组就不符合要求。还应检查每次的最终状态和操作过程。"
            : answer === "any"
              ? "再想一步。pass@k 允许同组内有失败。能用测试挑出可用候选时才适合看这个指标。"
              : ""}
        </p>
      </div>
      <button
        className="trial-up"
        type="button"
        onClick={() => {
          const lab = document.getElementById("trials");
          lab
            ?.querySelector<HTMLButtonElement>("[data-trial]")
            ?.focus({ preventScroll: true });
          lab?.scrollIntoView({ block: "start", behavior: "instant" });
        }}
      >
        ↑ 回到组合，改一次结果
      </button>
      <p className="trial-note">
        真实评估先逐个任务计算，再对任务取平均。组合估计假设各次运行独立同分布。若沿用上次的工具状态，要先检查这个假设。{" "}
        <a
          href="https://arxiv.org/abs/2107.03374"
          target="_blank"
          rel="noopener noreferrer"
        >
          HumanEval ↗
        </a>{" "}
        ·{" "}
        <a
          href="https://arxiv.org/abs/2406.12045"
          target="_blank"
          rel="noopener noreferrer"
        >
          τ-bench ↗
        </a>
        {search && (
          <>
            {" "}
            ·{" "}
            <a
              href={search}
              onClick={(event) => {
                if (
                  event.button !== 0 ||
                  event.metaKey ||
                  event.ctrlKey ||
                  event.shiftKey ||
                  event.altKey
                )
                  return;
                // Back should show the answer and its explanation, even if this
                // visit began at the top of the lesson rather than the practice.
                const params = new URLSearchParams(reading);
                params.set("section", "trials");
                try {
                  history.replaceState(
                    {
                      ...history.state,
                      fromTrialCheck: true,
                      resumeExperiment: false,
                    },
                    "",
                    "#/lesson/agent-evaluation?" + params,
                  );
                } catch {
                  /* The return link and tab bookmark still work. */
                }
              }}
            >
              继续找课 →
            </a>
          </>
        )}
      </p>
    </section>
  );
}
