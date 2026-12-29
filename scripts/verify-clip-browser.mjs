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
    const stage = (n) => go(".complete-stages button:nth-child(" + n + ")");
    const comparison = (n) =>
      go(".complete-comparison-controls button:nth-child(" + n + ")");
    const vectors = one(".gradient-vectors");
    const toggleMode = () =>
      go('.gradient-vectors button[aria-pressed="false"]');
    const chart = one(".complete-chart-scroll");
    const position = () => chart.evaluate((el) => el.scrollLeft);
    const near = (v, w) =>
      assert.ok(
        Number.isFinite(v) && Math.abs(v - w) < 0.000051,
        v + " vs " + w,
      );
    function verifyVectors(rows, c, displacement) {
      const factor = displacement ? -0.1 : 1;
      const length = Math.min(c, 5);
      const expected = [
        [3, 4],
        [0.6 * length, 0.8 * length],
        [Math.min(c, 3), Math.min(c, 4)],
      ];
      assert.equal(rows.length, 3);
      rows.forEach((row, i) => {
        assert.equal(row.length, 3);
        const [x, y] = expected[i].map((v) => factor * v);
        near(row[0], x);
        near(row[1], y);
        near(row[2], Math.hypot(x, y));
      });
    }
    const check = async (c, ref, displacement) => {
      const data = await vectors.evaluate((el) => ({
        c: document.querySelector(".complete-controls input").valueAsNumber,
        mode: Array.from(el.querySelectorAll("button[aria-pressed]"), (b) =>
          b.getAttribute("aria-pressed"),
        ),
        vectors: Array.from(el.querySelectorAll("tbody tr"), (row) =>
          Array.from(row.querySelectorAll("td"), (td) =>
            parseFloat(td.textContent),
          ),
        ),
        outcomes: Array.from(
          document.querySelectorAll(".outcome-row:not(:first-child)"),
          (row) =>
            Array.from(row.querySelectorAll("span"), (cell) =>
              Number(cell.textContent),
            ).slice(1),
        ),
      }));
      assert.equal(data.c, c);
      assert.deepEqual(data.mode, [
        String(!displacement),
        String(displacement),
      ]);
      verifyVectors(data.vectors, c, displacement);
      assert.equal(data.outcomes.length, 2);
      data.outcomes.forEach(([current, saved, diff], i) => {
        const mult = i ? 0.1 : 1;
        const currentLength = Math.min(c, 5) * mult;
        const savedLength = Math.min(ref, 5) * mult;
        near(current, currentLength);
        near(saved, savedLength);
        near(diff, currentLength - savedLength);
      });
      await fits();
    };
    const pick = (c) =>
      slider.evaluate((el, value) => {
        Object.getOwnPropertyDescriptor(
          HTMLInputElement.prototype,
          "value",
        ).set.call(el, String(value));
        el.dispatchEvent(new Event("input", { bubbles: true }));
      }, c);
    const verifyStage = async (n, expected) => {
      assert.equal(
        await one(".complete-stages [aria-current=step] span").innerText(),
        String(n),
      );
      const values = await one(".complete-player > .complete-table-scroll")
        .locator("tbody tr")
        .evaluateAll((rows) =>
          rows.map((r) => Number(r.querySelector("td").textContent)),
        );
      assert.equal(values.length, expected.length);
      values.forEach((v, i) => near(v, expected[i]));
    };
    async function verifyExport(c, ref, displacement) {
      const [file] = await Promise.all([
        p.waitForEvent("download"),
        comparison(4),
      ]);
      const chunks = [];
      for await (const chunk of await file.createReadStream())
        chunks.push(chunk);
      const exported = JSON.parse(Buffer.concat(chunks).toString());
      assert.equal(exported.lessonId, "gradient-clipping");
      assert.equal(exported.parameters.p, c);
      assert.equal(exported.referenceParameters.p, ref);
      assert.equal(exported.gradientComparison.displacement, displacement);
      verifyVectors(exported.gradientComparison.vectors, c, displacement);
    }
    await p.goto(new URL("#/lesson/learning-rate-schedules", root).href);
    await go(next);
    await p.waitForURL("**/lesson/gradient-clipping");
    await vectors.waitFor();
    await go(".first-calculation summary");
    assert.match(
      await one(".first-calculation details p").innerText(),
      /4 ÷ 5 = 0\.8.*2\.4, 3\.2/,
    );
    await go(".first-calculation nav button");
    await check(2, 2, false);
    for (const [i, expected] of [
      [3, 4],
      [0.4],
      [1.2, 1.6],
      [-0.12, -0.16],
    ].entries()) {
      await stage(i + 1);
      await verifyStage(i + 1, expected);
    }
    const cases = [0.1, 2, 3, 3.5, 4, 4.9, 5, 8];
    if (width === 1366) {
      await slider.press("Home");
      for (let i = 1; i <= 80; i++) {
        if (i > 1) await slider.press("ArrowRight");
        await check(i / 10, 2, false);
      }
    } else {
      for (const c of cases) {
        await pick(c);
        await check(c, 2, false);
      }
    }
    await pick(4);
    await comparison(1);
    await verifyExport(4, 4, false);
    await toggleMode();
    for (const c of cases) {
      await pick(c);
      await check(c, 4, true);
    }
    await pick(2);
    await stage(3);
    await go(".complete-player > .complete-snapshot button");
    await p.waitForFunction(() =>
      document.activeElement?.classList.contains("complete-plot-group"),
    );
    const pos = await chart.evaluate((el) => {
      el.scrollLeft = 143;
      return el.scrollLeft;
    });
    if (width < 500) assert.ok(pos > 70);
    await go(".complete-plot-group button");
    assert.ok(await slider.evaluate((el) => document.activeElement === el));
    await slider.press("ArrowRight");
    await check(2.1, 4, true);
    await verifyStage(3, [1.26, 1.68]);
    assert.equal(await position(), pos);
    await verifyExport(2.1, 4, true);
    await go(".brand");
    await go(".finder-resume");
    for (let i = 0; i < 2; i++) {
      if (i) await p.reload();
      await vectors.waitFor();
      await check(2.1, 4, true);
      await verifyStage(3, [1.26, 1.68]);
      assert.equal(await position(), pos);
    }
    await comparison(2);
    await check(4, 4, true);
    await verifyStage(3, [2.4, 3.2]);
    await comparison(3);
    await check(2, 2, false);
    await verifyStage(1, [3, 4]);
    await stage(3);
    assert.equal(await position(), 0);
    const q = one(".exercise-card");
    await q.locator("label").filter({ hasText: "[1.2,1.6]" }).click();
    await q.locator(".practice-button").first().click();
    assert.match(await q.innerText(), /答对了/);
    await go(next);
    await p.waitForURL("**/lesson/mixed-precision");
    await one("#animation").waitFor();
    await p.goBack();
    await one(".exercise-correct").waitFor();
    await vectors.waitFor();
    await check(2, 2, false);
    await verifyStage(3, [1.2, 1.6]);
    assert.deepEqual(errors, []);
    console.log(
      "PASS",
      width,
      "18→19, " +
        (width === 1366 ? 80 : cases.length) +
        " thresholds, gradient and displacement, four stages, export, review, reset, quiz, 20 and back",
    );
    await p.close();
  }
} finally {
  await browser.close();
}
