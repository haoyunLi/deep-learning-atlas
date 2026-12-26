import { exerciseVariations } from "../data/exerciseVariations";
import { lessons } from "../data/lessons";
import { questionSignature } from "./studyState";

export const topics = {
  mixed: "跨领域混练",
  spatial: "Spatial / Single-cell",
  vision: "CV · 视觉",
  classical: "ML · 统计",
  sequence: "LM · Attention",
  reinforcement: "RL · 策略",
  training: "训练与优化",
  agents: "Agent · 评估",
};
export type Topic = keyof typeof topics;
export function topicFor(id: string): Topic {
  if (/^(bio-|spatial-|gcn$|gat$)/.test(id)) return "spatial";
  if (id === "language-model-evaluation") return "sequence";
  if (
    id === "class-imbalance" ||
    id === "bayes-decision-thresholds" ||
    id === "cohort-design"
  )
    return "classical";
  const cat = lessons.find((l) => l.id === id)?.category;
  return cat && Object.hasOwn(topics, cat) ? (cat as Topic) : "classical";
}

const bank = Object.entries(exerciseVariations).map(([id, problem]) => {
  const lessonId = id.replace(/-(decision|mechanism)$/, "");
  const lesson = lessons.find((l) => l.id === lessonId)!;
  return {
    id,
    lesson,
    problem,
    topic: topicFor(lessonId),
    signature: questionSignature(problem),
    decision: id.endsWith("-decision"),
  };
});
export const itemFor = (id: string) => bank.find((item) => item.id === id);
type Card = { id: string; signature: string; choice: number | null };
type Deck = { topic: Topic; cards: Card[]; index: number; review: boolean };
const prefix = "dla-transfer-v1:";
const memory = new Map<string, Deck>();
export function activeTopic(value: string | null): Topic {
  if (value && Object.hasOwn(topics, value)) return value as Topic;
  try {
    const last = sessionStorage.getItem(prefix + "active");
    if (last && Object.hasOwn(topics, last)) return last as Topic;
  } catch {
    /* URL and in-memory state still work. */
  }
  return "mixed";
}
function shuffle<T>(list: T[]) {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}
export function deal(topic: Topic, previous: Card[] = []): Deck {
  const old = new Set(previous.map((c) => c.id));
  const options = shuffle(
    bank.filter((q) => topic === "mixed" || q.topic === topic),
  ).sort((a, b) => Number(old.has(a.id)) - Number(old.has(b.id)));
  const selected =
    topic === "mixed"
      ? options.filter(
          (q, i) => options.findIndex((k) => k.topic === q.topic) === i,
        )
      : options;
  const cards = selected
    .slice(0, 5)
    .map(({ id, signature }) => ({ id, signature, choice: null }));
  return { topic, cards, index: 0, review: false };
}
export function retry(cards: Card[], topic: Topic): Deck {
  return {
    topic,
    cards: cards
      .filter((c) => c.choice !== itemFor(c.id)!.problem.answer)
      .map((c) => ({ ...c, choice: null })),
    index: 0,
    review: true,
  };
}
export function save(deck: Deck) {
  const key = prefix + deck.topic;
  memory.set(key, deck);
  try {
    sessionStorage.setItem(key, JSON.stringify(deck));
    sessionStorage.setItem(prefix + "active", deck.topic);
    return true;
  } catch {
    return false;
  }
}
export function resume(topic: Topic): Deck {
  const key = prefix + topic;
  try {
    const deck: Deck =
      memory.get(key) ?? JSON.parse(sessionStorage.getItem(key) || "null");
    if (
      deck?.topic === topic &&
      typeof deck.review === "boolean" &&
      Array.isArray(deck.cards) &&
      deck.cards.length > 0 &&
      deck.cards.length <= 5 &&
      new Set(deck.cards.map((c) => c.id)).size === deck.cards.length &&
      Number.isInteger(deck.index) &&
      deck.index >= 0 &&
      deck.index <= deck.cards.length &&
      deck.cards.every((c, i) => {
        const match = itemFor(c.id);
        return (
          match &&
          (topic === "mixed" || match.topic === topic) &&
          match.signature === c.signature &&
          (c.choice === null
            ? i >= deck.index
            : [0, 1, 2].includes(c.choice) && i <= deck.index)
        );
      })
    )
      return deck;
  } catch {
    /* Invalid, stale or unavailable storage starts a fresh set. */
  }
  return deal(topic);
}
