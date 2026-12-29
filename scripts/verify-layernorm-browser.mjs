// Run against a site root (argv[2]) with Playwright on NODE_PATH.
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
    const go = async (s) => {
      await one(s).waitFor();
      if (width < 500) await one(s).tap();
      else await one(s).press("Enter");
    };
    const fits = async () =>
      assert.equal(
        await p.evaluate(() => document.documentElement.scrollWidth),
        width,
      );
    const slider = one(".complete-controls input");
    const next = ".first-calculation nav a";
    await p.goto(new URL("#/lesson/batch-normalization", root).href);
    await go(next);
    await one(".ln-shift").waitFor();
    await go(".first-calculation summary");
    assert.match(
      await one(".first-calculation details p").innerText(),
      /1.2247/,
    );
    await go(".first-calculation nav button");
    await go(".ln-shift summary");
    const near = (a, b) =>
      assert.ok(Math.abs(a - b) < 0.000051, a + " vs " + b);
    const compare = (actual, expected) => {
      assert.equal(actual.length, expected.length);
      actual.forEach((v, i) => near(Number(v), expected[i]));
    };
    // Use raw moments for a calculation independent of the two-pass variance.
    const norm = (xs) => {
      const m = (xs[0] + xs[1] + xs[2]) / 3;
      const m2 = (xs[0] ** 2 + xs[1] ** 2 + xs[2] ** 2) / 3;
      const centered = xs.map((v) => v - m);
      return {
        xs,
        centered,
        ln: centered.map((v) => v / Math.sqrt(m2 - m ** 2 + 1e-5)),
        rms: xs.map((v) => v / Math.sqrt(m2 + 1e-5)),
      };
    };
    const a = (b) => norm([1, 3, b]),
      B = norm([2, 4, 6]);
    const outputs = (b) => [a(b).ln[0], B.ln[0], a(b).ln[1]];
    async function check(b, ref, shift) {
      const stats = await p.evaluate(() => {
        const panel = document.querySelector(".ln-shift");
        return {
          open: panel.open,
          button: Number(
            panel.querySelector("[aria-pressed=true]").textContent,
          ),
          values: [...panel.querySelectorAll("td")].map((e) => e.textContent),
          outcomes: [...document.querySelectorAll(".outcome-row")]
            .slice(1)
            .map((e) => [...e.children].slice(1).map((c) => c.textContent)),
          clipped: [...panel.querySelectorAll("td,th")].some(
            (c) => c.scrollWidth > c.clientWidth + 1,
          ),
        };
      });
      assert.equal(await slider.inputValue(), String(b));
      assert.ok(stats.open);
      assert.equal(stats.button, shift);
      assert.equal(stats.clipped, false);
      const first = a(b),
        after = norm(first.xs.map((x) => x + shift));
      compare(stats.values, [
        ...first.ln,
        ...first.ln,
        ...first.rms,
        ...after.rms,
      ]);
      const now = outputs(b),
        base = outputs(ref);
      assert.equal(stats.outcomes.length, 3);
      stats.outcomes.forEach((row, i) =>
        compare(row, [now[i], base[i], now[i] - base[i]]),
      );
      await fits();
    }
    await check(5, 5, 1);
    await slider.press("Home");
    await go(".complete-comparison-controls button:first-child");
    for (let i = 0; i <= 20; i++) {
      if (i) await slider.press("ArrowRight");
      await check(i / 2, 0, 1);
    }
    for (const [i, n] of [-2, 0, 1, 3].entries()) {
      await go(".ln-shift button:nth-child(" + (i + 1) + ")");
      await check(10, 0, n);
    }
    const data = (b, n) => {
      const A = a(b);
      return [
        [...A.xs, ...B.xs],
        [...A.centered, ...B.centered],
        [...A.ln, ...B.ln],
        [...A.ln, ...A.rms],
      ][n];
    };
    for (let i = 0; i < 4; i++) {
      await go(".complete-stages button:nth-child(" + (i + 1) + ")");
      const expected = [...data(10, i), ...data(0, i)];
      compare(
        await p.locator(".complete-chart-values td").allTextContents(),
        expected,
      );
      compare(
        await p.locator("[data-token-matrix] td").allTextContents(),
        expected,
      );
      if (width < 500) {
        assert.ok(await one("[data-token-matrix]").isVisible());
        assert.ok(
          await p
            .locator("[data-token-matrix] :is(td,th)")
            .evaluateAll((cells) =>
              cells.every((c) => c.scrollWidth <= c.clientWidth + 1),
            ),
        );
      }
      await fits();
    }
    await go(".complete-player > .complete-snapshot button");
    await p.waitForFunction(() =>
      document.activeElement?.classList.contains("complete-plot-group"),
    );
    const pos = await one(".complete-chart-scroll").evaluate((e) => {
      e.scrollLeft = 123;
      return e.scrollLeft;
    });
    if (width < 500) assert.ok(pos > 60);
    await go(".complete-plot-group button");
    assert.ok(await slider.evaluate((e) => document.activeElement === e));
    await go(".brand");
    await go(".finder-resume");
    for (let i = 0; i < 2; i++) {
      if (i) await p.reload();
      await one(".ln-shift").waitFor();
      await check(10, 0, 3);
      assert.equal(
        await one(".complete-stages [aria-current=step] span").textContent(),
        "4",
      );
      assert.equal(
        await one(".complete-chart-scroll").evaluate((e) => e.scrollLeft),
        pos,
      );
    }
    await go(".complete-comparison-controls button:nth-child(2)");
    await check(0, 0, 3);
    await go(".complete-comparison-controls button:nth-child(3)");
    assert.equal(await one(".ln-shift").evaluate((e) => e.open), false);
    await go(".ln-shift summary");
    await check(5, 5, 1);
    const q = one(".exercise-card");
    await q.locator("label").filter({ hasText: "[−1,−1,1,1]" }).click();
    await q.locator(".practice-button").first().click();
    assert.match(await q.innerText(), /答对了/);
    await go(next);
    await p.waitForURL("**/lesson/learning-rate-schedules");
    await one("#animation").waitFor();
    await p.goBack();
    await one(".exercise-correct").waitFor();
    await one(".ln-shift").waitFor();
    await check(5, 5, 1);
    assert.deepEqual(errors, []);
    console.log(
      "PASS",
      width,
      "16→17, all 21 inputs, four shifts, four matrices, position, resume, reset, quiz, 18 and back",
    );
    await p.close();
  }
} finally {
  await browser.close();
}
