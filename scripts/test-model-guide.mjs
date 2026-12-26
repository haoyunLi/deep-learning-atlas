// Serve a build and run NODE_PATH=<playwright_modules> node scripts/test-model-guide.mjs <site-url>.
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { createLoader } from "./lib/load-ts.mjs";
const { guideTasks } = createLoader()("src/data/modelGuide.ts");
const { chromium } = createRequire(import.meta.url)("playwright");
const url = new URL("#/guide", process.argv[2]).href;
const browser = await chromium.launch({ channel: "chrome" });

async function walk(width) {
  const height = width === 320 ? 690 : 850;
  const page = await browser.newPage({
    viewport: { width, height },
    isMobile: width < 600,
    hasTouch: width < 600,
    locale: "zh-CN",
    reducedMotion: width === 320 ? "reduce" : "no-preference",
  });
  page.setDefaultTimeout(12000);
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  const task = (id) => page.locator("#guide-task-" + id);
  const condition = (id) =>
    page.locator('.guidance-context-options input[value="' + id + '"]');
  const checkGuide = async (id, context) => {
    await task(id).waitFor();
    assert.equal(await task(id).getAttribute("aria-pressed"), "true");
    assert.ok(await condition(context).isChecked());
    assert.equal(
      await page.evaluate(() => document.documentElement.scrollWidth),
      width,
    );
  };
  const checkAnchor = async (id) => {
    const spot = page.locator("#guide-at-" + id);
    await spot.waitFor();
    await page.waitForFunction(
      (id) => document.activeElement?.id === "guide-at-" + id,
      id,
    );
    const box = await spot.boundingBox();
    assert.ok(
      box.y >= -1 && box.y < height,
      id + " must be visible after return",
    );
  };

  await page.goto(url);
  let checked = 0;
  for (const t of guideTasks) {
    await task(t.id).click();
    for (const c of t.contexts) {
      const radio = condition(c.id);
      if (!(await radio.isChecked())) await radio.check();
      await checkGuide(t.id, c.id);
      const baseline = page.locator(".guidance-baseline");
      const box = await baseline.boundingBox();
      assert.ok(
        box.y >= 0 && box.y + box.height <= height + 1,
        t.id + ": visible baseline",
      );
      assert.equal(await baseline.locator("p").innerText(), c.baseline);
      const pair = await page
        .locator(".guide-comparison > a")
        .getAttribute("href");
      const args = new URLSearchParams(pair.split("?")[1]);
      assert.equal(args.get("a"), c.recommendationIds[0]);
      assert.equal(args.get("b"), c.recommendationIds[1]);
      const guide = new URLSearchParams(args.get("guide"));
      assert.equal(guide.get("task"), t.id);
      assert.equal(guide.get("context"), c.id);
      assert.equal(
        await page.locator(".guidance-course-link").count(),
        c.recommendationIds.length,
      );
      checked++;
    }
  }

  await page.locator(".guide-task-tools button").click();
  assert.equal(
    await page.evaluate(() => document.activeElement.id),
    "guide-task-adaptive-systems",
  );
  await task("graph").click();
  await checkGuide("graph", "growing");
  await page.reload();
  await checkGuide("graph", "growing");
  const card = page.locator("#guide-at-graphsage .guidance-course-link");
  await card.click();
  await page.locator(".detail-main").waitFor();
  await page.goBack();
  await checkGuide("graph", "growing");
  await checkAnchor("graphsage");
  await card.click();
  const toSource = page
    .locator(".lesson-search-return:visible, .detail-left .back-link:visible")
    .first();
  await toSource.click();
  await checkAnchor("graphsage");
  await checkGuide("graph", "growing");
  await page.locator(".guidance-guide-actions button").click();
  assert.ok(
    (await page.locator("#guidance-task-result").boundingBox()).y < 100,
  );
  await page.locator(".guide-comparison > a").click();
  const pair = page.locator(".comparison-pickers select");
  const backFromPair = page.locator(".compare-page .utility-heading > a");
  await pair.first().waitFor();
  assert.deepEqual(await pair.evaluateAll((a) => a.map((x) => x.value)), [
    "neural-networks",
    "graphsage",
  ]);
  await backFromPair.click();
  await checkAnchor("compare");
  await checkGuide("graph", "growing");
  await condition("fixed").check();
  await page.locator(".guide-comparison summary").click();
  await page.locator(".guide-comparison details a").last().click();
  await pair.first().waitFor();
  assert.deepEqual(await pair.evaluateAll((a) => a.map((x) => x.value)), [
    "gcn",
    "gat",
  ]);
  await backFromPair.click();
  await checkAnchor("alternate");
  assert.ok(
    await page.locator(".guide-comparison details a").last().isVisible(),
  );
  await checkGuide("graph", "fixed");
  await page.locator(".guidance-guide-actions a").last().click();
  const search = page.locator("#guidance-term-search");
  await search.fill("GQA");
  await page.locator(".guidance-term .guidance-lesson-links a").first().click();
  await toSource.click();
  await search.waitFor();
  assert.equal(await search.inputValue(), "GQA");
  await page.locator(".guidance-heading a").first().click();
  await checkAnchor("glossary");
  await checkGuide("graph", "fixed");
  await page.goto(url + "?task=bad&context=bad&at=bad");
  await checkGuide("tabular", "classification");
  assert.deepEqual(errors, []);
  await page.close();
  console.log(
    "PASS",
    width,
    checked,
    "guide contexts, pair choices, Back, course, comparison, glossary, and nested returns",
  );
}
try {
  for (const width of [320, 390, 1366]) await walk(width);
} finally {
  await browser.close();
}
