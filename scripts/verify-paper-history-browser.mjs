// Optional. Run from either repository with Playwright on NODE_PATH.
// node scripts/verify-paper-history-browser.mjs [this-site-root] [other-site-root]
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
async function run(width, start, id) {
  const other = start === "ai" ? "bio" : "ai";
  const mask = id === "boundary";
  const field = mask ? "cut" : "similarity";
  const [initial, first, second, last] = mask ? [5, 7, 4, 8] : [55, 70, 40, 85];
  const sliderValue = (v) => String(mask ? v : v / 100);
  const display = (v) => mask ? v + " 列" : (v / 100).toFixed(2);
  const page = await browser.newPage({
    viewport: { width, height: width === 320 ? 690 : 850 },
    isMobile: width < 500,
    hasTouch: width < 500,
    reducedMotion: width === 390 ? "no-preference" : "reduce",
  });
  page.setDefaultTimeout(10000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  for (const site of ["ai", "bio"]) {
    if (root[site] === pages[site]) continue;
    await page.route(pages[site] + "**", (route) => route.fulfill({
      status: 302,
      headers: { location: route.request().url().replace(pages[site], root[site]) },
    }));
  }
  const one = (s) => page.locator(s).first();
  const click = (s) => one(s).click();
  const slider = one("#pl-slider");
  const setValue = async (v) => slider.evaluate((el, n) => {
    el.value = n;
    el.dispatchEvent(new Event("input", { bubbles: true }));
  }, sliderValue(v));
  let pass;
  const verify = async (site, value, reference = null) => {
    await page.waitForURL((u) => u.href.startsWith(root[site] + routes[site]), { waitUntil: "commit" });
    await slider.waitFor();
    await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r()))));
    assert.equal(await slider.inputValue(), sliderValue(value));
    assert.equal(await one("output").innerText(), display(value));
    assert.equal(await one(".pl-saved").isVisible(), reference !== null);
    if (reference !== null)
      assert.equal(await one(".pl-saved b").innerText(), "对照 " + display(reference));
    const link = await one(".pl-transfer").getAttribute("href");
    assert.equal(await one(".pl-bottom a:last-child").getAttribute("href"), link);
    assert.ok((await one(".pl-transfer").innerText()).includes(
      reference === null ? "不带对照" : "对照 " + display(reference)));
    for (const address of [page.url(), link]) {
      const query = params(address);
      assert.deepEqual([...query.keys()].sort(),
        ["case", field, "pass", ...(reference === null ? [] : ["ref"])].sort());
      assert.equal(query.get("case"), id);
      assert.equal(query.get(field), String(value));
      assert.equal(query.get("ref"), reference === null ? null : String(reference));
      pass ??= query.get("pass");
      assert.match(pass, /^[a-f0-9-]{36}$/);
      assert.equal(query.get("pass"), pass);
    }
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
  };
  const from = start === "ai"
    ? "from=clip&reading=atlas%3Dq%253Dprivate-test"
    : "from=sp08&q=private-test";
  await page.goto(root[start] + routes[start] + "case=" + id + "&" + field + "=" + initial + "&" + from);
  await verify(start, initial);
  const originalLength = await page.evaluate(() => history.length);
  await setValue(first);
  await click("[data-pin]");
  await click('[data-answer="0"]');
  await verify(start, first, first);
  assert.equal(await page.evaluate(() => history.length), originalLength);
  await page.reload();
  await verify(start, first, first);
  assert.equal(await one('[data-answer="0"]').getAttribute("aria-pressed"), "true");
  await click(".pl-transfer");
  await verify(other, first, first);
  await setValue(second);
  await click("[data-pin]");
  await setValue(last);
  await verify(other, last, second);
  await click(".pl-transfer");
  await verify(start, last, second);
  assert.match(await one(".pl-back").getAttribute("href"), /private-test/);
  await page.reload();
  await verify(start, last, second);
  await page.goBack({ waitUntil: "commit" });
  await verify(other, last, second);
  await page.goBack({ waitUntil: "commit" });
  await verify(start, first, first);
  await page.reload();
  await verify(start, first, first);
  await page.goForward({ waitUntil: "commit" });
  await verify(other, last, second);
  await click("[data-unpin]");
  await verify(other, last);
  await click(".pl-transfer");
  await verify(start, last, second);
  await click("[data-swap]");
  await verify(start, second, last);
  await click("[data-unpin]");
  await page.reload();
  await verify(start, second);
  assert.deepEqual(errors, []);
  await page.close();
  console.log("PASS", width, start, id, "numeric URL, pin, transfer, back, refresh, forward, swap");
}
try {
  for (const width of [320, 390, 1366]) {
    for (const id of ["boundary", "omiclip"]) {
      await Promise.all(["ai", "bio"].map((site) => run(width, site, id)));
    }
  }
} finally {
  await browser.close();
}
