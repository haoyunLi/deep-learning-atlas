// Run "node scripts/test-shape-debugger.mjs" for the math checks alone.
// Add a URL for browser verification. Playwright can be supplied via NODE_PATH.
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { createLoader } from "./lib/load-ts.mjs";
const load = createLoader();
const {
  shapeDefinitions,
  shapeDefinitionById,
  firstFieldIssue,
  firstShapeError,
} = load("src/studio/shapeMath.ts");
const { readDimensions, loadShapeSession } = load("src/studio/shapeSession.ts");
assert.ok(Number.isNaN(readDimensions({ P: "" }).P));
assert.equal(loadShapeSession().active, "attention");

let runs = 0;
for (const model of shapeDefinitions) {
  const verify = (values) => {
    const broken = model.makeError(values);
    assert.equal(firstFieldIssue(model, broken), undefined, model.id);
    assert.ok(firstShapeError(model, broken), model.id);
    for (const initial of [values, broken]) {
      const repaired = model.repair(initial);
      assert.equal(firstFieldIssue(model, repaired), undefined, model.id);
      assert.equal(firstShapeError(model, repaired), undefined, model.id);
      assert.deepEqual(model.repair(repaired), repaired, model.id);
    }
    runs++;
  };
  verify(model.defaults);
  for (const field of model.fields) {
    const bad = [
      undefined,
      Infinity,
      NaN,
      field.min - 1,
      field.max + 1,
      field.min + 0.5,
    ];
    if (field.step > 1) bad.push(field.min + 1);
    for (const value of bad) {
      const invalid = { ...model.defaults, [field.key]: value };
      assert.ok(firstShapeError(model, invalid));
      assert.ok(
        model
          .stages(invalid)
          .every((stage) => stage.error && stage.output === "暂停计算"),
      );
      verify(invalid);
    }
  }
  for (let mask = 0; mask < 2 ** model.fields.length; mask++) {
    verify(
      Object.fromEntries(
        model.fields.map(({ key, min, max }, i) => [
          key,
          mask & (1 << i) ? max : min,
        ]),
      ),
    );
  }
}
const attention = shapeDefinitionById.get("attention"),
  cnn = shapeDefinitionById.get("cnn"),
  gnn = shapeDefinitionById.get("gnn");
for (let D = 8; D <= 512; D += 8)
  for (let H = 1; H <= 32; H++) {
    const fixed = attention.repair({ ...attention.defaults, D, H });
    assert.equal(fixed.D, D);
    assert.equal(firstShapeError(attention, fixed), undefined);
    for (let h = 1; h <= 32; h++) {
      if (D % h === 0 && D / h <= 128)
        assert.ok(Math.abs(fixed.H - H) <= Math.abs(h - H));
    }
  }
assert.equal(cnn.stages({ ...cnn.defaults, S: 2 })[2].output, "[2,16,16,16]");
assert.equal(
  firstShapeError(gnn, { ...gnn.defaults, E: 0, maxIndex: 256 }),
  undefined,
);
console.log(
  "PASS",
  runs,
  "shape inputs, bounded Break/Repair and 2048 attention factor pairs",
);
if (!process.argv[2]) process.exit(0);

