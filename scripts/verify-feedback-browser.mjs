// Standalone Chrome check. Use the site root as argv[2] and Playwright on NODE_PATH.
import { createRequire } from "node:module";
import assert from "node:assert/strict";
const { chromium } = createRequire(import.meta.url)("playwright");
const root = new URL(process.argv[2]);
const browser = await chromium.launch({ channel: "chrome" });
try {
  for (const width of [320, 390, 820, 1366]) {
    const p = await browser.newPage({
      viewport: { width, height: width === 320 ? 680 : 860 },
      hasTouch: width < 500,
      isMobile: width < 500,
      reducedMotion: "reduce",
    });
    p.setDefaultTimeout(22000);
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    const one = (s) => p.locator(s).first();
    const go = (s) => (width < 500 ? one(s).tap() : one(s).press("Enter"));
    const fits = async () =>
      assert.equal(
        await p.evaluate(() => document.documentElement.scrollWidth),
        width,
      );
    const slider = one(".complete-controls input");
    const home = ".first-calculation";
    const next = home + " nav a";
    await p.goto(new URL("#/lesson/prediction-heads", root).href);
    await go(next);
    await one(".order-feedback").waitFor();
    const modes = [
      "Supervised",
      "Self-Supervised",
      "Unsupervised",
      "Semi-Supervised",
      "Reinforcement",
    ];
    for (const [i, name] of modes.entries()) {
      await go(".order-feedback button:nth-child(" + (i + 1) + ")");
      assert.equal(
        await one(".order-feedback p[lang]").textContent(),
        name + " Learning",
      );
      assert.deepEqual(
        await p.locator(".order-feedback dd").allTextContents(),
        [
          i === 1 ? "遮住" : "2 kg",
          "12 km",
          ["？", "空白", "空白", "空白", "B"][i],
        ],
      );
      assert.equal(
        await p.locator(".order-feedback button[aria-pressed=true]").count(),
        1,
      );
      await fits();
    }
    await go(home + " summary");
    assert.match(await one(home + " details p").innerText(), /预测耗时/);
    await go(home + " nav button");
    await slider.waitFor();
    await p.waitForFunction(
      () =>
        document.activeElement?.id === "animation" &&
        Math.abs(
          document.querySelector("#animation").getBoundingClientRect().top - 90,
        ) < 20,
    );
    await slider.press("Home");
    const probability = (x) => 1 / (1 + Math.exp(-x));
    for (let tick = -8; tick <= 8; tick++) {
      if (tick > -8) await slider.press("ArrowRight");
      const adv = tick / 4;
      const theta = 0.5 + (adv * 0.1) / (1 + Math.exp(0.5));
      const label = await one(".complete-interpretation").innerText();
      assert.ok(
        label.includes((100 * probability(theta)).toFixed(2) + "%"),
        label,
      );
      assert.equal(
        Number(
          await one(
            ".outcome-row:nth-child(2) span:nth-child(2)",
          ).textContent(),
        ),
        Number(theta.toFixed(4)),
      );
      assert.equal(Number(await slider.inputValue()), adv);
      await fits();
    }
    await go(".complete-comparison-controls button:first-child");
    await slider.press("Home");
    await go(".complete-stages button:nth-child(4)");
    assert.match(await one(".complete-formula").innerText(), /0.4245/);
    await go(".complete-player > .complete-snapshot button");
    await p.waitForFunction(() =>
      document.activeElement?.classList.contains("complete-plot-group"),
    );
    await go(".complete-plot-group button");
    assert.ok(await slider.evaluate((e) => document.activeElement === e));
    await go(".brand");
    await go(".finder-resume");
    for (let i = 0; i < 2; i++) {
      if (i) await p.reload();
      await slider.waitFor();
      assert.equal(await slider.inputValue(), "-2");
      assert.match(await one(".complete-reference").innerText(), /A=2/);
      assert.match(
        await one(".complete-stages [aria-current=step]").innerText(),
        /更新/,
      );
      assert.equal(
        await one(".order-feedback [aria-pressed=true]").innerText(),
        "派送决策",
      );
    }
    await go(".complete-comparison-controls button:nth-child(3)");
    assert.equal(await slider.inputValue(), "1");
    await go(next);
    await one(".detail-main h1").filter({ hasText: "梯度下降" }).waitFor();
    await p.goto(
      new URL("#/lesson/learning-paradigms?path=journey-breadth", root).href,
    );
    await one(".order-feedback").waitFor();
    assert.match(
      await one(next).getAttribute("href"),
      /decision-tree-splits\?path=journey-breadth/,
    );
    assert.deepEqual(errors, []);
    console.log(
      "PASS",
      width,
      "5 feedback settings, 17 independent updates, chart, baseline, resume, 06 and breadth path",
    );
    await p.close();
  }
} finally {
  await browser.close();
}
