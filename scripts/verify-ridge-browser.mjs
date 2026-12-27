// Playwright on NODE_PATH, site root URL as argv[2].
import assert from "node:assert/strict";
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
const root = new URL(process.argv[2]);
const browser = await chromium.launch({ channel: "chrome" });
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
    const slider = one("#lab-regularization");
    const next = ".first-calculation nav a";
    await p.goto(new URL("#/lesson/adamw", root).href);
    await go(next);
    await slider.waitFor();
    await go(".first-calculation summary");
    assert.match(await one(".first-calculation details p").innerText(), /0.5/);
    await go(".first-calculation nav button");
    const check = async (step, k) => {
      const lambda = k / 10;
      assert.equal(Number(await slider.inputValue()), lambda);
      const info = await p.evaluate(() => {
        const chart = document.querySelector(".ridge-path");
        const marker = chart.querySelector("circle");
        const square = chart.querySelector("rect");
        return {
          outputs: [
            ...document.querySelectorAll(".lab-computed-readout dd"),
          ].map((e) => e.textContent),
          x: +marker.getAttribute("cx"),
          y: +marker.getAttribute("cy"),
          second: square ? Number(square.getAttribute("y")) + 5 : null,
          optimum: chart
            .querySelector("circle:nth-last-child(1)[fill=none]")
            ?.getAttribute("cy"),
          label: chart.querySelector("svg").getAttribute("aria-label"),
          overflow: Math.max(
            chart.scrollWidth - chart.clientWidth,
            document.documentElement.scrollWidth - innerWidth,
          ),
        };
      });
      const maxY = step === 3 ? 1.6 : 2.5;
      const w = step === 3 ? 2 / (1 + lambda) : ((info.x - 36) / 258) * 2.5;
      const train = (w - 2) ** 2 / 2,
        valid = (w - 1) ** 2 / 2,
        penalty = (lambda * w * w) / 2;
      const near = (a, b) =>
        assert.ok(Math.abs(a - b) < 1e-7, a + " differs from " + b);
      near(w - 2 + lambda * w, 0);
      if (step === 3) near(((info.x - 36) * 6) / 258, lambda);
      near(((191 - info.y) * maxY) / 150, train);
      if (step === 0) assert.equal(info.second, null);
      else
        near(((191 - info.second) * maxY) / 150, step === 3 ? valid : penalty);
      if (step === 2)
        near(((191 - Number(info.optimum)) * maxY) / 150, train + penalty);
      const rounded = [w, w * 50, train, valid];
      info.outputs.forEach((v, i) =>
        assert.ok(
          Math.abs(parseFloat(v) - rounded[i]) <=
            (i === 1 ? 0.050001 : 0.000501),
        ),
      );
      assert.equal(info.outputs.length, 4);
      assert.ok(info.label.includes("λ = " + lambda));
      assert.ok(info.overflow <= 1);
    };
    for (let step = 0; step < 4; step++) {
      await go(".animated-step-jumps button:nth-child(" + (step + 1) + ")");
      await slider.press("Home");
      for (let k = 0; k <= 60; k++) {
        if (k) await slider.press("ArrowRight");
        await check(step, k);
      }
    }
    await go(".animation-mode-tabs button:last-child");
    await go(".animation-mode-tabs button:first-child");
    await go(".brand");
    await go(".finder-resume");
    for (let i = 0; i < 2; i++) {
      if (i) await p.reload();
      await slider.waitFor();
      await check(3, 60);
    }
    await go(".walk-reset");
    await check(0, 10);
    const question = one(".exercise-card");
    await question.locator("label").filter({ hasText: "1/q" }).click();
    await question.locator(".practice-button").first().click();
    assert.match(await question.innerText(), /答对了/);
    await go(next);
    await p.waitForURL("**/lesson/model-evaluation");
    await one("#animation").waitFor();
    await p.goBack();
    await one(".exercise-correct").waitFor();
    assert.deepEqual(errors, []);
    console.log(
      "PASS",
      width,
      "07→08, 244 loss/marker checks, reset, resume, quiz, 09 and back",
    );
    await p.close();
  }
} finally {
  await browser.close();
}
