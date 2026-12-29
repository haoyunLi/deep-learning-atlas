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
    const ruler = one(".amp-ruler");
    const chart = one(".complete-chart-scroll");
    const position = () => chart.evaluate((el) => el.scrollLeft);
    const preset = (k) =>
      go(
        ".amp-presets button:nth-child(" + ([0, 2, 8, 12].indexOf(k) + 1) + ")",
      );
    const g = 1e-8;
    // In this example every scaled gradient stays in the FP16 subnormal range.
    // Undoing the scale makes the original-space grid 2^(-24-k) apart.
    function expected(k) {
      const spacing = 2 ** (-24 - k);
      const units = g / spacing;
      const rounded = Math.floor(units + 0.5);
      const restored = rounded * spacing;
      const relativeError = Math.abs(restored - g) / g;
      return { k, scale: 2 ** k, units, rounded, restored, relativeError };
    }
    function near(v, w, tolerance) {
      assert.ok(
        Number.isFinite(v) && Math.abs(v - w) <= tolerance,
        v + " vs " + w,
      );
    }
    // Never let an absolute decimal tolerance make zero pass for 1e-8.
    function displayed(v, w) {
      near(v, w, Math.abs(w) < 0.001 ? Math.abs(w) * 0.00051 : 0.000051);
    }
    async function check(k, ref, open) {
      const d = await ruler.evaluate((el) => ({
        overflow: el.querySelector(".amp-large").dataset.overflow,
        large: el.querySelector(".amp-large strong").textContent,
        k: document.querySelector(".complete-controls input").valueAsNumber,
        open: el.querySelector("details").open,
        numbers: Array.from(el.querySelectorAll(".amp-numbers b"), (b) =>
          Number(b.innerText),
        ),
        raw: Number(el.querySelector("svg [data-raw]").getAttribute("cx")),
        marker: Number(
          el.querySelector("svg [data-rounded]").getAttribute("cx"),
        ),
        outcomes: Array.from(
          document.querySelectorAll(".outcome-row:not(:first-child)"),
          (row) =>
            Array.from(row.querySelectorAll("span"), (cell) =>
              Number(cell.textContent),
            ).slice(1),
        ),
      }));
      assert.equal(d.k, k);
      assert.equal(d.open, open);
      assert.equal(d.overflow, String(k >= 9));
      assert.equal(
        d.large,
        "128 × " + 2 ** k + " = " + (2 ** (k + 7)).toLocaleString("en-US"),
      );
      const now = expected(k),
        saved = expected(ref);
      assert.equal(d.numbers.length, 4);
      assert.equal(d.numbers[0], now.scale);
      near(d.numbers[1], now.units, 0.0000051);
      assert.equal(d.numbers[2], now.rounded);
      near(d.numbers[3], now.relativeError * 100, 0.000051);
      near(d.raw, 30 + 240 * (now.units % 1), 0.001);
      near(d.marker, 30 + 240 * (now.rounded - Math.floor(now.units)), 0.001);
      assert.equal(d.outcomes.length, 2);
      for (const [i, key] of ["restored", "relativeError"].entries()) {
        const [v, base, delta] = d.outcomes[i];
        displayed(v, now[key]);
        displayed(base, saved[key]);
        displayed(delta, now[key] - saved[key]);
      }
      await fits();
    }
    async function verifyStage(n, k, ref) {
      assert.equal(
        await one(".complete-stages [aria-current=step] span").innerText(),
        String(n),
      );
      const stageValues = (x) => {
        const r = expected(x);
        return [[g, 0], [r.scale * g], [r.restored, g], [1, r.relativeError]][
          n - 1
        ];
      };
      const current = stageValues(k),
        baseline = stageValues(ref);
      const values = current.flatMap((v, i) => [v, baseline[i]]);
      const measured = await one(".complete-player > .complete-table-scroll")
        .locator("tbody tr")
        .evaluateAll((rows) =>
          rows.flatMap((r) =>
            Array.from(r.querySelectorAll("td"), (c) =>
              Number(c.innerText),
            ).slice(0, 2),
          ),
        );
      assert.equal(measured.length, values.length);
      measured.forEach((v, i) => displayed(v, values[i]));
      // The two plots must agree on units and endpoints even for tiny values.
      const full = await chart
        .locator("svg rect")
        .evaluateAll((bars) =>
          bars.map((b) => Number(b.getAttribute("width"))),
        );
      const compact = await p
        .locator(".compact-bar > div span")
        .evaluateAll((bars) => bars.map((b) => parseFloat(b.style.width)));
      near(Math.max(...full), 416, 0.00001);
      near(Math.max(...compact), 100, 0.00001);
      for (const sizes of [full, compact]) {
        assert.equal(sizes.length, values.length);
        const max = Math.max(...sizes);
        assert.ok(max > 0);
        sizes.forEach((s, i) =>
          near(s / max, values[i] / Math.max(...values), 0.00001),
        );
      }
    }
    async function verifyExport(k, ref) {
      const [file] = await Promise.all([
        p.waitForEvent("download"),
        comparison(4),
      ]);
      const chunks = [];
      for await (const chunk of await file.createReadStream())
        chunks.push(chunk);
      const result = JSON.parse(Buffer.concat(chunks).toString());
      assert.equal(result.lessonId, "mixed-precision");
      assert.equal(result.parameters.p, k);
      assert.equal(result.referenceParameters.p, ref);
      for (const [key, v] of Object.entries(expected(k)))
        near(result.rounding[key], v, 1e-15);
    }

    await p.goto(new URL("#/lesson/gradient-clipping", root).href);
    await go(next);
    await p.waitForURL("**/lesson/mixed-precision");
    await ruler.waitFor();
    await go(".first-calculation summary");
    assert.match(await one(".first-calculation details p").innerText(), /43/);
    await go(".first-calculation nav button");
    await check(8, 8, false);
    await go(".amp-ruler summary");
    await go(".amp-pair button:last-child");
    await check(9, 8, true);
    await go(".amp-pair button:first-child");
    await check(8, 8, true);
    await slider.press("Home");
    for (let k = 0; k <= 12; k++) {
      if (k > 0) await slider.press("ArrowRight");
      await check(k, 8, true);
    }
    for (const k of [0, 2, 8, 12]) {
      await preset(k);
      await check(k, 8, true);
    }
    await preset(0);
    await comparison(1);
    await verifyExport(0, 0);
    await preset(8);
    await check(8, 0, true);
    for (const n of [1, 2, 4, 3]) {
      await stage(n);
      await verifyStage(n, 8, 0);
    }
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
    await slider.press("ArrowLeft");
    await verifyExport(7, 0);
    for (const action of ["edit", "return", "reload"]) {
      if (action === "return") {
        await go(".brand");
        await go(".finder-resume");
      } else if (action === "reload") await p.reload();
      await ruler.waitFor();
      await check(7, 0, true);
      await verifyStage(3, 7, 0);
      assert.equal(await position(), pos);
    }
    await comparison(2);
    await check(0, 0, true);
    await verifyStage(3, 0, 0);
    await comparison(3);
    await check(8, 8, false);
    await verifyStage(1, 8, 8);
    await stage(3);
    assert.equal(await position(), 0);
    const q = one(".exercise-card");
    await q.locator("label").filter({ hasText: "大致恢复为原 loss" }).click();
    await q.locator(".practice-button").first().click();
    assert.match(await q.innerText(), /答对了/);
    await go(next);
    await p.waitForURL("**/lesson/language-model-evaluation");
    await one("#animation").waitFor();
    await p.goBack();
    await one(".exercise-correct").waitFor();
    await ruler.waitFor();
    await check(8, 8, false);
    await verifyStage(3, 8, 8);
    assert.deepEqual(errors, []);
    console.log(
      "PASS",
      width,
      "19→20, all 13 scales, rounding marks, both plots, export, reference, resume, reset, quiz, 21 and back",
    );
    await p.close();
  }
} finally {
  await browser.close();
}
