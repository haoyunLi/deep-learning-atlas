import type { PaperCase } from "../data/paperTypes";
import type { paperPairs } from "../data/paperPairs";

export function mountPaperLab(
  root: HTMLElement,
  config: {
    cases: PaperCase[];
    pairs: typeof paperPairs;
    current: PaperCase;
    sketch: (id: string, value: number, step: number) => string;
    back: string;
    backText: string;
    tabs: string[];
    lesson: (entry: PaperCase | (typeof paperPairs)[string]) => string;
    related: { url: string; label: string };
    resume: boolean;
    compare: boolean;
    site: "bio" | "ai";
    inputValue: number;
    trip: string;
  },
): () => void;

export function roundTrip(site: "ai" | "bio", params: URLSearchParams): string;
