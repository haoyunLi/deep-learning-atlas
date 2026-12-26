// Serve a build, then run NODE_PATH=<playwright_modules> node scripts/test-review-practice.mjs <site-url>.
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { createLoader } from "./lib/load-ts.mjs";

const load = createLoader();
const { exercises } = load("src/data/exercises.ts");
const { exerciseVariations } = load("src/data/exerciseVariations.ts");
const { questionSignature } = load("src/lib/studyState.ts");
const { reviewQueue } = load("src/lib/reviewPractice.ts");
const questions = Object.values(exercises).flat();

for (const [id, problem] of Object.entries(exerciseVariations)) {
  assert.ok(
    questions.some((q) => q.id === id),
    "orphan transfer check " + id,
  );
  assert.equal(new Set(problem.options).size, 3);
  assert.ok(problem.options[problem.answer]);
  assert.equal(problem.steps.length, 2);
  assert.ok(problem.steps.every((step) => step.trim().length > 5));
}

const attempts = Object.fromEntries(
  questions.map((exercise, index) => [
    exercise.id,
    {
      signature: questionSignature(exercise),
      selected: (exercise.answer + 1) % exercise.options.length,
      correct: true, // Deliberately incorrect. Do not trust the legacy flag.
      updatedAt: index,
    },
  ]),
);
const all = reviewQueue(attempts);
assert.equal(all.wrong.length, questions.length);
assert.equal(all.wrong[0].exercise.id, questions.at(-1).id);
assert.equal(
  reviewQueue({
    ...attempts,
    [questions[0].id]: { ...attempts[questions[0].id], signature: "stale" },
  }).answered,
  questions.length - 1,
);
console.log(
  "PASS exercise links, stale answers, recency,",
  Object.keys(exerciseVariations).length,
  "transfer checks",
);

const { chromium } = createRequire(import.meta.url)("playwright");
const home = new URL(process.argv[2]);
const browser = await chromium.launch({ channel: "chrome" });
async function verify(width) {
  const page = await browser.newPage({
    viewport: { width, height: width === 320 ? 690 : 844 },
    hasTouch: width < 600,
    isMobile: width < 600,
    reducedMotion: "reduce",
  });
  page.setDefaultTimeout(10000);
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  const card = (id) => page.locator("#question-" + id);
  const progress = () =>
    page.evaluate(
      () => JSON.parse(localStorage.getItem("dla-study-v1")).attempts,
    );
  const noOverflow = async () =>
    assert.equal(
      await page.evaluate(() => document.documentElement.scrollWidth),
      width,
    );
  const check = async (id, right = false) => {
    const exercise = questions.find((q) => q.id === id);
    const choice = right
      ? exercise.answer
      : (exercise.answer + 1) % exercise.options.length;
    const active = card(id);
    await active.locator(".exercise-options label").nth(choice).click();
    await active.locator(".practice-button").click();
    await active
      .locator(`.exercise-feedback[data-result="${right ? "right" : "wrong"}"]`)
      .waitFor();
  };
  const closed = async (id) => {
    const active = card(id);
    await active.locator("input:enabled").first().waitFor();
    assert.equal(
      await active
        .locator(
          ".exercise-feedback,.exercise-correct,.exercise-source,.exercise-variation",
        )
        .count(),
      0,
    );
    assert.equal(await active.locator("input:checked").count(), 0);
    assert.ok(await active.locator(".practice-button").isDisabled());
  };
  const first = "attention-mechanism",
    second = "attention-decision",
    other = "bio-gat-attention-mechanism";
  await page.goto(new URL("#/lesson/attention?exercise=1", home).href);
  await closed(first);
  const q = card(first);
  await q.locator(".exercise-reason summary").click();
  await q.locator("textarea").fill("先想一步");
  await q.locator("textarea").fill("");
  assert.ok(await q.locator("textarea").isVisible());
  await q.locator("textarea").fill("我的推理");
  await q.locator(".exercise-options label").first().click();
  await page.reload();
  await q.locator("textarea").waitFor();
  assert.equal(await q.locator("textarea").inputValue(), "我的推理");
  assert.equal(await q.locator("input:checked").count(), 1);
  assert.deepEqual(await progress(), {});
  await check(first);
  assert.match(await q.locator(".exercise-thought").innerText(), /我的推理/);
  await q.locator(".exercise-source summary").click();
  assert.match(await q.locator(".exercise-source code").innerText(), /softmax/);
  const before = await progress();
  const variation = q.locator(".exercise-variation");
  await variation.locator("summary").click();
  assert.equal(await variation.locator("ol").count(), 0);
  await variation.locator("button").first().click();
  assert.equal(await variation.locator("li").count(), 2);
  await variation.locator("[role=status] button").click();
  assert.equal(await variation.locator("ol").count(), 0);
  await variation
    .locator("button")
    .nth(exerciseVariations[first].answer)
    .click();
  assert.match(await variation.locator("[role=status]").innerText(), /答对了/);
  assert.deepEqual(await progress(), before);
  await noOverflow();
  await q.locator(".review-why").click();
  await page.locator("#mechanics .section-retry").click();
  await closed(first);
  assert.equal(await q.locator("textarea").inputValue(), "");
  assert.deepEqual(await progress(), before);
  await check(first);
  await check(second);
  await card(second).locator(".review-why").click();
  await page.locator("#pitfalls .section-retry").click();
  await closed(second);
  await check(second);
  await page.goto(new URL("#/lesson/bio-gat-attention?exercise=1", home).href);
  await check(other);
  await card(other).locator(".review-back").click();
  const list = page.locator(".retry-link");
  await list.first().waitFor();
  assert.equal(await list.count(), 3);
  await noOverflow();
  await page.locator(".review-filters button").nth(1).click();
  assert.equal(await list.count(), 2);
  assert.match(await list.first().getAttribute("href"), /bio-gat-attention/);
  await list.first().click();
  await closed(other);
  await check(other);
  await page.reload();
  await card(other).locator(".exercise-feedback").waitFor();
  await card(other).locator(".review-back").click();
  await list.first().waitFor();
  assert.equal(await list.count(), 2);
  await list.first().click();
  await closed(other);
  await check(other, true);
  const next = card(other).locator(".review-next");
  assert.match(
    await next.getAttribute("href"),
    /lesson\/attention\?exercise=1&retry=mechanism/,
  );
  await next.click();
  await closed(first);
  await check(first, true);
  await q.locator(".review-cleared").waitFor();
  await q.locator(".review-back").click();
  await page.locator(".review-count button").click();
  assert.equal(await list.count(), 1);
  await list.first().click();
  await closed(second);
  await check(second, true);
  await card(second).locator(".review-back").click();
  await page.locator(".study-empty").waitFor();
  assert.equal(
    await page.locator(".study-metrics strong").last().innerText(),
    "0",
  );
  await noOverflow();
  assert.deepEqual(errors, []);
  await page.close();
  console.log(
    "PASS draft, feedback, transfer, evidence, filtered retries and recovery at",
    width,
  );
}
try {
  for (const width of [320, 390, 1366]) await verify(width);
} finally {
  await browser.close();
}
