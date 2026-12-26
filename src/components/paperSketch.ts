import { negativeWeights, projectReturn } from "../data/paperCases";

const ink = "#14284b";
const blue = "#2253a2";
const rust = "#aa4a1a";
const rule = "#b2c3dc";
const number = (value: number, digits = 2) => Number(value.toFixed(digits));
const percent = (value: number) => `${number(value * 100)}%`;

function text(
  x: number,
  y: number,
  value: string,
  color = ink,
  align = "middle",
) {
  return `<text x="${x}" y="${y}" fill="${color}" text-anchor="${align}" font-size="13" font-weight="550">${value}</text>`;
}

function svg(label: string, contents: string) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 120" role="img" aria-label="${label}" style="width:100%;display:block;background:white;font-family:system-ui,sans-serif;font-variant-numeric:tabular-nums">${contents}</svg>`;
}

function projection(reward: number, step: number) {
  const { atoms, targets, clipped, probabilities, contributions, projected } =
    projectReturn(reward);
  const x = (score: number) => 60 + 47 * score;
  const colors = targets.map((_, i) =>
    (step === 2 && i === 1) || (step === 1 && i === 2) || targets[i] > 4
      ? rust
      : blue,
  );
  const streams = contributions
    .map((row, j) =>
      row
        .map((weight, i) => {
          if (!weight) return "";
          const origin = x(targets[i]);
          const start = x(clipped[i]);
          const end = x(atoms[j]);
          return `<path d="M${origin} 42 L${start} 55 C${start} 65 ${end} 65 ${end} 82" fill="none" stroke="${colors[i]}" stroke-width="${1 + 15 * weight}" stroke-linecap="round" opacity="${colors[i] === rust ? 0.98 : 0.66}"/>`;
        })
        .join(""),
    )
    .join("");
  const input = targets
    .map(
      (t, i) =>
        text(x(t), 15, percent(probabilities[i]), colors[i]) +
        text(x(t), 33, String(t), colors[i]) +
        `<circle cx="${x(t)}" cy="42" r="4" fill="${colors[i]}"/>`,
    )
    .join("");
  const result = atoms
    .map(
      (z, i) =>
        `<circle cx="${x(z)}" cy="82" r="4.5" fill="${step === 3 ? rust : blue}"/>` +
        text(x(z), 99, String(z)) +
        text(x(z), 115, percent(projected[i]), step === 3 ? rust : blue),
    )
    .join("");
  const region =
    targets[2] > 4
      ? `<rect x="${x(4)}" y="1" width="72" height="48" fill="#fff3e8"/><path d="M${x(4)} 40V79" stroke="${rust}" stroke-dasharray="3 3"/>${text(288, 74, "越界", rust)}`
      : "";
  return svg(
    `目标回报 ${targets.join("、")}。按线宽分配概率后，刻度 0、2、4 依次得到 ${projected.map(percent).join("、")}。`,
    region +
      `<path d="M50 82 H262" stroke="${rule}" stroke-width="1.5"/>` +
      streams +
      input +
      result +
      text(3, 15, "概率", ink, "start") +
      text(3, 33, "目标", ink, "start") +
      text(3, 99, "刻度", ink, "start") +
      text(3, 115, "概率", ink, "start"),
  );
}

