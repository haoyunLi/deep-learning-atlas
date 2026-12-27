// Playwright on NODE_PATH, site root URL as argv[2].
import assert from "node:assert/strict";
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
const root = new URL(process.argv[2]);
const browser = await chromium.launch({ channel: "chrome" });
// Compute the two corrected means as normalized weighted sums, independently
// of the iterative implementation. Apply weight decay by multiplying first.
function expected(lambda) {
  let theta = 2;
  const gradients = [0.2, -0.05, 0.4, -0.1];
  return gradients.map((g, i) => {
    const mean = (beta, power) => {
      const history = gradients.slice(0, i + 1).reverse();
      return (
        history.reduce((sum, v, t) => sum + beta ** t * v ** power, 0) /
        history.reduce((sum, _, t) => sum + beta ** t, 0)
      );
    };
    const m = mean(0.9, 1),
      v = mean(0.999, 2);
    const gradient = (0.2 * m) / (Math.sqrt(v) + 1e-8);
    const shrink = 0.2 * lambda * theta;
    theta = theta * (1 - 0.2 * lambda) - gradient;
    return { m, v, gradient, shrink, theta };
  });
}
try {
  for (const width of [320, 390, 820, 1366]) {
    const p = await browser.newPage({
      viewport: { width, height: width === 320 ? 680 : 860 },
      hasTouch: width < 500,
      isMobile: width < 500,
      reducedMotion: width === 390 ? "no-preference" : "reduce",
    });
    p.setDefaultTimeout(22000);
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    const one = (q) => p.locator(q).first();
    const go = async (q) => {
      await one(q).waitFor();
      if (width < 500) await one(q).tap();
      else await one(q).press("Enter");
    };
    const slider = one("#lab-adamw");
    const next = ".first-calculation nav a";
    await p.goto(new URL("#/lesson/gradient-descent", root).href);
    await go(next);
    await slider.waitFor();
    await go(".first-calculation summary");
    assert.match(await one(".first-calculation details p").innerText(), /2%/);
    await go(".first-calculation nav button");
    await go(".adam-path summary");
    assert.equal(
      await one(".animated-play").getAttribute("aria-pressed"),
      "false",
    );
    const reference = expected(0);
    for (let step = 0; step < 4; step++) {
      await go(".animated-step-jumps button:nth-child(" + (step + 1) + ")");
      await slider.press("Home");
      for (let k = 0; k <= 20; k++) {
        if (k > 0) await slider.press("ArrowRight");
        const decay = k / 20;
        const e = expected(decay)[step];
        assert.equal(Number(await slider.inputValue()), decay);
        const actual = await p.evaluate(() => ({
          read: [...document.querySelectorAll(".lab-computed-readout dd")].map(
            (n) => n.textContent,
          ),
          bars: [...document.querySelectorAll(".adam-path rect")].map(
            (n) => Number(n.getAttribute("width")) / 400,
          ),
          track: document.querySelector(".adam-path li[aria-current] b")
            .textContent,
          details: document.querySelector(".adam-equation details").innerText,
          reference: document.querySelector(".adam-equation p:nth-of-type(2) b")
            .textContent,
          overflow: document.documentElement.scrollWidth - innerWidth,
          inner:
            document.querySelector(".adam-path").scrollWidth -
            document.querySelector(".adam-path").clientWidth,
        }));
        assert.deepEqual(actual.read, [
          e.gradient.toFixed(4),
          e.shrink.toFixed(4),
          k + "%",
          e.theta.toFixed(4),
        ]);
        assert.ok(
          Math.abs(actual.bars[0] - e.gradient) < 1e-8 &&
            Math.abs(actual.bars[1] - e.shrink) < 1e-8,
        );
        assert.ok(
          actual.details.includes(e.m.toFixed(5)) &&
            actual.details.includes(e.v.toFixed(6)),
        );
        assert.equal(actual.track, "θ " + e.theta.toFixed(4));
        assert.equal(actual.reference, reference[step].theta.toFixed(4));
        assert.equal(actual.overflow, 0);
        assert.ok(actual.inner <= 1);
      }
    }
    await go(".animation-mode-tabs button:last-child");
    await go(".animation-mode-tabs button:first-child");
    await go(".brand");
    await go(".finder-resume");
    for (let j = 0; j < 2; j++) {
      if (j) await p.reload();
      await slider.waitFor();
      assert.equal(await slider.inputValue(), "1");
      assert.match(
        await one(".adam-path [aria-current]").innerText(),
        /第 4 步/,
      );
      assert.equal(
        await one(".adam-equation p b").innerText(),
        expected(1)[3].theta.toFixed(4),
      );
    }
    await go(".walk-reset");
    assert.equal(await slider.inputValue(), "0.1");
    assert.equal(await one(".adam-equation p b").innerText(), "1.7600");
    const question = one(".exercise-card");
    await question.locator("label").filter({ hasText: "预条件" }).click();
    await question.locator(".practice-button").first().click();
    assert.match(await question.innerText(), /答对了/);
    await go(next);
    await one("#lab-regularization").waitFor();
    await p.goBack();
    await one(".exercise-correct").waitFor();
    assert.deepEqual(errors, []);
    console.log(
      "PASS",
      width,
      "06→07, 84 decay/step combinations, arithmetic, reset, saved answer, 08 and back",
    );
    await p.close();
  }
} finally {
  await browser.close();
}
