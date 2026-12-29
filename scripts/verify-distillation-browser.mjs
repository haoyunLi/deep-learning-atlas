// Chrome with Playwright on NODE_PATH. Pass the local or public site root.
import { createRequire } from "node:module";
import assert from "node:assert/strict";
const { chromium } = createRequire(import.meta.url)("playwright");
const browser = await chromium.launch({ channel: "chrome" });
const softmax = (z, t) =>
  z.map((x) => Math.exp(x / t) / z.reduce((s, y) => s + Math.exp(y / t), 0));
try {
  for (const width of [320, 390, 820, 1366]) {
    const p = await browser.newPage({
      viewport: { width, height: 850 },
      isMobile: width < 500,
      hasTouch: width < 500,
      reducedMotion: "reduce",
    });
    p.setDefaultTimeout(15000);
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    const el = (s) => p.locator(s).first();
    const go = (s) => (width < 500 ? el(s).tap() : el(s).press("Enter"));
    const slider = el(".complete-controls input");
    async function check(t) {
      await el(".distill-demo").waitFor();
      const q = softmax([2, 0, -1], t),
        s = softmax([1, 0, 0], t);
      const grad = q.map((v, i) => t * (s[i] - v));
      const bars = await p
        .locator(".distill-class i i")
        .evaluateAll((items) =>
          items.map((i) => parseFloat(i.style.width) / 100),
        );
      assert.equal(bars.length, 6);
      assert.equal(await slider.inputValue(), String(t));
      const classes = await p.locator(".distill-class>span").allTextContents();
      for (let i = 0; i < 3; i++) {
        assert.ok(
          Math.abs(bars[2 * i] - q[i]) < 1e-5 &&
            Math.abs(bars[2 * i + 1] - s[i]) < 1e-5,
        );
        assert.ok(classes[i].endsWith(grad[i].toFixed(4)));
      }
      assert.equal(
        await p.evaluate(() => document.documentElement.scrollWidth),
        width,
      );
    }
    await p.goto(new URL("#/lesson/quantization", process.argv[2]).href);
    const next = ".first-calculation nav a";
    await go(next);
    await check(2);
    await go(".first-calculation summary");
    await go(".first-calculation nav button");
    await slider.press("Home");
    for (let i = 1; i <= 10; i++) {
      if (i > 1) await slider.press("ArrowRight");
      await check(i / 2);
    }
    await go(".distill-demo button:last-child");
    await check(4);
    if (process.env.FRAMES)
      await el(".distill-demo").screenshot({
        path: process.env.FRAMES + "ai" + width + ".png",
      });
    for (let i = 1; i <= 4; i++)
      await go(".complete-stages button:nth-child(" + i + ")");
    const quiz = "#question-distillation-pruning-mechanism";
    await p.locator(quiz + " label").filter({hasText: "使类别概率更平滑"}).click();
    await go(quiz + " .practice-button");
    await el(quiz + " .exercise-correct").waitFor();
    await go(".brand");
    await go(".finder-resume");
    await check(4);
    await p.reload();
    await check(4);
    await go(next);
    await p.waitForURL("**/lesson/model-serving-monitoring");
    await el("#animation").waitFor();
    await p.goBack();
    await check(4);
    await el(quiz + " .exercise-correct").waitFor();
    assert.equal(
      await el(".complete-stages [aria-current=step] span").innerText(),
      "4",
    );
    await go(".complete-comparison-controls button:nth-child(3)");
    await check(2);
    assert.deepEqual(errors, []);
    await p.close();
    console.log(
      "PASS",
      width,
      "24→25, ten temperatures, probability and gradient checks, steps, quiz, resume, 26 and back",
    );
  }
} finally {
  await browser.close();
}
