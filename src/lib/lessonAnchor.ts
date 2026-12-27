// A diagram loaded asynchronously above the exercise can move its document
// position by several screens. Follow that displacement only until the first
// reading gesture, and never drag the reader back after they start interacting.
export function alignLessonAnchor(target: HTMLElement) {
  const align = () =>
    target.scrollIntoView({ behavior: "instant", block: "start" });
  align();
  const article = target.closest(".detail-main");
  if (!article || typeof ResizeObserver === "undefined") return;

  const controller = new AbortController();
  const checkPosition = () => {
    if (!target.isConnected) return stop();
    const y = target.getBoundingClientRect().top;
    if (Math.abs(y - expected) > 1) {
      align();
      expected = target.getBoundingClientRect().top;
    }
  };
  const observer = new ResizeObserver(checkPosition);
  let expected = target.getBoundingClientRect().top;
  // A reload can restore a stale pixel offset after focus, without resizing
  // the article. Recheck at the first paint, unless the reader has moved on.
  let frame = requestAnimationFrame(checkPosition);
  if (document.readyState !== "complete") {
    window.addEventListener(
      "pageshow",
      () => {
        cancelAnimationFrame(frame);
        frame = requestAnimationFrame(checkPosition);
      },
      { once: true, signal: controller.signal },
    );
  }
  const timeout = window.setTimeout(stop, 12000);
  function stop() {
    cancelAnimationFrame(frame);
    observer.disconnect();
    controller.abort();
    window.clearTimeout(timeout);
  }
  observer.observe(article);
  for (const event of [
    "wheel",
    "pointerdown",
    "touchstart",
    "keydown",
    "hashchange",
  ]) {
    window.addEventListener(event, stop, {
      signal: controller.signal,
      passive: true,
      capture: true,
    });
  }
  return stop;
}
