import type { LabChart, LabMetric } from "../data/completeLabs/types";
import { displayNumber as fmt } from "./CompleteLabChart";

const pct = (v: number) => 100 * v + "%";
function Pair({ a, b }: { a: number | undefined; b: number | undefined }) {
  return (
    <span className="compact-pair">
      <span>{a === undefined ? "—" : fmt(a)}</span>
      <span>{b === undefined ? "—" : fmt(b)}</span>
    </span>
  );
}

export function LabOutcome({
  current,
  reference,
}: {
  current: LabMetric[];
  reference: LabMetric[];
}) {
  return (
    <div className="lab-outcome" aria-label="完整推演结果">
      <div className="outcome-row">
        <b>四步结果</b>
        <span>当前</span>
        <span>对照</span>
        <span>差值 Δ</span>
      </div>
      {current.map(({ label, value, unit }) => {
        const base = reference.find(
          (m) => m.label === label && m.unit === unit,
        );
        const delta = base ? value - base.value : undefined;
        return (
          <div key={label} className="outcome-row">
            <span>
              {label}
              {unit ? " · " + unit : ""}
            </span>
            <span>{fmt(value)}</span>
            <span>{base ? fmt(base.value) : "—"}</span>
            <span>
              {delta === undefined ? "—" : (delta > 0 ? "+" : "") + fmt(delta)}
            </span>
          </div>
        );
      })}
    </div>
  );
}

