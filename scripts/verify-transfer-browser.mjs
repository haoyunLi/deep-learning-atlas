import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { createLoader } from "./lib/load-ts.mjs";
const { chromium } = createRequire(import.meta.url)("playwright");
const load = createLoader();
const { deal, topics, itemFor } = load("src/lib/transfer.ts");
for (const topic in topics) {
  for (let i = 0; i < 100; i++) {
    const row = deal(topic).cards;
    assert.equal(row.length, 5, topic);
    assert.equal(new Set(row.map((c) => c.id)).size, 5);
    const areas = new Set(row.map((c) => itemFor(c.id).topic));
    if (topic === "mixed") assert.equal(areas.size, 5);
    else assert.deepEqual([...areas], [topic]);
  }
}
const root = new URL(process.argv[2]);
const browser = await chromium.launch({ channel: "chrome" });
try {
  for (const width of [320, 390, 820, 1366]) {
    const page = await browser.newPage({
      viewport: { width, height: width === 320 ? 690 : 850 },
      isMobile: width < 600,
      hasTouch: width < 600,
      reducedMotion: "reduce",
      locale: "zh-CN",
    });
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.setDefaultTimeout(14000);
    const el = (s) => page.locator(s);
    const hash = (path) => page.goto(new URL("#/" + path, root).href);
    const getId = () =>
      el("[data-transfer-id]").getAttribute("data-transfer-id");
    const checkWidth = async () =>
      assert.ok(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      );
    const answer = async (right) => {
      const problem = itemFor(await getId()).problem;
      const button = el(".transfer-options button").nth(
        (problem.answer + (right ? 0 : 1)) % 3,
      );
      await button.click();
      assert.equal(
        await button.getAttribute("data-state"),
        right ? "correct" : "wrong",
      );
      assert.equal(await el(".transfer-feedback li").count(), 2);
      await checkWidth();
    };
    const saved = () =>
      page.evaluate(() => [
        localStorage.getItem("dla-study-v1"),
        sessionStorage.getItem("dla-reading-v1"),
      ]);
    await hash("lesson/attention?section=usage");
    await el("#usage").waitFor();
    await page.waitForFunction(
      () =>
        JSON.parse(localStorage.getItem("dla-study-v1") || "null")
          ?.lastLesson === "attention",
    );
    const before = await saved();
    if (width === 390)
      await page.evaluate(() =>
        sessionStorage.setItem("dla-transfer-v1:mixed", '{"cards":false}'),
      );
    await hash("review");
    await el(".review-transfer").click();
    const first = await getId();
    assert.ok((await el(".transfer-top select").inputValue()) === "mixed");
    await answer(false);
    await page.reload();
    assert.equal(await getId(), first);
    await el(".transfer-feedback a").click();
    await el(".lesson-context-back").click();
    assert.equal(await getId(), first);
    await el(".transfer-feedback").waitFor();
    for (const topic of Object.keys(topics).filter((t) => t !== "mixed")) {
      await el(".transfer-top select").selectOption(topic);
      assert.equal(itemFor(await getId()).topic, topic);
      await checkWidth();
    }
    await el(".transfer-top select").selectOption("mixed");
    assert.equal(await getId(), first);
    await el(".transfer-feedback button").click();
    for (let i = 1; i < 5; i++) {
      await answer(true);
      await el(".transfer-feedback button").click();
    }
    await el(".transfer-report").waitFor();
    assert.match(await el(".transfer-round h2").innerText(), /4\s*\/\s*5/);
    await el(".transfer-report summary").last().click();
    await el(".transfer-report a:visible").click();
    await el(".lesson-context-back").waitFor();
    await page.goBack();
    await el(".transfer-report details[open]").waitFor();
    assert.equal(
      await el(".transfer-report details").last().getAttribute("open"),
      "",
    );
    await el(".transfer-actions button").first().click();
    assert.equal(await getId(), first);
    assert.equal(await el(".transfer-options button:disabled").count(), 0);
    await answer(true);
    await el(".transfer-feedback button").click();
    await el(".transfer-report").waitFor();
    assert.match(await el(".transfer-round h2").innerText(), /1\s*\/\s*1/);
    await el(".transfer-actions button").click();
    assert.equal(await el(".transfer-progress [role=listitem]").count(), 5);
    assert.deepEqual(await saved(), before);
    assert.deepEqual(errors, []);
    await page.close();
    console.log(
      "PASS",
      width,
      "pick topic, restore, read rationale, repeat misses, leave course progress intact",
    );
  }
  const page = await browser.newPage({ viewport: { width: 320, height: 690 } });
  await page.addInitScript(() => {
    Object.defineProperty(window, "sessionStorage", {
      get() {
        throw Error("denied");
      },
    });
  });
  await page.goto(new URL("#/transfer?topic=agents", root).href);
  await page.locator(".transfer-options button").first().click();
  await page.locator(".transfer-feedback").waitFor();
  assert.match(await page.locator(".transfer-intro").innerText(), /存储受限/);
  await page.close();
} finally {
  await browser.close();
}
