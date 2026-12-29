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
    await p.goto(new URL("#/lesson/layer-normalization", root).href);
    await go(next);
    await one(".lr-timeline").waitFor();
    await go(".first-calculation summary");
    assert.match(
      await one(".first-calculation details p").innerText(),
      /2\.7.*2\.1/,
    );
    await go(".first-calculation nav button");
    await go(".lr-timeline summary");
    const near = (v, w) =>
      assert.ok(Math.abs(Number(v) - w) < 0.000051, v + " vs " + w);
    const rates = Array.from({ length: 11 }, (_, i) =>
      i < 2 ? i / 20 : Math.cos(((i - 2) * Math.PI) / 16) ** 2 / 10,
    );
    const single = (i) => 3 - rates[i] * 6;
    const continuous = (i) =>
      rates.slice(1, i + 1).reduce((a, r) => a - 6 * r, 3);
    const pick = (t) => go(".lr-scale button:nth-child(" + (t + 1) + ")");
    const stage = (n) => go(".complete-stages button:nth-child(" + n + ")");
    const check = async (t, ref, n) => {
      const data = await p.evaluate(() => {
        const first = (s) => document.querySelector(s);
        const text = (s) => first(s).innerText;
        const values = (s) =>
          Array.from(document.querySelectorAll(s), (el) => el.innerText);
        return {
          t: Number(first(".complete-controls input").value),
          selected: Number(text(".lr-scale [aria-pressed=true] b")),
          saved: Number(text(".lr-scale [data-reference=true] b")),
          count: parseInt(text(".lr-count [aria-pressed=true]")),
          open: first(".lr-timeline details").open,
          batches: text(".lr-count + p b"),
          results: values(".lr-results b"),
          outcomes: values(".outcome-row:not(:first-child) span:nth-child(2)"),
          heights: Array.from(
            document.querySelectorAll(".lr-scale button span"),
            (el) => parseFloat(el.style.height) / 1000,
          ),
        };
      });
      assert.equal(data.t, t);
      assert.equal(data.selected, t);
      assert.equal(data.saved, ref);
      assert.equal(data.count, n);
      assert.ok(data.open);
      assert.equal(data.batches, t + " × " + n + " = " + t * n + " 批");
      assert.equal(data.heights.length, rates.length);
      data.heights.forEach((r, i) => near(r, rates[i]));
      near(data.results[0], single(t));
      near(data.results[1], continuous(t));
      near(data.outcomes[0], rates[t]);
      near(data.outcomes[1], single(t));
      await fits();
    };
    async function verifyMarkers(t, ref) {
      const markers = await p
        .locator("[data-mark]")
        .evaluateAll((nodes) =>
          nodes.map((e) => [
            e.getAttribute("data-mark"),
            Number(e.getAttribute("cx")),
            Number(e.getAttribute("cy")),
          ]),
        );
      assert.equal(markers.length, 4);
      markers.forEach(([name, x, y], i) => {
        const pos = name === "current" ? t : ref;
        if (i < 2) {
          near(x, 4 + (292 * pos) / 10);
          near(y, 120 - rates[pos] * 1140);
        } else {
          near(x, 78 + (530 * pos) / 10);
          near(y, 280 - rates[pos] * 2100);
        }
      });
    }
    await check(5, 5, 4);
    await pick(2);
    await check(2, 5, 4);
    await go(".complete-comparison-controls button:first-child");
    await stage(2);
    for (let i = 0; i <= 10; i++) {
      await pick(i);
      await check(i, 2, 4);
      await verifyMarkers(i, 2);
    }
    await slider.press("Home");
    await check(0, 2, 4);
    await stage(4);
    const values = async () =>
      one(".complete-metrics, .complete-player > .complete-table-scroll")
        .locator("tbody tr")
        .evaluateAll((rows) =>
          rows.map((r) => Number(r.querySelector("td").textContent)),
        );
    assert.deepEqual(await values(), [3, 3]);
    await pick(6);
    for (const n of [1, 4, 2]) {
      await go(
        ".lr-count button:nth-child(" + ([1, 2, 4].indexOf(n) + 1) + ")",
      );
      await check(6, 2, n);
    }
    for (const [i, expected] of [
      [2, 4, 4],
      [0.05],
      [3, -0.3],
      [2.7, 2.4],
    ].entries()) {
      await stage(i + 1);
      assert.deepEqual(await values(), expected);
    }
    await stage(2);
    await go(".complete-player > .complete-snapshot button");
    await p.waitForFunction(() =>
      document.activeElement?.classList.contains("complete-plot-group"),
    );
    const pos = await one(".complete-chart-scroll").evaluate((e) => {
      e.scrollLeft = 143;
      return e.scrollLeft;
    });
    if (width < 500) assert.ok(pos > 70);
    await go(".complete-plot-group button");
    assert.ok(await slider.evaluate((e) => document.activeElement === e));
    await slider.press("ArrowRight");
    await check(7, 2, 2);
    await verifyMarkers(7, 2);
    assert.equal(
      await one(".complete-chart-scroll").evaluate((e) => e.scrollLeft),
      pos,
    );
    const [file] = await Promise.all([
      p.waitForEvent("download"),
      go(".complete-comparison-controls button:nth-child(4)"),
    ]);
    const chunks = [];
    for await (const chunk of await file.createReadStream()) chunks.push(chunk);
    const exported = JSON.parse(Buffer.concat(chunks).toString());
    assert.equal(exported.trajectory.batches, 14);
    near(exported.trajectory.after, continuous(7));
    await go(".brand");
    await go(".finder-resume");
    for (let i = 0; i < 2; i++) {
      if (i) await p.reload();
      await one(".lr-timeline").waitFor();
      await check(7, 2, 2);
      await verifyMarkers(7, 2);
      assert.equal(
        await one(".complete-chart-scroll").evaluate((e) => e.scrollLeft),
        pos,
      );
    }
    await go(".complete-comparison-controls button:nth-child(2)");
    await check(2, 2, 2);
    await go(".complete-comparison-controls button:nth-child(3)");
    assert.equal(
      await one(".lr-timeline details").evaluate((e) => e.open),
      false,
    );
    await go(".lr-timeline summary");
    await check(5, 5, 4);
    const q = one(".exercise-card");
    await q.locator("label").filter({ hasText: "1000 步" }).click();
    await q.locator(".practice-button").first().click();
    assert.match(await q.innerText(), /答对了/);
    await go(next);
    await p.waitForURL("**/lesson/gradient-clipping");
    await one("#animation").waitFor();
    await p.goBack();
    await one(".exercise-correct").waitFor();
    await one(".lr-timeline").waitFor();
    await check(5, 5, 4);
    assert.deepEqual(errors, []);
    console.log(
      "PASS",
      width,
      "17→18, 11 updates, three accumulation counts, single and continuous, charts, position, export, reset, quiz, 19 and back",
    );
    await p.close();
  }
} finally {
  await browser.close();
}
