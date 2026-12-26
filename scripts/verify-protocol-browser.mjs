// NODE_PATH=<playwright_modules> node scripts/verify-protocol-browser.mjs <site-url>
import { createRequire } from "node:module";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
const { chromium } = createRequire(import.meta.url)("playwright");
const root = new URL(
  "#/practice?tab=research&research=spatial",
  process.argv[2],
).href;
const key = "atlas-research-protocol-v1";
const browser = await chromium.launch({ channel: "chrome" });
const field = (page, id) => page.locator("#protocol-" + id);
async function open(page) {
  await page.goto(root);
  const summary = page.locator(".research-protocol > summary");
  await summary.waitFor();
  if (!(await page.locator(".research-protocol").evaluate((x) => x.open)))
    await summary.click();
}
async function expectValue(page, id, text) {
  await page.waitForFunction(
    ([id, text]) => document.getElementById("protocol-" + id)?.value === text,
    [id, text],
  );
}
async function persisted(page, id, value) {
  await page.waitForFunction(
    ([key, id, value]) => {
      const [path, field] = id.split("-");
      return (
        JSON.parse(localStorage.getItem(key) || "{}")?.[path]?.[field] === value
      );
    },
    [key, id, value],
  );
}
async function exported(page) {
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page.locator(".research-protocol a[download]").click(),
  ]);
  assert.equal(download.suggestedFilename(), "spatial-experiment-protocol.md");
  return readFile(await download.path(), "utf8");
}
async function walk(width) {
  const context = await browser.newContext({
    viewport: { width, height: width === 320 ? 690 : 844 },
    hasTouch: width < 600,
    isMobile: width < 600,
    reducedMotion: "reduce",
  });
  context.setDefaultTimeout(10000);
  const a = await context.newPage(),
    b = await context.newPage();
  const errors = [];
  for (const page of [a, b])
    page.on("pageerror", (e) => errors.push(e.message));
  const legacy = {
    spatial: { unit: "existing draft", target: "" },
    pathway: { unit: "other path" },
  };
  await a.goto(root);
  await a.evaluate(
    ([key, legacy]) => localStorage.setItem(key, JSON.stringify(legacy)),
    [key, legacy],
  );
  await a.reload();
  await open(a);
  await open(b);
  await expectValue(a, "spatial-unit", "existing draft");
  await expectValue(b, "spatial-target", "");
  assert.deepEqual(
    await a.evaluate((k) => JSON.parse(localStorage.getItem(k)), key),
    legacy,
    "Mounting cannot write a stale draft",
  );
  const unit = field(a, "spatial-unit"),
    metric = field(b, "spatial-metric");
  await Promise.all([
    unit.fill("A · independent unit"),
    metric.fill("B · 0.81"),
  ]);
  await persisted(a, "spatial-unit", "A · independent unit");
  await persisted(b, "spatial-metric", "B · 0.81");
  await expectValue(b, "spatial-unit", "A · independent unit");
  await expectValue(a, "spatial-metric", "B · 0.81");
  await persisted(a, "pathway-unit", "other path");
  // Leave the same field in editing focus in B. A's change must be surfaced
  // without replacing the text B is still working on.
  const baseline = "spatial-baseline",
    local = field(b, baseline);
  await local.fill("B · baseline");
  await persisted(b, baseline, "B · baseline");
  await expectValue(a, baseline, "B · baseline");
  await field(a, baseline).fill("A · newer");
  const conflict = b.locator("#protocol-spatial-baseline-conflict");
  await conflict.waitFor();
  assert.equal(await local.inputValue(), "B · baseline");
  await conflict.locator("summary").click();
  assert.ok((await conflict.innerText()).includes("A · newer"));
  await local.fill("B · edited during conflict");
  await metric.fill("B · separate change");
  await persisted(a, "spatial-metric", "B · separate change");
  await persisted(a, baseline, "A · newer");
  assert.ok(
    await b.getByRole("button", { name: "恢复这条路径的起点" }).isDisabled(),
  );
  await conflict.getByText("保留我的版本").click();
  await persisted(a, baseline, "B · edited during conflict");
  const second = a.locator("#protocol-spatial-baseline-conflict");
  await second.waitFor();
  await second.getByText("采用另一版").click();
  await expectValue(a, baseline, "B · edited during conflict");
  const doc = await exported(a);
  for (const s of [
    "A · independent unit",
    "B · separate change",
    "B · edited during conflict",
    "## Sources",
    "Learning worksheet",
  ])
    assert.ok(doc.includes(s), s);
  await a.getByRole("button", { name: "恢复这条路径的起点" }).click();
  await a.getByRole("button", { name: "撤销重置" }).waitFor();
  assert.notEqual(await unit.inputValue(), "A · independent unit");
  await a.getByRole("button", { name: "撤销重置" }).click();
  await expectValue(a, "spatial-unit", "A · independent unit");
  await persisted(a, "spatial-unit", "A · independent unit");
  await a.reload();
  await open(a);
  assert.equal(await exported(a), doc);
  await a.locator(".research-path-selector button").nth(1).click();
  await expectValue(a, "pathway-unit", "other path");
  await field(a, "pathway-unit").fill("pathway updated");
  await persisted(b, "pathway-unit", "pathway updated");
  await persisted(b, "spatial-unit", "A · independent unit");
  assert.ok(
    await a
      .locator(".research-protocol")
      .evaluate((e) => e.scrollWidth <= e.clientWidth + 1),
  );
  // Force the last edit to be waiting for a Web Lock when the tab reloads.
  await a.evaluate(
    (k) =>
      new Promise((resolve) => {
        navigator.locks.request(
          k,
          () =>
            new Promise((unlock) => {
              window.unlockTest = unlock;
              resolve();
            }),
        );
      }),
    key,
  );
  await field(b, "spatial-split").fill("latest edit before reload");
  await b.reload();
  await a.evaluate(() => window.unlockTest());
  await expectValue(b, "spatial-split", "latest edit before reload");
  await persisted(a, "pathway-unit", "pathway updated");
  assert.deepEqual(errors, []);
  await context.close();
  console.log(
    "PASS",
    width,
    "legacy, two-tab merge, focused conflict, both resolutions, Markdown, reset and undo",
  );
}
try {
  for (const width of [320, 390, 1366]) await walk(width);
  const denied = await browser.newPage({
    viewport: { width: 390, height: 844 },
  });
  denied.setDefaultTimeout(10000);
  await denied.addInitScript(() =>
    Object.defineProperty(window, "localStorage", {
      get() {
        throw new DOMException("Denied", "SecurityError");
      },
    }),
  );
  await open(denied);
  await field(denied, "spatial-unit").fill("temporary only");
  assert.match(
    await denied.locator(".research-protocol [role=status]").innerText(),
    /浏览器存储不可用/,
  );
  await denied.getByRole("button", { name: "恢复这条路径的起点" }).click();
  await denied.getByRole("button", { name: "撤销重置" }).click();
  assert.ok((await exported(denied)).includes("temporary only"));
  console.log("PASS denied storage, in-memory undo and Markdown");

  const quota = await browser.newPage();
  quota.setDefaultTimeout(10000);
  await quota.addInitScript((key) => {
    localStorage.setItem(
      key,
      JSON.stringify({ spatial: { unit: "a".repeat(1999) + "🧩" } }),
    );
    const original = Storage.prototype.setItem;
    Storage.prototype.setItem = function (name, value) {
      if (name === key)
        throw new DOMException("No space", "QuotaExceededError");
      return original.call(this, name, value);
    };
  }, key);
  await open(quota);
  await field(quota, "spatial-target").fill("kept despite quota");
  await quota
    .locator(".research-protocol [role=status]")
    .filter({ hasText: "浏览器存储不可用" })
    .waitFor();
  await quota.evaluate(() =>
    window.dispatchEvent(
      new PageTransitionEvent("pageshow", { persisted: true }),
    ),
  );
  assert.match(
    await quota.locator(".research-protocol [role=status]").innerText(),
    /浏览器存储不可用/,
  );
  assert.ok((await exported(quota)).includes("kept despite quota"));
  console.log(
    "PASS failed writes remain visible and truncated Unicode can be exported",
  );
} finally {
  await browser.close();
}