export default function CompactLabPlot({
  current,
  reference,
  tokenMatrix = false,
  decisionMatrix = false,
}: {
  tokenMatrix?: boolean;
  decisionMatrix?: boolean;
  current: LabChart;
  reference: LabChart;
}) {
  if (current.kind === "bars" && reference.kind === "bars") {
    const labels = [...new Set([...current.labels, ...reference.labels])];
    const all = [...current.values, ...reference.values];
    const min = Math.min(...all, 0),
      max = Math.max(...all, 0);
    const pos = (v: number) => (v - min) / (max - min || 1);
    const get = (chart: typeof current, label: string) =>
      chart.values[chart.labels.indexOf(label)];
    return (
      <div className="compact-chart">
        <div className="compact-caption">
          {current.unit} · 共用刻度 {fmt(min)} 至 {fmt(max)}
          <span>上方为当前，下方为对照</span>
        </div>
        {labels.map((label) => {
          const a = get(current, label),
            b = get(reference, label);
          return (
            <div key={label} className="compact-bar">
              <b>{label}</b>
              <div aria-hidden="true">
                <i style={{ left: pct(pos(0)) }} />
                {[a, b].map(
                  (v, i) =>
                    v !== undefined && (
                      <span
                        key={i}
                        className={i === 1 ? "reference-bar" : undefined}
                        style={{
                          left: pct(Math.min(pos(0), pos(v))),
                          width: pct(Math.abs(pos(v) - pos(0))),
                        }}
                      />
                    ),
                )}
              </div>
              <Pair a={a} b={b} />
            </div>
          );
        })}
      </div>
    );
  }
  if (current.kind === "line" && reference.kind === "line") {
    const x = [...current.x, ...reference.x],
      y = [...current.y, ...reference.y];
    const left = Math.min(...x),
      right = Math.max(...x),
      lo = Math.min(...y, 0),
      hi = Math.max(...y, 0);
    const points = (line: typeof current) =>
      line.x
        .map((v, i) =>
          [
            4 + (292 * (v - left)) / (right - left || 1),
            120 - (114 * (line.y[i] - lo)) / (hi - lo || 1),
          ].join(","),
        )
        .join(" ");
    const same = points(current) === points(reference);
    const marked =
      current.selectedIndex !== undefined &&
      reference.selectedIndex !== undefined;
    const focus = (line: typeof current, isRef: boolean) => {
      const index = line.selectedIndex;
      if (index === undefined) return null;
      return (
        <circle
          data-mark={isRef ? "reference" : "current"}
          cx={4 + (292 * (line.x[index] - left)) / (right - left || 1)}
          cy={120 - (114 * (line.y[index] - lo)) / (hi - lo || 1)}
          r={isRef ? 9 : 5.5}
          stroke={isRef ? "#ab531b" : "white"}
          strokeWidth={2}
          fill={isRef ? "none" : "#245fbd"}
        />
      );
    };
    return (
      <div className="compact-chart">
        <div className="compact-caption">
          {current.yLabel} · {fmt(lo)} 至 {fmt(hi)}
          <span>
            {marked
              ? "蓝点 t = " +
                current.selectedIndex +
                " / 橙圈 t = " +
                reference.selectedIndex
              : same
                ? "两线重合"
                : "实线当前 / 虚线对照"}
          </span>
        </div>
        <svg
          viewBox={marked ? "-8 -7 316 140" : "0 0 300 124"}
          role="img"
          aria-label={
            current.yLabel +
            " 随 " +
            current.xLabel +
            " 的变化。精确数值见下表。"
          }
        >
          {[6, 63, 120].map((y) => (
            <path d={"M4 " + y + "H296"} stroke="#cbd7e5" key={y} />
          ))}
          <polyline
            points={points(reference)}
            fill="none"
            stroke="#ab531b"
            strokeWidth={3}
            strokeDasharray="5 4"
          />
          <polyline
            points={points(current)}
            fill="none"
            stroke="#245fbd"
            strokeWidth={2.5}
          />
          {focus(reference, true)}
          {focus(current, false)}
        </svg>
        <div className="compact-caption">
          {fmt(left)}
          <b>{current.xLabel}</b>
          {fmt(right)}
        </div>
      </div>
    );
  }
  if (current.kind === "matrix" && reference.kind === "matrix") {
    const max = Math.max(
      1e-12,
      ...current.values.flat().map(Math.abs),
      ...reference.values.flat().map(Math.abs),
    );
    if (tokenMatrix) {
      return (
        <div className="compact-chart" data-token-matrix="true">
          <div className="compact-caption">
            {current.unit} · 蓝正，橙负，白色为 0。两表共用色阶。
          </div>
          {[current, reference].map((m, k) => (
            <table key={k}>
              <thead>
                <tr>
                  <th scope="col">{k ? "对照" : "当前"}</th>
                  {m.columns.map((label) => (
                    <th scope="col" key={label}>
                      {label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {m.values.map((row, i) => (
                  <tr key={i}>
                    <th scope="row">{m.rows[i]}</th>
                    {row.map((v, j) => (
                      <td
                        key={j}
                        style={{
                          backgroundColor:
                            v < 0
                              ? "rgba(169,79,30," + (-v / max) * 0.45 + ")"
                              : "rgba(36,95,189," + (v / max) * 0.45 + ")",
                        }}
                      >
                        {fmt(v)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          ))}
        </div>
      );
    }
    return (
      <div className="compact-chart">
        <div className="compact-caption">
          {decisionMatrix ? (
            "按订单计数 · 上排准时，下排迟到。左列不提醒，右列提醒。"
          ) : (
            <>{current.unit} · 蓝正，橙负，白色为 0</>
          )}
        </div>
        <div className="compact-matrices">
          {[current, reference].map((m, k) => (
            <div key={k}>
              <b>
                {k ? "对照" : "当前"} · {m.rows.length} × {m.columns.length}
              </b>
              <div
                className="compact-grid"
                style={{
                  gridTemplateColumns:
                    "repeat(" + m.columns.length + ", minmax(0,1fr))",
                }}
              >
                {m.values.flatMap((row, i) =>
                  row.map((v, j) => {
                    const label =
                      m.rows[i] + " × " + m.columns[j] + " = " + fmt(v);
                    return (
                      <span
                        role="img"
                        key={i + "-" + j}
                        title={label}
                        aria-label={label}
                        style={{
                          color: Math.abs(v) / max > 0.73 ? "white" : "#071d36",
                          background:
                            v < 0
                              ? "rgba(169,79,30," + Math.abs(v) / max + ")"
                              : "rgba(36,95,189," + v / max + ")",
                        }}
                      >
                        {decisionMatrix &&
                          [
                            ["TN", "FP"],
                            ["FN", "TP"],
                          ][i][j] + " "}
                        {m.columns.length <= 3 && fmt(v).length <= 4
                          ? fmt(v)
                          : null}
                      </span>
                    );
                  }),
                )}
              </div>
            </div>
          ))}
        </div>
        <div className="compact-caption">
          {decisionMatrix ? (
            "蓝色越深，订单越多。右上 FP 是误报，左下 FN 是漏报。"
          ) : (
            <>
              两图共用色阶，最大绝对值 {fmt(max)}
              。行列标签与数值见完整图和下表。
            </>
          )}
        </div>
      </div>
    );
  }
  return null;
}
