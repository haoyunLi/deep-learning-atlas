// The clipping lesson uses two positive partial derivatives and plain SGD.
export function compareGradients(limit: number, displacement: boolean) {
  const scalar = displacement ? -0.1 : 1;
  const factor = Math.min(1, limit / 5);
  const vectors = [
    [3, 4],
    [3 * factor, 4 * factor],
    [Math.min(limit, 3), Math.min(limit, 4)],
  ].map(([x, y]) => [
    x * scalar,
    y * scalar,
    Math.hypot(x * scalar, y * scalar),
  ]);
  return { limit, displacement, learningRate: 0.1, vectors };
}

const show = (v: number) => Number(v.toFixed(4));
const labels = ["不裁剪", "全局裁剪", "逐个截断"];
export default function GradientVectors({
  reading,
  onChange,
}: {
  reading: ReturnType<typeof compareGradients>;
  onChange: (displacement: boolean) => void;
}) {
  const { limit, displacement, vectors } = reading;
  const originX = displacement ? 182 : 46;
  const originY = displacement ? 23 : 159;
  const scale = displacement ? 340 : 34;
  const points = vectors.map(([x, y]) => [
    originX + x * scale,
    originY - y * scale,
  ]);
  const metric = displacement ? "SGD 改变量" : "梯度";
  return (
    <div className="gradient-vectors">
      <div role="group" aria-label="切换图和表的量">
        <button
          type="button"
          aria-pressed={!displacement}
          onClick={() => onChange(false)}
        >
          梯度 g
        </button>
        <button
          type="button"
          aria-pressed={displacement}
          onClick={() => onChange(true)}
        >
          SGD 改变量 Δθ
        </button>
      </div>
      <div className="gradient-readings">
        <svg
          key={metric}
          viewBox="0 0 212 192"
          role="img"
          aria-label={
            metric +
            "从零出发。" +
            (displacement ? "向左下方移动。" : "指向右上方。") +
            "横纵坐标和长度见表。"
          }
        >
          {[0, 1, 2, 3, 4].map((i) => {
            const t = displacement ? -i / 10 : i;
            const x = originX + t * scale,
              y = originY - t * scale;
            return (
              <g key={i} fill="#455b78" fontSize="13">
                <path
                  d={`M${x} 23V159 M46 ${y}H182`}
                  stroke={i ? "#dbe3eb" : "#536a85"}
                />
                <text x={x} y={displacement ? 15 : 178} textAnchor="middle">
                  {t}
                </text>
                {i > 0 && (
                  <text
                    x={displacement ? 187 : 38}
                    y={y + 4}
                    textAnchor={displacement ? "start" : "end"}
                  >
                    {t}
                  </text>
                )}
              </g>
            );
          })}
          {points.map(([x, y], i) => (
            <g
              key={i}
              stroke={["#5b6a7e", "#1253a6", "#ad430c"][i]}
              fill="none"
            >
              <line
                x1={0}
                y1={0}
                x2={1}
                y2={1}
                vectorEffect="non-scaling-stroke"
                style={{
                  transform: `translate(${originX}px, ${originY}px) scale(${x - originX}, ${y - originY})`,
                }}
                strokeWidth={i === 1 ? 3 : 2}
                strokeDasharray={["2 4", "none", "6 4"][i]}
              />
              {i === 2 ? (
                <rect
                  x={x - 6}
                  y={y - 6}
                  width="12"
                  height="12"
                  strokeWidth={2}
                />
              ) : (
                <circle
                  cx={x}
                  cy={y}
                  r={i === 0 ? 10 : 4}
                  fill={i === 0 ? "none" : "#1253a6"}
                  strokeWidth={1.5}
                />
              )}
            </g>
          ))}
        </svg>
        <table aria-label={metric + "的两个坐标与长度"}>
          <thead>
            <tr>
              <th scope="col">方法</th>
              <th scope="col">横向</th>
              <th scope="col">纵向</th>
              <th scope="col">长度</th>
            </tr>
          </thead>
          <tbody>
            {vectors.map((v, i) => (
              <tr key={i}>
                <th scope="row">
                  <span aria-hidden="true">{["○", "●", "□"][i]}</span>
                  {labels[i]}
                </th>
                {v.map((x, j) => (
                  <td key={j}>{show(x)}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p role="status">
        {displacement
          ? "每个坐标乘 −0.1，方向反过来。每格也从 1 换成 0.1，所以图上格数相同，实际长度只有十分之一。"
          : "从 0 看向标记，每格为 1。蓝点始终在原来的方向上。"}
        {limit >= 5
          ? "两种方法都没触发，三处标记重合。"
          : limit >= 4
            ? "两个坐标都没越界，橙框停在原处。整根向量仍需缩短。"
            : `逐个截断后两个坐标的比例变了，${metric}长度为 ${show(vectors[2][2])}，超过全局裁剪的 ${show(vectors[1][2])}。`}
      </p>
    </div>
  );
}