const home = new URL("#/studio/shapes", process.argv[2]).href;
const { chromium } = createRequire(import.meta.url)("playwright");
const browser = await chromium.launch({ channel: "chrome" });
async function verifyUI(width) {
  const page = await browser.newPage({
    viewport: { width, height: width === 320 ? 690 : 844 },
    isMobile: width < 600,
    hasTouch: width < 600,
    reducedMotion: "reduce",
  });
  page.setDefaultTimeout(9000);
  const errors = [];
  page.on("pageerror", (err) => errors.push(err.message));
  const input = (id) => page.locator("#shape-" + id);
  const select = (id) => page.locator("#shape-tab-" + id).click();
  const change = (id, value) => input(id).fill(String(value));
  const step = (i) => page.locator(".shape-pipeline button").nth(i);
  const action = page.locator(".shape-error-buttons button");
  const repair = () => action.last().click(),
    breakShape = () => action.first().click();
  async function aligned(valid = true) {
    assert.equal(
      await page.locator(".shape-alert.valid").count(),
      Number(valid),
    );
    assert.ok(
      await page.locator(".shape-field").evaluateAll((rows) =>
        rows.every((row) => {
          const box = row.querySelector("input[type=number]"),
            range = row.querySelector("input[type=range]");
          return (
            box.validity.valid &&
            (box.disabled || range?.valueAsNumber === box.valueAsNumber)
          );
        }),
      ),
    );
    assert.equal(
      await page.evaluate(() => document.documentElement.scrollWidth),
      width,
    );
    assert.equal(
      await page.locator(".shape-ledger [data-label=输出]:visible").count(),
      4,
    );
  }
  await page.goto(home);
  await change("attention-D", 512);
  await change("attention-H", 3);
  await aligned(false);
  await repair();
  await aligned();
  assert.equal(await input("attention-H").inputValue(), "4");
  assert.equal(await input("attention-Dh").inputValue(), "128");
  assert.match(await page.locator(".shape-alert").innerText(), /H 3 → 4/);
  for (const val of [0, 1.5, 17, ""]) {
    await change("attention-B", val);
    await page.locator(".shape-issue").waitFor();
    assert.ok(await action.first().isDisabled());
    assert.equal(await page.locator(".shape-alert.valid").count(), 0);
    assert.equal(
      await page.locator(".shape-ledger [data-label=输出]").first().innerText(),
      "暂停计算",
    );
    await repair();
    await aligned();
  }
  await change("attention-D", 510);
  await page.locator(".shape-issue").waitFor();
  await repair();
  await aligned();
  await step(2).click();
  await page
    .locator(".shape-field input[type=range]")
    .first()
    .press("ArrowRight");
  assert.equal(await input("attention-B").inputValue(), "3");
  await select("cnn");
  await breakShape();
  await aligned(false);
  assert.equal(await input("cnn-K").inputValue(), "11");
  await repair();
  await aligned();
  await change("cnn-P", "");
  await select("unet");
  await change("unet-H", 512);
  await breakShape();
  await aligned(false);
  await repair();
  await aligned();
  assert.equal(await input("unet-H").inputValue(), "512");
  await page.locator(".shape-ledger [role=row]").last().click();
  await page.reload();
  await input("unet-H").waitFor();
  assert.equal(await step(3).getAttribute("aria-current"), "step");
  assert.equal(await input("unet-H").inputValue(), "512");
  await select("cnn");
  assert.equal(await input("cnn-P").inputValue(), "");
  await page.locator(".shape-issue").waitFor();
  await page.locator(".shape-control-footer button").click();
  await aligned();
  await select("attention");
  assert.equal(await step(2).getAttribute("aria-current"), "step");
  assert.equal(await input("attention-B").inputValue(), "3");
  assert.equal(await input("attention-Dh").inputValue(), "128");
  await page.locator(".shape-playback button").first().click();
  await page
    .locator(".shape-pipeline li:last-child button[aria-current=step]")
    .waitFor();
  await page.locator(".shape-playback button").last().click();
  assert.equal(await step(0).getAttribute("aria-current"), "step");
  await page.locator(".shape-playback button").first().click();
  await page.locator("#shape-tab-attention").press("ArrowLeft");
  await change("rnn-T", 128);
  await breakShape();
  await aligned(false);
  await repair();
  await aligned();
  await select("gnn");
  await change("gnn-N", 256);
  await change("gnn-E", 0);
  assert.ok(await input("gnn-maxIndex").isDisabled());
  await breakShape();
  await aligned(false);
  await repair();
  await aligned();
  assert.equal(await input("gnn-maxIndex").inputValue(), "255");
  assert.deepEqual(errors, []);
  await page.close();
  console.log(
    "PASS shape UI, invalid drafts, keyboard, playback and model persistence at",
    width,
  );
}
try {
  for (const width of [320, 390, 1366]) await verifyUI(width);
} finally {
  await browser.close();
}
