import { displayNumber as fmt } from "./CompleteLabChart";

const shifts = [-2, 0, 1, 3];
export const readShift = (n?: number) =>
  n !== undefined && shifts.includes(n) ? n : 1;

function normalize(input: number[]) {
  const mean = input.reduce((s, v) => s + v, 0) / input.length;
  const centered = input.map((v) => v - mean);
  const scale = (xs: number[]) =>
    Math.sqrt(xs.reduce((s, v) => s + v * v, 0) / xs.length + 1e-5);
  const std = scale(centered);
  const rms = scale(input);
  return {
    input,
    mean,
    centered,
    std,
    rms,
    lnOutput: centered.map((v) => v / std),
    rmsOutput: input.map((v) => v / rms),
  };
}

export function compareShift(b: number, shift: number) {
  const input = [1, 3, b];
  return {
    shift,
    before: normalize(input),
    after: normalize(input.map((v) => v + shift)),
  };
}

const vector = (xs: number[]) => "[" + xs.map(fmt).join(", ") + "]";
const signed = (x: number) => (x > 0 ? "+" + x : String(x));

function OutputRow({ name, values }: { name: string; values: number[] }) {
  // Both transformations have norm <= sqrt(3) with the unit gain used here.
  return (
    <tr>
      <th scope="row">{name}</th>
      {values.map((v, i) => (
        <td key={i}>
          {fmt(v)}
          <span className="ln-ruler" aria-hidden="true">
            <i
              style={{
                left: 50 + Math.min(0, v) * 25 + "%",
                width: Math.abs(v) * 25 + "%",
              }}
            />
          </span>
        </td>
      ))}
    </tr>
  );
}

export default function LayerShift({
  comparison: { shift, before, after },
  open,
  onOpen,
  onChange,
}: {
  comparison: ReturnType<typeof compareShift>;
  open: boolean;
  onOpen: (value: boolean) => void;
  onChange: (n: number) => void;
}) {
  return (
    <details
      className="ln-shift"
      open={open}
      onToggle={(e) => onOpen(e.currentTarget.open)}
    >
      <summary>整行都加同一个数，哪种输出会变？</summary>
      <p>
        上面的滑块只改第 3 项。这里把 Token A
        的三项一起平移，单独试算，保留上表的输入和对照。
      </p>
      <div role="group" aria-label="给 Token A 的每一项加上">
        {shifts.map((x) => (
          <button
            key={x}
            type="button"
            aria-pressed={shift === x}
            onClick={() => onChange(x)}
          >
            {signed(x)}
          </button>
        ))}
      </div>
      <div role="status" aria-atomic="true">
        <strong>
          {vector(before.input)} → {vector(after.input)}
        </strong>
        <p>
          均值从 {fmt(before.mean)} 变为 {fmt(after.mean)}
          。两行各减去自己的均值，都得到 {vector(after.centered)}。
        </p>
        <table>
          <caption>每格从中线 0 起画，左右端为 −2 和 2</caption>
          <thead>
            <tr>
              <th scope="col">输出</th>
              <th scope="col">第 1 项</th>
              <th scope="col">第 2 项</th>
              <th scope="col">第 3 项</th>
            </tr>
          </thead>
          {(["lnOutput", "rmsOutput"] as const).map((key) => (
            <tbody key={key}>
              <tr>
                <th colSpan={4} scope="rowgroup">
                  {key === "lnOutput" ? "LayerNorm" : "RMSNorm"}
                </th>
              </tr>
              <OutputRow name="原始" values={before[key]} />
              <OutputRow name="平移后" values={after[key]} />
            </tbody>
          ))}
        </table>
        <p>
          {shift === 0 ? (
            "加 0 时两种方法的前后读数都相同。试试 +1，看第一项。"
          ) : (
            <>
              LayerNorm 减掉了共同的偏移，分母仍为 {fmt(after.std)}。RMSNorm
              直接用原值算平方，分母从 {fmt(before.rms)} 变为 {fmt(after.rms)}
              ，第 1 项也从 {fmt(before.rmsOutput[0])} 变为{" "}
              {fmt(after.rmsOutput[0])}。
            </>
          )}
          {shift === 1 && before.input[2] === 5
            ? "平移后恰好是 Token B。这也解释了上表两行的 LN 读数为什么相同。"
            : null}
        </p>
      </div>
    </details>
  );
}
