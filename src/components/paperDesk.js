import { attachDonor, donorPanel } from "./paperDonor";
import { attachPairing, pairingPanel } from "./paperPairing";
import { attachBoundary, boundaryPanel } from "./paperThreshold";
import { boundaryCounts } from "../data/paperCases";

// A round trip keeps its course filter inside the originating tab. Only the
// numeric example and an opaque reference are sent to the other site.
export function roundTrip(site, params) {
  const field = site === "ai" ? "reading" : "q";
  const key = site + ":paper-passage-v1";
  let trip = params.get("pass");
  if (!/^[a-f0-9-]{36}$/.test(trip || "")) trip = "";
  // A privacy setting can disable sessionStorage. Only this browser history
  // entry can recover its own originating lesson. No query crosses sites.
  const origin = history.state?.paperOrigin;
  if (
    trip &&
    !params.has("from") &&
    origin?.site === site &&
    origin.trip === trip &&
    typeof origin.from === "string" &&
    typeof origin.filter === "string"
  ) {
    params.set("from", origin.from);
    params.set(field, origin.filter);
  }
  try {
    if (trip && !params.has("from")) {
      const previous = JSON.parse(sessionStorage.getItem(key) || "[]");
      const entry =
        Array.isArray(previous) && previous.find((e) => e?.trip === trip);
      if (
        entry &&
        typeof entry.from === "string" &&
        typeof entry.filter === "string"
      ) {
        params.set("from", entry.from);
        params.set(field, entry.filter);
      }
    }
    if (params.has("from")) {
      if (!trip) trip = crypto.randomUUID();
      const recent = JSON.parse(sessionStorage.getItem(key) || "[]");
      const rest = Array.isArray(recent)
        ? recent.filter((e) => e?.trip !== trip).slice(0, 7)
        : [];
      sessionStorage.setItem(
        key,
        JSON.stringify([
          { trip, from: params.get("from"), filter: params.get(field) || "" },
          ...rest,
        ]),
      );
    }
  } catch {
    /* No storage available. The parameter itself still travels. */
  }
  return trip;
}
// Only the static course catalogue supplies markup. URL and saved state select
// known entries or numbers, never HTML, cross-site destinations or expressions.
export function mountPaperLab(
  root,
  {
    cases,
    pairs,
    sketch,
    current,
    back,
    backText,
    tabs,
    lesson,
    related,
    compare,
    resume,
    site,
    inputValue,
    trip,
  },
) {
  const { id, name, control, check, practice, decision, source } = current;
  const pair = pairs[id];
  const key = site + ":paper-lab-v1:" + id;
  const read = () => {
    try {
      return JSON.parse(sessionStorage.getItem(key)) || {};
    } catch {
      return {};
    }
  };

  const index = (v, n, def = 0) =>
    Number.isInteger(v) && v >= 0 && v < n ? v : def;
  const validValue = (v) =>
    Number.isFinite(v) &&
    v >= control.min &&
    v <= control.max &&
    Math.abs(
      (v - control.min) / control.step -
        Math.round((v - control.min) / control.step),
    ) < 1e-6;
  const validated = (initial) => ({
    resumeAt:
      typeof initial.resumeAt === "string" ? initial.resumeAt : "parameter",
    value: validValue(initial.value) ? initial.value : control.initial,
    reference: validValue(initial.reference) ? initial.reference : null,
    open: initial.open === true,
    task: index(initial.task, practice.tasks.length),
    tried: practice.tasks.map((_, i) =>
      validValue(initial.tried?.[i]) ? initial.tried[i] : null,
    ),
    tips: practice.tasks.map((_, i) => index(initial.tips?.[i], 3)),
    revealed: initial.revealed === true,
    revisit: initial.revisit === true,
    step: index(initial.step, 4),
    answer: index(initial.answer, check.options.length, -1),
    ...(id === "boundary" && {
      bridge: initial.bridge === true,
      threshold: index(initial.threshold, 13) || 7,
      thresholdAnswer:
        typeof initial.thresholdAnswer?.stamp === "string"
          ? {
              stamp: initial.thresholdAnswer.stamp,
              none: initial.thresholdAnswer.none === true,
            }
          : null,
    }),
    ...(id === "omiclip" && {
      pairing: initial.pairing === true,
      donorOpen: initial.donorOpen === true,
      donor: {
        count: [8, 5, 2].includes(initial.donor?.count)
          ? initial.donor.count
          : 8,
        seen: initial.donor?.seen === 1 ? 1 : 0,
        choice: ["M", "N", "unsure"].includes(initial.donor?.choice)
          ? initial.donor.choice
          : "",
      },
      pairTrial:
        Number.isInteger(initial.pairTrial?.score) &&
        ["up", "down", "same"].includes(initial.pairTrial?.answer)
          ? { score: initial.pairTrial.score, answer: initial.pairTrial.answer }
          : null,
    }),
    pair: index(initial.pair, 2),
  });
  const recentState = read();
  const hasSession = validValue(recentState.value);
  const backup =
    history.state?.paperId === id ? history.state?.paperBackup : null;
  const state = validated(hasSession ? recentState : backup || {});
  const shared = id === "omiclip" || id === "boundary";
  const field = id === "boundary" ? "cut" : "similarity";
  const scale = id === "boundary" ? 1 : 100;
  const encode = (v) => String(Math.round(v * scale));
  const query = (url) =>
    site === "ai"
      ? new URLSearchParams(url.hash.split("?")[1])
      : url.searchParams;
  const params = query(new URL(location.href));
  const ref = Number(params.get("ref")) / scale;
  const previousEntry = history.state?.paperId === id;
  const startAtThreshold =
    id === "boundary" &&
    !!attachBoundary &&
    params.get("part") === "threshold" &&
    !previousEntry;
  if (startAtThreshold) state.bridge = true;
  const startAtPairing =
    id === "omiclip" &&
    !!attachPairing &&
    params.get("part") === "pairing" &&
    !previousEntry;
  if (startAtPairing) state.pairing = true;
  const startAtDonor =
    id === "omiclip" &&
    !!attachDonor &&
    params.get("part") === "donor" &&
    !previousEntry;
  if (startAtDonor) state.donorOpen = true;
  // A shared example is specific to this history entry. A tab opened from the
  // catalogue follows the latest work, even after a different tab of the lab.
  const fixed =
    shared &&
    (previousEntry
      ? history.state.paperFixed === true
      : validValue(inputValue) || validValue(ref));
  function restoreExample() {
    if (!fixed && (hasSession || !previousEntry)) return;
    if (validValue(inputValue)) state.value = inputValue;
    if (validValue(ref)) state.reference = ref;
    else if (previousEntry) state.reference = null;
  }
  restoreExample();
  const fmt = (n) => String(Number(n.toFixed(4)));
  const escape = (s) =>
    String(s).replace(
      /[&<>"']/g,
      (c) =>
        ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;",
        })[c],
    );
  const cite = (p) =>
    `<p class="pl-source"><a href="${escape(p.url)}" target="_blank" rel="noopener noreferrer">${escape(p.title)} ↗</a><span>${escape(p.where)}</span></p>`;
  const href = (url, label, cls = "") =>
    `<a class="${cls}" href="${escape(url)}">${escape(label)}</a>`;
  const one = (s) => root.querySelector(s);
  const all = (s) => Array.from(root.querySelectorAll(s));
  const button = (attr, i, text) =>
    `<button type="button" data-${attr}="${i}">${escape(text)}</button>`;
  const short = {
    c51: "C51",
    contrastive: "Contrastive",
    distillation: "Distillation",
    omiclip: "OmiCLIP",
    boundary: "Cell mask",
  };
  const initialPlot = current.run(state.value).plot;
  root.innerHTML = `
    <div class="pl-top">${href(back, backText, "pl-back")}<button data-jump="compare"><span>对照 · </span>${escape(pair.name.split(" · ")[0])}&nbsp;↓</button></div>
    <nav class="pl-tabs" aria-label="论文实验"><strong>论文实验</strong>${cases.map((entry, i) => `<a ${entry.id === id ? 'aria-current="page"' : ""} href="${escape(tabs[i])}">${escape(short[entry.id] || entry.name)}</a>`).join("")}</nav>
    <header class="pl-intro">
      <h1>${escape(current.question)}</h1>
      <p><strong>${escape(name)}</strong> · ${escape(current.year)} <button data-jump="source">原文<span>与证据</span>&nbsp;↓</button></p>
    </header>
    <div class="pl-desk" data-section="work" tabindex="-1">
      <div class="pl-study">
        <p class="pl-input"><b>教学假设</b>　${escape(current.input)}</p>
        <div class="pl-sketch"></div>
        <div class="pl-control">
          <div class="pl-tools">
            <button data-challenge aria-expanded="false" aria-controls="pl-challenge">反推参数 · 2 题</button>
            <button data-pin>固定对照</button>
          </div>
          <div id="pl-challenge" hidden>
            <div class="pl-choices">${current.practice.tasks.map((_, i) => button("task", i, "第 " + (i + 1) + " 题")).join("")}</div>
            <p class="pl-problem"></p>
          </div>
          <label for="pl-slider">${escape(control.label)} <output for="pl-slider"></output></label>
          <div class="pl-range"><span>${control.min}</span><input type="range" id="pl-slider" autocomplete="off" min="${control.min}" max="${control.max}" step="${control.step}" aria-describedby="pl-hint"><span>${control.max}</span></div>
          <div class="pl-buttons">${current.presets.map((p, i) => button("preset", i, p.label)).join("")}<button data-reset>重置参数</button></div>
          <dl class="pl-metrics"></dl>
          <div class="pl-saved" hidden><b></b><button data-swap>交换</button><button data-unpin>取消对照</button></div>
          <div id="pl-verify" class="pl-verify" hidden>
            <div class="pl-buttons">
              <button data-test-value>验证当前值</button>
              <button data-tip>看提示</button>
              <button data-why>看解法</button>
            </div>
            <p role="status"></p>
            <button data-solved hidden></button>
            <button data-practice-step>查看计算 ↓</button>
            <button data-retry hidden>清除本题记录</button>
          </div>
          <p class="pl-headline" role="status"></p>
          <p id="pl-hint">${escape(control.hint)}</p>
          ${id === "omiclip" && attachPairing ? '<button type="button" data-open-pairing>试一试 · RNA 错配了会怎样？ ↓</button>' : ""}
          ${id === "omiclip" && attachDonor ? '<button type="button" data-open-donor>换个 donor，怎么选模型？ ↓</button>' : ""}
          ${id === "boundary" && attachBoundary ? '<button type="button" data-open-threshold>试一试 · 计数会过线吗？ ↓</button>' : ""}
        </div>
      </div>
      <div class="pl-results" data-section="plot" tabindex="-1">
        <figure>
          <figcaption>${escape(initialPlot.title)}<small>0 – ${initialPlot.max} ${escape(initialPlot.unit)}</small></figcaption>
          <div class="pl-legend"><span></span><span></span></div>
          ${initialPlot.rows.map((row) => `<div class="pl-row"><b>${escape(row.label)}</b>${[0, 1].map(() => '<div class="pl-track"><i></i><em hidden></em></div><span></span>').join("")}</div>`).join("")}
        <p class="pl-reference" hidden></p>
        </figure>
        <div class="pl-nudge" aria-label="边看图边调参数" role="group">
          <button data-nudge="-1" aria-label="降低一格">−</button>
          <button data-jump="parameter" title="回到参数"></button>
          <button data-nudge="1" aria-label="增加一格">＋</button>
        </div>
        <section tabindex="-1" data-section="steps" class="pl-steps" aria-label="逐步计算">
          <div class="pl-stepbar"><b>逐步计算</b>${[1, 2, 3, 4].map((n) => button("step", n - 1, n)).join("")}<button data-next>下一步</button></div>
          <div class="pl-step" aria-live="polite" aria-atomic="true"><h2></h2><p class="pl-body"></p><p class="pl-math"></p><p class="pl-was" hidden></p></div>
        <button data-jump="check" hidden>回到检验题 ↓</button></section>
        <p class="pl-explain"></p>${id === "omiclip" || id === "boundary" ? href(related.url, related.label, "pl-transfer") : ""}
        <button class="pl-up" data-jump="parameter">↑ 回到参数</button>
      </div>
    </div>
    ${id === "boundary" ? boundaryPanel : id === "omiclip" ? pairingPanel : ""}
    ${id === "omiclip" ? donorPanel : ""}
    <section class="pl-reading" data-section="source" tabindex="-1">
      <div>
        <h2>回到原文</h2>${cite(source)}
        <p>${escape(source.finding)}</p>
        <p class="pl-note">页面中的数字和图形用于手算演示。论文的实验条件与结果请对照原文。</p>
        ${href(lesson(current), "读相关课程 →")}
      </div>
      <dl class="pl-decision">${[
        ["use", "什么时候用"],
        ["tune", "怎么调"],
        ["failure", "先查什么"],
      ]
        .map(
          ([k, label]) =>
            `<div><dt>${label}</dt><dd>${escape(decision[k])}</dd></div>`,
        )
        .join("")}</dl>
    </section>
    <section class="pl-reading" data-section="compare" tabindex="-1">
      <div>
        <h2>对照阅读 · ${escape(pair.name)}</h2>
        <p>${escape(pair.contrast)}</p>${cite(pair)}
        ${href(lesson(pair), "读对照课程 →")}
      </div>
      <div class="pl-compare">
        <p><b>换个条件</b>　${escape(pair.prompt)}</p>
        <div class="pl-buttons">${pair.options.map((o, i) => button("option", i, o.label)).join("")}</div>
        <div role="status"><p class="pl-math"></p><p class="pl-why"></p></div>
        <button data-jump="work">↑ 回到 ${escape(name)} 实验</button>
      </div>
    </section>
    <section class="pl-reading" data-section="check" tabindex="-1">
      <div><h2>检验理解</h2><p>${escape(check.prompt)}</p></div>
      <div class="pl-quiz">${check.options.map((o, i) => button("answer", i, o)).join("")}
        <div role="status"><p class="pl-feedback"></p></div><div class="pl-actions"><button data-examine>回看计算 ↑</button><button data-reveal>完整解析</button><button data-clear>重新作答</button></div>
      </div>
    </section>
    <div class="pl-bottom">${href(back, backText, "pl-back")}${href(related.url, related.label)}</div>
  `;
  const range = one("#pl-slider");
  const save = () => {
    if (shared) remember();
    try {
      sessionStorage.setItem(key, JSON.stringify(state));
      sessionStorage.setItem(site + ":active-paper", id);
    } catch {
      /* still usable in private mode */
    }
  };
  function pressed(selector, selected) {
    all(selector).forEach((el, i) =>
      el.setAttribute("aria-pressed", String(i === selected)),
    );
  }
  const valueText = (v) =>
    (id === "omiclip" || id === "contrastive" ? v.toFixed(2) : fmt(v)) +
    (control.unit || "");
  function drawTools() {
    const { value, reference, task, open, tips, tried } = state;
    const exercise = practice.tasks[task];
    const hasTrial = tried[task] !== null;
    const solved = tried[task] === exercise.answer;
    const toggle = one("[data-challenge]");
    toggle.textContent = open ? "收起练习 ↑" : "反推参数 · 2 题 ↓";
    toggle.setAttribute("aria-expanded", String(open));
    one("#pl-challenge").hidden = one(".pl-verify").hidden = !open;
    const pinned = reference !== null;
    one(".pl-saved").hidden = one(".pl-reference").hidden = !pinned;
    const pin = one("[data-pin]");
    pin.textContent = pinned ? "更新对照" : "固定对照";
    pin.disabled = reference === value;
    if (pinned) {
      const previous = valueText(reference);
      one(".pl-saved b").textContent = "对照 " + previous;
      one("[data-swap]").disabled = reference === value;
      one(".pl-reference").textContent =
        "竖线标出 " + control.label + " = " + previous + " 时的数值";
    }
    const compact = one(".pl-nudge [data-jump]");
    compact.textContent = control.label + " " + valueText(value) + " ↑";
    compact.setAttribute("aria-label", compact.textContent + " 回到参数");
    one('[data-nudge="-1"]').disabled = value <= control.min;
    one('[data-nudge="1"]').disabled = value >= control.max;
    one("[data-challenge]").setAttribute(
      "aria-controls",
      "pl-challenge pl-verify",
    );
    if (!open) return;
    pressed("[data-task]", task);
    all("[data-task]").forEach(
      (el, i) =>
        (el.textContent =
          "第 " +
          (i + 1) +
          " 题" +
          (tried[i] === practice.tasks[i].answer ? " ✓" : "")),
    );
    one(".pl-problem").textContent = exercise.prompt;
    const response = one(".pl-verify p");
    const sample = hasTrial ? valueText(tried[task]) : "";
    const lead = !hasTrial
      ? ""
      : (tried[task] !== value ? "上次验证 " + sample : "当前 " + sample) +
        (solved ? " 符合目标。" : " 还不符合条件。");
    const detail =
      solved || tips[task] === 2
        ? exercise.why
        : tips[task] === 1 || hasTrial
          ? exercise.hint
          : "";
    const message = lead + detail;
    if (response.textContent !== message) response.textContent = message;
    response.hidden = !message;
    one("[data-test-value]").textContent =
      solved && tried[task] === value ? "已验证 ✓" : "验证当前值";
    one("[data-test-value]").disabled = solved && tried[task] === value;
    one("[data-tip]").hidden = hasTrial || tips[task] > 0;
    one("[data-why]").hidden =
      solved || tips[task] === 2 || (!hasTrial && !tips[task]);
    const revisit = one("[data-solved]");
    revisit.hidden = (!solved && tips[task] !== 2) || value === exercise.answer;
    revisit.textContent = "代入 " + valueText(exercise.answer);
    one("[data-retry]").hidden = !hasTrial && !tips[task];
    one("[data-practice-step]").textContent =
      "看第 " + (exercise.step + 1) + " 步 ↓";
  }
  function render() {
    const { value, step } = state;
    if (id === "omiclip" || id === "boundary") {
      const suffix =
        "&" +
        field +
        "=" +
        encode(value) +
        (state.reference === null ? "" : "&ref=" + encode(state.reference));
      const label =
        "带入 " +
        valueText(value) +
        (state.reference === null
          ? "（不带对照）"
          : " 和对照 " + valueText(state.reference)) +
        " · " +
        related.label;
      all(".pl-transfer,.pl-bottom a:last-child").forEach((a) => {
        a.href = related.url + suffix + (trip ? "&pass=" + trip : "");
        a.textContent = label;
      });
    }
    const data = current.run(value);
    const item = data.steps[step];
    range.value = String(value);
    const reading = valueText(value);
    const previous =
      state.reference === null ? null : current.run(state.reference);
    drawTools();
    range.setAttribute("aria-valuetext", reading);
    one("output").textContent = reading;
    one(".pl-sketch").innerHTML = sketch(id, value, step);
    pressed(
      "[data-preset]",
      current.presets.findIndex((p) => p.value === value),
    );
    one(".pl-metrics").innerHTML = data.metrics
      .map(
        (m, i) =>
          `<div><dt>${escape(m.label)}</dt><dd>${escape(m.value)}</dd>${previous ? '<dd class="pl-before">对照 ' + escape(previous.metrics[i].value) + "</dd>" : ""}</div>`,
      )
      .join("");
    one(".pl-headline").textContent = data.headline;
    one(".pl-explain").textContent = data.explain;
    refreshBoundary?.();
    refreshPairing?.();
    refreshDonor?.();
    const { plot } = data;
    all(".pl-legend span").forEach(
      (el, i) => (el.textContent = plot.legend[i]),
    );
    all(".pl-row").forEach((el, i) => {
      el.classList.toggle("pl-current", item.row === i);
      const row = plot.rows[i];
      for (const [j, n] of [row.a, row.b].entries()) {
        el.querySelectorAll("i")[j].style.width = (n / plot.max) * 100 + "%";
        const marker = el.querySelectorAll("em")[j];
        marker.hidden = !previous;
        let oldValue;
        if (previous) {
          const old = previous.plot.rows[i];
          oldValue = j === 0 ? old.a : old.b;
          marker.style.left = (oldValue / plot.max) * 100 + "%";
        }
        const unit = plot.unit === "%" ? "%" : "";
        const label = el.querySelectorAll(":scope > span")[j];
        label.innerHTML =
          '<span class="pl-sr">' +
          escape(plot.legend[j]) +
          " </span>" +
          (unit === "%" ? String(Number(n.toFixed(2))) : fmt(n)) +
          unit;
        if (previous)
          label.querySelector(".pl-sr").textContent +=
            "对照 " + fmt(oldValue) + unit + "，当前 ";
      }
    });
    pressed("[data-step]", step);
    all("[data-step]").forEach((el, i) =>
      el.setAttribute(
        "aria-label",
        "第 " + (i + 1) + " 步 · " + data.steps[i].title,
      ),
    );
    one("[data-next]").textContent = step === 3 ? "从头算" : "下一步";
    one(".pl-step h2").textContent = step + 1 + " / 4　" + item.title;
    one(".pl-body").textContent = item.body;
    one(".pl-step .pl-math").textContent = item.math;
    const proof = one(".pl-was");
    proof.hidden = !previous;
    if (previous)
      proof.textContent =
        "对照 " +
        valueText(state.reference) +
        "　" +
        (previous.steps[step].math === item.math
          ? "这一步没有变化。"
          : previous.steps[step].math);
  }
  function showPair() {
    pressed("[data-option]", state.pair);
    const option = pair.options[state.pair];
    one(".pl-compare .pl-math").textContent = option.math;
    one(".pl-why").textContent = option.why;
  }
  function grade() {
    const answer = state.answer;
    pressed("[data-answer]", answer);
    const feedback = one(".pl-feedback");
    feedback.hidden = answer === -1;
    one(".pl-actions").hidden = answer === -1;
    one("[data-reveal]").hidden = answer === check.correct || state.revealed;
    one("[data-jump=check]").hidden = !state.revisit;
    if (answer !== -1) {
      feedback.textContent =
        answer === check.correct
          ? "答对了。" + check.why
          : state.revealed
            ? "正确选项是「" + check.options[check.correct] + "」。" + check.why
            : "再想一步。" + practice.clue;
    }
  }
  function jump(part) {
    const target =
      part === "parameter" ? range : one('[data-section="' + part + '"]');
    target.focus({ preventScroll: true });
    target.scrollIntoView({
      block: part === "parameter" ? "center" : "start",
      behavior: "instant",
    });
  }
  function focusCalculation() {
    const step = one(".pl-steps");
    const plot = one(".pl-results");
    const height =
      step.getBoundingClientRect().bottom - plot.getBoundingClientRect().top;
    jump(height < window.innerHeight - 105 ? "plot" : "steps");
  }
  const controller = new AbortController();
  const options = { signal: controller.signal };
  // Stable keys, never viewport offsets or user-supplied selectors. Capturing
  // here also covers exercises which handle their button clicks locally.
  const targets = new Map([["parameter", range]]);
  const keys = new Map();
  function mark(key, element) {
    if (!element) return;
    targets.set(key, element);
    keys.set(element, key);
  }
  mark("donor", one(".pl-donor summary"));
  mark("pairing", one(".pl-pairing summary"));
  if (id === "boundary") mark("threshold", one(".pl-bridge summary"));
  mark("threshold:range", one("#pl-threshold"));
  mark("compare", one('[data-section="compare"]'));
  mark("check", one('[data-section="check"]'));
  for (const [part, selector] of [
    ["donor", ".pl-donor button"],
    ["pairing", ".pl-pairing button"],
    ["threshold", "[data-trial], [data-threshold-test]"],
    ["compare", "[data-option]"],
    ["check", "[data-answer]"],
  ]) {
    for (const element of all(selector)) {
      const key = Object.keys(element.dataset)[0];
      mark(part + ":" + key + ":" + element.dataset[key], element);
    }
  }
  function rememberControl(event) {
    const element = event.target.closest("button, input, summary");
    if (!element) return;
    const action = element.dataset;
    let key = keys.get(element);
    if ("openDonor" in action) key = "donor";
    if ("openPairing" in action) key = "pairing";
    if ("openThreshold" in action) key = "threshold";
    if ("again" in action) key = keys.get(one("[data-predict]"));
    if ("clear" in action) key = "check";
    if ("reveal" in action)
      key = keys.get(one('[data-answer][aria-pressed="true"]'));
    if (action.jump === "source") return;
    if (action.jump === "compare" || action.jump === "check") key = action.jump;
    state.resumeAt = key || "parameter";
  }
  root.addEventListener("click", rememberControl, {
    ...options,
    capture: true,
  });
  root.addEventListener("input", rememberControl, {
    ...options,
    capture: true,
  });
  function resumeWork() {
    let target = targets.get(state.resumeAt) || range;
    const panel = target.closest("details");
    if (panel && !panel.open) target = panel.querySelector("summary");
    if (target.disabled || !target.getClientRects().length) target = range;
    target.focus({ preventScroll: true });
    target.scrollIntoView({
      block: target.matches("summary, section") ? "start" : "center",
      behavior: "instant",
    });
  }

  const refreshDonor =
    id === "omiclip" && attachDonor
      ? attachDonor(root, state, save, controller.signal)
      : null;
  const refreshPairing =
    id === "omiclip" && attachPairing
      ? attachPairing(root, state, render, save, controller.signal)
      : null;
  const refreshBoundary =
    id === "boundary" && attachBoundary
      ? attachBoundary(
          root,
          boundaryCounts,
          state,
          save,
          render,
          controller.signal,
        )
      : null;
  range.addEventListener(
    "input",
    () => {
      state.value = range.valueAsNumber;
      render();
      save();
    },
    options,
  );
  root.addEventListener(
    "click",
    (event) => {
      const button = event.target.closest("button");
      if (!button) return;
      const action = button.dataset;
      if ("openDonor" in action) {
        state.donorOpen = true;
        refreshDonor();
        one(".pl-donor summary").focus({ preventScroll: true });
        one(".pl-donor").scrollIntoView({
          block: "start",
          behavior: "instant",
        });
        save();
        return;
      }
      if ("openPairing" in action) {
        state.pairing = true;
        refreshPairing();
        one(".pl-pairing summary").focus({ preventScroll: true });
        one(".pl-pairing").scrollIntoView({
          block: "start",
          behavior: "instant",
        });
        save();
        return;
      }
      if ("openThreshold" in action) {
        state.bridge = true;
        refreshBoundary();
        one(".pl-bridge summary").focus({ preventScroll: true });
        one(".pl-bridge").scrollIntoView({
          block: "start",
          behavior: "instant",
        });
        save();
        return;
      }
      const nudgeTop =
        "nudge" in action ? button.getBoundingClientRect().top : null;
      if ("jump" in action) {
        jump(action.jump);
        if (action.jump !== "source") save();
        return;
      }
      if ("option" in action) {
        state.pair = Number(action.option);
        showPair();
      } else if ("answer" in action || "clear" in action) {
        state.revealed = false;
        state.revisit = false;
        state.answer = "clear" in action ? -1 : Number(action.answer);
        grade();
        if ("clear" in action)
          one("[data-answer]").focus({ preventScroll: true });
      } else {
        if ("challenge" in action) state.open = !state.open;
        if ("pin" in action) state.reference = state.value;
        if ("unpin" in action) {
          state.reference = null;
          one("[data-pin]").focus({ preventScroll: true });
        }
        if ("swap" in action)
          [state.value, state.reference] = [state.reference, state.value];
        if ("nudge" in action) {
          const v = state.value + Number(action.nudge) * control.step;
          state.value = Number(
            Math.max(control.min, Math.min(v, control.max)).toFixed(6),
          );
        }
        if ("task" in action) state.task = Number(action.task);
        if ("tip" in action) state.tips[state.task] = 1;
        if ("why" in action) state.tips[state.task] = 2;
        if ("testValue" in action) {
          state.tried[state.task] = state.value;
          state.tips[state.task] = 0;
        }
        if ("retry" in action) {
          state.tried[state.task] = null;
          state.tips[state.task] = 0;
        }
        if ("solved" in action) state.value = practice.tasks[state.task].answer;
        if ("practiceStep" in action)
          state.step = practice.tasks[state.task].step;
        if ("examine" in action) {
          state.step = practice.see;
          state.revisit = true;
        }
        if ("reveal" in action) {
          state.revealed = true;
          grade();
        }
        if ("step" in action) state.step = Number(action.step);
        if ("next" in action) state.step = (state.step + 1) % 4;
        if ("reset" in action) state.value = control.initial;
        if ("preset" in action)
          state.value = current.presets[Number(action.preset)].value;
        render();
        if ("practiceStep" in action || "examine" in action) {
          grade();
          focusCalculation();
        } else if (button.hidden || button.disabled) {
          const target =
            "reveal" in action
              ? one("[data-clear]")
              : "pin" in action
                ? one("[data-unpin]")
                : "nudge" in action
                  ? one(".pl-nudge [data-jump]")
                  : range;
          target.focus({ preventScroll: true });
        }
      }
      if (nudgeTop !== null) {
        const offset = button.getBoundingClientRect().top - nudgeTop;
        if (Math.abs(offset) > 0.5)
          window.scrollBy({ top: offset, behavior: "instant" });
      }
      save();
    },
    options,
  );
  // Record this history entry only. A fresh link to a paper starts at its
  // question, even when the numbers and the last calculation were saved.
  let address = location.href;
  let pending;
  function remember() {
    if (location.href !== address || !root.isConnected) return;
    try {
      const url = new URL(address);
      const entry = { ...history.state, paperY: window.scrollY, paperId: id };
      if (shared) {
        entry.paperFixed = fixed;
        entry.paperBackup = { ...state };
        if (trip && params.has("from")) {
          entry.paperOrigin = {
            site,
            trip,
            from: params.get("from"),
            filter: params.get(site === "ai" ? "reading" : "q") || "",
          };
        }
        const next = query(url);
        next.set(field, encode(state.value));
        if (state.reference === null) next.delete("ref");
        else next.set("ref", encode(state.reference));
        if (trip) {
          next.set("pass", trip);
          next.delete("from");
          next.delete(site === "ai" ? "reading" : "q");
        }
        if (site === "ai") url.hash = "#/papers?" + next;
      }
      history.replaceState(entry, "", url.href);
      address = location.href;
    } catch {}
  }
  window.addEventListener(
    "scroll",
    () => {
      clearTimeout(pending);
      pending = setTimeout(remember, 180);
    },
    options,
  );
  window.addEventListener("pagehide", remember, options);
  root.addEventListener(
    "click",
    (event) => {
      if (event.target.closest("a")) remember();
    },
    options,
  );
  function paint() {
    render();
    showPair();
    grade();
  }
  window.addEventListener(
    "pageshow",
    (event) => {
      if (event.persisted) {
        const recent = read();
        if (validValue(recent.value)) {
          const { value, reference } = state;
          Object.assign(state, validated(recent));
          if (fixed) Object.assign(state, { value, reference });
          else if (shared) remember();
        }
        paint();
      }
      requestAnimationFrame(() => {
        if (root.isConnected) {
          range.value = String(state.value);
          if (refreshBoundary)
            one("#pl-threshold").value = String(state.threshold);
        }
      });
    },
    options,
  );
  const initialPart = startAtDonor
    ? "donor"
    : startAtPairing
      ? "pairing"
      : startAtThreshold
        ? "threshold"
        : compare && !previousEntry
          ? "compare"
          : null;
  if (initialPart) state.resumeAt = initialPart;
  paint();
  const y = history.state?.paperId === id ? history.state?.paperY : undefined;
  if (Number.isFinite(y)) window.scrollTo({ top: y, behavior: "instant" });
  else if (startAtDonor)
    one(".pl-donor")?.scrollIntoView({ block: "start", behavior: "instant" });
  else if (startAtThreshold || startAtPairing)
    one(".pl-bridge")?.scrollIntoView({ block: "start", behavior: "instant" });
  else if (compare) jump("compare");
  else if (resume) resumeWork();
  else window.scrollTo({ top: 0, behavior: "instant" });
  if ((fixed && !previousEntry) || initialPart) save();
  else if (shared) remember();
  return () => {
    clearTimeout(pending);
    controller.abort();
  };
}
