import { useState } from "react";

const key = "atlas.focal-gamma.v1";
const choices = [0, 1, 2, 3];

function savedGamma() {
  try {
    const g = Number(sessionStorage.getItem(key) ?? 0);
    if (choices.includes(g)) return g;
  } catch {
    // This comparison also works without storage.
  }
  return 0;
}

export default function FocalWeights({ reading }: { reading: string }) {
  const [gamma, setGamma] = useState(savedGamma);
  const params = new URLSearchParams({
    lab: "threshold",
    from: "class-imbalance",
  });
  if (reading) params.set("reading", reading);
  const easy = (0.1 ** gamma).toFixed(gamma || 1);
  const hard = (0.9 ** gamma).toFixed(gamma || 1);
  return (
    <figure className="order-feedback focal-weights" id="focal" tabIndex={-1}>
      <figcaption>调高 γ，哪一单的损失缩小得更快？</figcaption>
      <p>
        模型给两单的迟到概率都是
        90%，实际只有第一单迟到。保持类别权重不变，看每单原来的损失还剩多少。
      </p>
      <div role="group" aria-label="选择 Focal Loss 的 γ">
        {choices.map((g) => (
          <button
            type="button"
            key={g}
            aria-pressed={g === gamma}
            onClick={() => {
              setGamma(g);
              try {
                sessionStorage.setItem(key, String(g));
              } catch {
                /* Use in-memory state. */
              }
            }}
          >
            γ = {g}
          </button>
        ))}
      </div>
      <div role="status" aria-atomic="true">
        <div className="calibration-bars">
          <span>猜对 · 迟到</span>
          <i>
            <b style={{ width: Number(easy) * 100 + "%" }} />
          </i>
          <b>× {easy}</b>
          <span>猜错 · 准时</span>
          <i>
            <b style={{ width: Number(hard) * 100 + "%" }} />
          </i>
          <b>× {hard}</b>
        </div>
        <p>
          第一单用 0.1<sup>{gamma}</sup> = {easy}，第二单用 0.9
          <sup>{gamma}</sup> = {hard}。
          {gamma === 0
            ? "两个乘数都是 1，各自保留全部损失。两单原本的损失大小仍然不同。"
            : "第二单的乘数是第一单的 " +
              9 ** gamma +
              " 倍。图里比较的是保留比例，实际损失还要乘上各自的加权交叉熵。"}
        </p>
      </div>
      <a href={"#/practice?" + params}>
        换到 1,000 个样本，看看只调提醒阈值会怎样 →
      </a>
    </figure>
  );
}