function temperature(tau: number, step: number) {
  const { shares, gradients } = negativeWeights(tau);
  const scales = [1, 3];
  const curves = scales
    .map((max, i) => {
      const x0 = 43 + i * 154;
      const width = 104;
      const x = (t: number) => x0 + (t - 0.05) * (width / 0.55);
      const y = (v: number) => 92 - (50 * v) / max;
      const color = i === 0 ? blue : rust;
      const active = i === (step === 3 ? 0 : 1);
      const points = Array.from({ length: 111 }, (_, k) => {
        const t = 0.05 + k * 0.005;
        const stats = negativeWeights(t);
        return `${number(x(t))},${number(y(i === 0 ? stats.shares[0] : stats.gradients[0]))}`;
      });
      const cx = number(x(tau));
      const cy = number(y(i === 0 ? shares[0] : gradients[0]));
      const value =
        i === 0 ? percent(shares[0]) : String(number(gradients[0], 4));
      return (
        text(
          x0 + width / 2,
          15,
          i === 0 ? "最难负例的份额" : "该项梯度大小",
          ink,
        ) +
        text(x0 + width / 2, 33, value, color) +
        text(x0 - 6, 46, i === 0 ? "100%" : "3", ink, "end") +
        text(x0 - 6, 96, "0", ink, "end") +
        `<path d="M${x0} 42 V92 H${x0 + width}" fill="none" stroke="${rule}"/>
          <polyline points="${points.join(" ")}" fill="none" stroke="${color}" stroke-width="${active ? 2.6 : 2}"/>
          <path d="M${cx} 40 V92" stroke="${color}" stroke-dasharray="2 3"/>
          <circle cx="${cx}" cy="${cy}" r="4.5" fill="${color}" stroke="white" stroke-width="1.3"/>` +
        text(x0, 111, "0.05") +
        text(x0 + width / 2, 111, "τ") +
        text(x0 + width, 111, "0.6")
      );
    })
    .join("");
  return svg(
    `τ = ${number(tau)}，最难负例的梯度份额是 ${percent(shares[0])}，梯度大小是 ${number(gradients[0], 4)}。从 0.1 降到 0.05 时份额仍增大，梯度大小却下降。`,
    curves,
  );
}

function pairs(value: number, step: number) {
  const wrong = Math.round(value / 5);
  const right = 20 - wrong;
  const channels = `[${number(right / 20)}, ${number(wrong / 20)}]`;
  const links = Array.from({ length: 20 }, (_, i) => {
    const good = i < right;
    const color = good ? blue : rust;
    const top = good
      ? `<circle cy="39" r="4.5" fill="${blue}"/>`
      : `<path d="M-4 35 L4 43 M-4 43 L4 35" stroke="${rust}" stroke-width="2.5"/>`;
    return `<g transform="translate(${56 + i * 13.25} 0)">${top}
     <path d="M0 47 V71" stroke="${color}" stroke-width="${step === 0 ? 2.5 : 1.7}" ${good ? "" : 'stroke-dasharray="4 3"'}/>
     <rect x="-4" y="74" width="8" height="8" rx="1" fill="${ink}"/>
    </g>`;
  }).join("");
  return svg(
    `20 对训练样本，${right} 对同场景，${wrong} 对错配。Student 学到的平均特征为 ${channels}。`,
    text(80, 17, `● 同场景 ${right} 对`, blue) +
      text(241, 17, `× 错配 ${wrong} 对`, rust) +
      text(4, 44, "RGB", ink, "start") +
      text(4, 83, "深度", ink, "start") +
      links +
      text(
        160,
        110,
        step === 3 ? "复核时只与 [1, 0] 比较" : `Student 平均特征  ${channels}`,
        step === 3 ? rust : blue,
      ),
  );
}

