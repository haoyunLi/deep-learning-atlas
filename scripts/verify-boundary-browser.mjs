// Optional. Run from either repository with Playwright on NODE_PATH.
// node scripts/verify-boundary-browser.mjs [this-site-root] [other-site-root]
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
const pages = {
  ai: "https://haoyunli.github.io/deep-learning-atlas/",
  bio: "https://haoyunli.github.io/intro-to-bio-for-computational-biology/",
};
const inBio = existsSync(new URL("../textbook.html", import.meta.url));
const root = {
  ai: process.argv[inBio ? 3 : 2] || "http://127.0.0.1:5289/",
  bio: process.argv[inBio ? 2 : 3] || "http://127.0.0.1:5277/",
};
for (const site of ["ai", "bio"]) {
  const u = new URL(root[site]);
  assert.ok(!u.search && !u.hash, "Supply a site root, without a query or fragment");
  if (!u.pathname.endsWith("/")) u.pathname += "/";
  root[site] = u.href;
}
const browser = await chromium.launch({
  channel: "chrome",
  ignoreDefaultArgs: ["--disable-back-forward-cache"],
});
const routes = { ai: "#/papers?", bio: "paper-lab.html?" };
const params = (url) => new URLSearchParams(url.split("?")[1]);
async function roundTrip(width, start) {
  const other = start === "ai" ? "bio" : "ai";
  const page = await browser.newPage({
    viewport: { width, height: width === 320 ? 690 : 850 },
    locale: "zh-CN",
    isMobile: width < 500,
    hasTouch: width < 500,
    reducedMotion: width === 390 ? "no-preference" : "reduce",
  });
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.setDefaultTimeout(18000);
  for (const site of ["ai", "bio"]) {
    if (root[site] === pages[site]) continue;
    // Local only. Use a document redirect, retaining the browser's hash,
    // search parameters and separate per-origin sessionStorage.
    await page.route(pages[site] + "**", (route) =>
      route.fulfill({
        status: 302,
        headers: { location: route.request().url().replace(pages[site], root[site]) },
      }),
    );
  }
  const one = (selector) => page.locator(selector).first();
  const click = (selector) => one(selector).click();
  const href = (selector) => one(selector).evaluate((anchor) => anchor.href);
  const fit = async () => {
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
  };
  const onscreen = (selector) => page.waitForFunction((s) => {
    const box = document.querySelector(s)?.getBoundingClientRect();
    return box && box.top >= 0 && box.top < innerHeight - 24;
  }, selector);
  const slider = one("#pl-slider");
  const ready = async (site) => {
    await page.waitForURL((u) => u.href.startsWith(root[site] + routes[site]));
    await one('.pl-tabs a[aria-current][href*="case=boundary"]').waitFor();
    await slider.waitFor();
    assert.equal(params(page.url()).get("case"), "boundary");
    assert.deepEqual(await slider.evaluate((s) => [+s.min, +s.max, +s.step]), [3, 9, 1]);
    await fit();
  };
  const verify = async (site, cut) => {
    assert.equal(await slider.inputValue(), String(cut));
    const readings = await page.locator(".pl-metrics dd:not(.pl-before)").allInnerTexts();
    if (site === "ai") {
      // Intersection over union of the two masks, independently computed.
      const iou = (overlap, union) => ((100 * overlap) / union).toFixed(2) + "%";
      const left = iou(Math.min(cut, 6), Math.max(cut, 6));
      const right = iou(Math.min(12 - cut, 6), Math.max(12 - cut, 6));
      assert.deepEqual(readings.slice(0, 2), [left, right], "AI IoU at column " + cut);
    } else {
      const counts = readings.slice(0, 2).map(Number);
      assert.deepEqual(counts, cut === 5 ? [3, 9] : [8, 4], "Bio G at column " + cut);
      assert.equal(counts[0] + counts[1], 12);
    }
    await fit();
  };
  const change = async (site, cut) => {
    await slider.press("Home");
    for (let i = 3; i < cut; i++) await slider.press("ArrowRight");
    await verify(site, cut);
  };
  let passage;
  const transfer = async (to, cut) => {
    const link = await href(".pl-transfer");
    assert.ok(link.startsWith(pages[to] + routes[to]), link);
    const query = params(link);
    assert.deepEqual([...query.keys()].sort(), ["case", "cut", "pass"]);
    assert.equal(query.get("case"), "boundary");
    assert.equal(query.get("cut"), String(cut));
    assert.match(query.get("pass"), /^[a-f0-9-]{36}$/);
    passage ??= query.get("pass");
    assert.equal(query.get("pass"), passage);
    await click(".pl-transfer");
    await ready(to);
    await verify(to, cut);
  };
  const ai = start === "ai";
  const query = ai ? "Cyto R-CNN" : "CSGO";
  const action = ai ? ".finder-try" : ".path-try";
  await page.goto(root[start]);
  await one(ai ? ".lesson-finder input" : "#path-search").fill(query);
  const lesson = await href(ai ? ".finder-match a" : "#path-results .path-best a");
  const from = ai ? new URL(lesson).hash.split("?")[0].split("/").pop() : "sp03";
  if (ai) assert.ok(lesson.startsWith(root.ai + "#/lesson/"));
  else assert.equal(new URL(lesson).hash, "#sp03");
  const route = params(await href(action));
  assert.equal(route.get("case"), "boundary", query);
  assert.equal(route.get("from"), from);
  await click(action);
  await ready(start);
  await change(start, 5);
  await transfer(other, 5);
  await change(other, 7);
  await transfer(start, 7);
  await click(".pl-back");
  if (ai) {
    await onscreen("#paper-opener");
    assert.equal(new URL(page.url()).hash.split("?")[0], "#/lesson/" + from);
    await click(".paper-continue");
    await one(".search-field input").waitFor();
    assert.equal(await one(".search-field input").inputValue(), query);
    await one('.lesson-row-main[href*="/lesson/' + from + '"]').waitFor();
  } else {
    await onscreen("#chapter-paper-link");
    assert.equal(new URL(page.url()).hash, "#sp03");
    if (width < 500) await click("#toc-toggle");
    assert.equal(await one("#chapter-search").inputValue(), query);
    assert.equal(await one("#book-toc .toc-hits b").innerText(), "SP03");
  }
  await fit();
  assert.deepEqual(errors, []);
  await page.close();
  console.log("PASS ·", width, start, "→", other, "→", start, "· mask IoU, G counts, lesson and query");
}
try {
  for (const width of [320, 390, 1366]) {
    await roundTrip(width, "ai");
    await roundTrip(width, "bio");
  }
} finally {
  await browser.close();
}
