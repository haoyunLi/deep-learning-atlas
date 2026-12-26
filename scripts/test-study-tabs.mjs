// Serve the build, then run node scripts/test-study-tabs.mjs http://127.0.0.1:4173/
// Uses an isolated Chrome profile. Playwright may be provided via NODE_PATH.
import assert from "node:assert/strict";
import { createRequire } from "node:module";

const { chromium } = createRequire(import.meta.url)("playwright");
const home = new URL(process.argv[2]);
const browser = await chromium.launch({ channel: "chrome" });
try {
  for (const width of [1280, 390]) {
    const context = await browser.newContext({
      viewport: { width, height: 844 },
      isMobile: width < 500,
      hasTouch: width < 500,
    });
    context.setDefaultTimeout(10000);
    const a = await context.newPage();
    const b = await context.newPage();
    const progress = () =>
      a.evaluate(() => JSON.parse(localStorage.getItem("dla-study-v1")));
    async function answer(page) {
      const question = page.locator(".exercise-card").first();
      await question.locator("input").first().check();
      await question.locator(".practice-button").click();
      await question.locator(".exercise-feedback").waitFor();
    }

    await a.goto(new URL("#/lesson/knn?exercise=1", home).href);
    await a.locator(".detail-main .mark-button").waitFor();
    // The mix page has no study subscribers. Tab A misses B's storage events.
    await a.evaluate(() => {
      location.hash = "#/mix";
    });
    await a.locator(".mix-page").waitFor();
    await b.goto(new URL("#/lesson/attention?exercise=1", home).href);
    await b.locator(".detail-main .mark-button").click();
    await answer(b);
    const saved = (await progress()).attempts["attention-mechanism"];
    assert.ok(saved);

    await a.goBack();
    await a.locator(".detail-main .mark-button").click();
    await answer(a);
    const result = await progress();
    assert.deepEqual(result.completed.sort(), ["attention", "knn"]);
    assert.deepEqual(result.attempts["attention-mechanism"], saved);
    assert.ok(result.attempts["knn-mechanism"]);
    assert.equal(result.lastLesson, "knn");

    await b.reload();
    await b.locator(".detail-main .mark-button.done").waitFor();
    await b.locator(".exercise-feedback").waitFor();
    await b.locator(".detail-main .mark-button").click();
    await a.waitForFunction(() => {
      const state = JSON.parse(localStorage.getItem("dla-study-v1"));
      return state.completed.length === 1;
    });
    assert.deepEqual((await progress()).completed, ["knn"]);
    await context.close();
    console.log("PASS: cross-tab course progress and attempts at", width);
  }
} finally {
  await browser.close();
}
