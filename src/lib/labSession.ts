import type { CompleteLab } from "../data/completeLabs/types";

type Values = Record<string, number>;
export type LabSession = {
  values: Values;
  reference: Values;
  step: number;
  speed: number;
  offsets: number[];
  displacement?: boolean;
  rulerOpen?: boolean;
  scorePreview?: { selected: number; padding: number; open: boolean };
  quantIndex?: number;
  conformalTruth?: number;
  ensemblePreview?: { selected: number; truth: number; open: boolean };
  schedulePreview?: { open: boolean; accumulation: number };
  layerPreview?: { open: boolean; shift: number };
  batchPreview?: { open: boolean; momentum: number };
};

export function decodeLabSession(
  lab: CompleteLab,
  raw: string | null,
): LabSession {
  const defaults = Object.fromEntries(
    lab.controls.map((c) => [c.id, c.initial]),
  );
  const fresh = {
    values: defaults,
    reference: defaults,
    step: 0,
    speed: 1,
    offsets: [0, 0, 0, 0],
  };
  if (!raw) return fresh;
  try {
    const saved = JSON.parse(raw);
    const valid = (values: Values) =>
      values &&
      lab.controls.every((c) => {
        const v = values[c.id],
          n = (v - c.min) / c.step;
        return (
          Number.isFinite(v) &&
          v >= c.min &&
          v <= c.max &&
          Math.abs(n - Math.round(n)) < 1e-6
        );
      });
    if (
      !valid(saved.values) ||
      !valid(saved.reference) ||
      !Number.isInteger(saved.step) ||
      saved.step < 0 ||
      saved.step >= 4 ||
      ![0.5, 1, 2].includes(saved.speed)
    )
      return fresh;
    const copy = (source: Values) =>
      Object.fromEntries(lab.controls.map((c) => [c.id, source[c.id]]));
    return {
      values: copy(saved.values),
      reference: copy(saved.reference),
      step: saved.step,
      speed: saved.speed,
      ...(saved.rulerOpen === true ? { rulerOpen: true } : {}),
      ...([0, 1, 2, 3, 4].includes(saved.quantIndex)
        ? { quantIndex: saved.quantIndex }
        : {}),
      ...([-1, 0, 1, 2].includes(saved.conformalTruth)
        ? { conformalTruth: saved.conformalTruth }
        : {}),
      ...(typeof saved.ensemblePreview?.open === "boolean" &&
      [0, 1, 2].includes(saved.ensemblePreview.selected) &&
      [0, 1].includes(saved.ensemblePreview.truth)
        ? { ensemblePreview: saved.ensemblePreview }
        : {}),
      ...(typeof saved.scorePreview?.open === "boolean" &&
      [0, 1, 2].includes(saved.scorePreview.selected) &&
      [0, 1, 3].includes(saved.scorePreview.padding)
        ? { scorePreview: saved.scorePreview }
        : {}),
      ...(saved.displacement === true ? { displacement: true } : {}),
      ...(typeof saved.schedulePreview?.open === "boolean" &&
      Number.isFinite(saved.schedulePreview.accumulation)
        ? { schedulePreview: saved.schedulePreview }
        : {}),
      ...(typeof saved.layerPreview?.open === "boolean" &&
      Number.isFinite(saved.layerPreview.shift)
        ? { layerPreview: saved.layerPreview }
        : {}),
      ...(typeof saved.batchPreview?.open === "boolean" &&
      Number.isFinite(saved.batchPreview.momentum)
        ? { batchPreview: saved.batchPreview }
        : {}),
      offsets: fresh.offsets.map((_, i) => {
        const offset = saved.offsets?.[i];
        return Number.isFinite(offset) && offset >= 0 ? offset : 0;
      }),
    };
  } catch {
    return fresh;
  }
}
export function readLabSession(lab: CompleteLab, key: string) {
  try {
    return decodeLabSession(lab, window.sessionStorage.getItem(key));
  } catch {
    return decodeLabSession(lab, null);
  }
}
export function saveLabSession(key: string, state: LabSession) {
  try {
    window.sessionStorage.setItem(key, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}
