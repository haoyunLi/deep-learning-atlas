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
    await p.goto(new URL("#/lesson/class-imbalance", root).href);
    await go(next);
    await one(".bn-update").waitFor();
    await go(".first-calculation summary");
    assert.match(
      await one(".first-calculation details p").innerText(),
      /−1.3416/,
    );
    await go(".first-calculation nav button");
    await go(".bn-update summary");
    const near = (a, b) =>
      assert.ok(Math.abs(a - b) < 0.000051, a + " vs " + b);
    // Independent moment calculation using E[X²]−E[X]².
    const stats = (b) => {
      const mean = (6 + b) / 4,
        v = (14 + b * b) / 4 - mean ** 2;
      return {
        mean,
        v,
        train: (1 - mean) / Math.sqrt(v + 0.00001),
        fixed: -1 / Math.sqrt(1.00001),
      };
    };
    const check = async (b, ref, m) => {
      const d = await p.evaluate(() => {
        const panel = document.querySelector(".bn-update");
        return {
          current: Number(
            document.querySelector(".complete-controls input").value,
          ),
          output: [...document.querySelectorAll(".outcome-row")]
            .slice(1)
            .map((el) =>
              [...el.children].slice(1).map((e) => Number(e.innerText)),
            ),
          note: document.querySelector(".complete-interpretation").innerText,
          open: panel.open,
          selected: Number(
            panel.querySelector("[aria-pressed=true]").innerText,
          ),
          next: [
            ...panel.querySelectorAll(
              "[role=status] p b,[role=status] p strong",
            ),
          ].map((e) => Number(e.innerText)),
          share:
            parseFloat(panel.querySelector(".bn-track i").style.width) / 100,
        };
      });
      assert.ok(d.open);
      assert.equal(d.current, b);
      assert.equal(d.selected, m);
      near(d.share, m);
      const now = stats(b),
        base = stats(ref);
      for (const [i, name] of ["train", "fixed", "v"].entries()) {
        const a = now[name],
          r = base[name];
        [a, r, a - r].forEach((x, j) => near(d.output[i][j], x));
      }
      assert.ok(d.note.includes(now.train.toFixed(4)));
      const newMean = 2 + m * (now.mean - 2),
        newVar = 1 + m * ((4 * now.v) / 3 - 1);
      [newMean, newVar, (1 - newMean) / Math.sqrt(newVar + 0.00001)].forEach(
        (v, j) => near(d.next[j], v),
      );
      await fits();
    };
    await check(4, 4, 0.1);
    await slider.press("Home");
    await go(".complete-comparison-controls button:first-child");
    for (let i = 0; i <= 20; i++) {
      if (i) await slider.press("ArrowRight");
      await check(i / 2, 0, 0.1);
    }
    const options = [0, 0.1, 0.5, 1];
    for (const m of [0, 1, 0.1, 0.5]) {
      await go(".bn-update button:nth-child(" + (1 + options.indexOf(m)) + ")");
      await check(10, 0, m);
    }
    const { mean, v, train, fixed } = stats(10);
    const input = [1, 2, 3, 10];
    const centered = input.map((x) => x - mean);
    const values = [
      input,
      centered,
      centered.map((x) => x / Math.sqrt(v + 0.00001)),
      [train, fixed],
    ];
    for (let i = 0; i < 4; i++) {
      await go(".complete-stages button:nth-child(" + (i + 1) + ")");
      const actual = await one(".complete-table-scroll")
        .locator("tbody tr")
        .evaluateAll((rows) =>
          rows.map((r) => Number(r.querySelector("td").textContent)),
        );
      assert.equal(actual.length, values[i].length);
      actual.forEach((x, j) => near(x, values[i][j]));
    }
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
      await one(".bn-update").waitFor();
      await check(10, 0, 0.5);
      assert.equal(
        await one(".complete-stages [aria-current=step] span").textContent(),
        "4",
      );
    }
    await go(".complete-comparison-controls button:nth-child(2)");
    await check(0, 0, 0.5);
    await go(".complete-comparison-controls button:nth-child(3)");
    assert.equal(await one(".bn-update").evaluate((e) => e.open), false);
    await go(".bn-update summary");
    await check(4, 4, 0.1);
    const q = one(".exercise-card");
    await q.locator("label").filter({ hasText: "2048" }).click();
    await q.locator(".practice-button").first().click();
    assert.match(await q.innerText(), /答对了/);
    await go(next);
    await p.waitForURL("**/lesson/layer-normalization");
    await one("#animation").waitFor();
    await p.goBack();
    await one(".exercise-correct").waitFor();
    await one(".bn-update").waitFor();
    await check(4, 4, 0.1);
    assert.deepEqual(errors, []);
    console.log(
      "PASS",
      width,
      "15→16 all 21 settings, four momentum values, four stages, reference, resume, reset, quiz, 17 and back",
    );
    await p.close();
  }
} finally {
  await browser.close();
}