function loki(value: number, step: number) {
  const a = 0.6 / (0.6 + value),
    b = 1 - a;
  const show = step >= 2;
  const line = (y: number, n: number, c: string) =>
    `<path d="M 76 57 L 160 ${y}" stroke="${c}" stroke-width="${2 + n * 6}" fill="none" />`;
  return svg(
    "新图像与参考 A 相似度为 0.60，与 B 为 " +
      value +
      "。" +
      (show ? "线宽表示权重。" : "线宽表示相似度。"),
    `<rect x="3" y="35" width="73" height="44" rx="5" fill="#eef3f8"/>` +
      text(39, 54, "H&E", ink) +
      text(39, 70, "查询", ink) +
      line(24, show ? a : 0.6, blue) +
      line(90, show ? b : value, rust) +
      text(110, 23, show ? (a * 100).toFixed(1) + "%" : "0.60", blue) +
      text(
        110,
        103,
        show ? (b * 100).toFixed(1) + "%" : value.toFixed(2),
        rust,
      ) +
      [0, 1]
        .map((i) => {
          const y = i === 0 ? 24 : 90,
            v = i === 0 ? 2 : 8,
            c = i === 0 ? blue : rust;
          const label =
            step === 3 ? "贡献 " + (v * (i ? b : a)).toFixed(2) : "表达 " + v;
          return (
            `<rect x="161" y="${y - 15}" width="153" height="30" rx="4" stroke="${c}" fill="white" stroke-width="${step === 1 && (i === 0 ? value <= 0.6 : value >= 0.6) ? 3 : 1}"/>` +
            text(238, y + 5, (i === 0 ? "A" : "B") + "  ·  " + label, c)
          );
        })
        .join("") +
      text(238, 62, show ? "归一化权重" : "Cosine Similarity", ink),
  );
}

function cellBoundary(cut: number, step: number) {
  const offset = 16,
    w = 24,
    edge = offset + w * cut;
  const points = [0, 1, 0, 1, 1, 3, 2, 0, 1, 1, 1, 1];
  const label = (x: number, y: number, s: string, color = ink) =>
    `<text x="${x}" y="${y}" text-anchor="middle" fill="${color}" font-size="13" font-weight="600">${s}</text>`;
  const sketch = points
    .map((count, i) => {
      const x = offset + w * i;
      const changed = i < cut !== i < 6;
      return (
        `<rect x="${x}" y="23" width="${w}" height="58" fill="${i < cut ? "#d8efeb" : "#fbe6d6"}" stroke="white"/>` +
        (i === 1 || i === 10
          ? `<rect x="${x + 2}" y="29" width="20" height="46" rx="8" stroke="${ink}" stroke-width="${step === 0 ? 2.4 : 1.5}" fill="none"/>`
          : "") +
        Array.from(
          { length: count },
          (_, j) =>
            `<circle cx="${x + 12}" cy="${52 + (j - (count - 1) / 2) * 16}" r="4.1" fill="${i < cut ? "#006c65" : "#993805"}" stroke="white"/>`,
        ).join("") +
        (changed
          ? `<rect x="${x + 1}" y="24" width="${w - 2}" height="56" stroke="${ink}" stroke-width="${step === 1 ? 1.9 : 1.1}" stroke-dasharray="4 3" fill="none"/>`
          : "") +
        label(x + 12, 97, String(i + 1), changed ? ink : "#52677c")
      );
    })
    .join("");
  return svg(
    "参考分界在第 6 列后，预测在第 " +
      cut +
      " 列后。A 在左，B 在右，虚框内是归属改变的列。各列 G 计数为 " +
      points.join("、"),
    sketch +
      label(35, 16, "A", "#006c65") +
      label(285, 16, "B", "#993805") +
      `<path d="M160 18V81" stroke="${ink}" stroke-dasharray="3 3" stroke-width="2"/><path d="M${edge} 18V81" stroke="${ink}" stroke-width="2.5"/><path d="M${edge - 5} 18h10l-5 6z" fill="${ink}"/>` +
      label(edge, 14, "预测 " + cut) +
      label(
        160,
        114,
        cut === 6 ? "与参考重合" : "虚框内换归属 · 参考在第 6 列后",
      ),
  );
}
export function paperSketch(id: string, value: number, step: number): string {
  if (!Number.isFinite(value)) return "";
  switch (id) {
    case "boundary":
      return Number.isInteger(value) && value >= 3 && value <= 9
        ? cellBoundary(value, step)
        : "";
    case "c51":
      return projection(value, step);
    case "contrastive":
      return temperature(value, step);
    case "omiclip":
      return loki(value, step);
    case "distillation":
      return pairs(value, step);
    default:
      return "";
  }
}
