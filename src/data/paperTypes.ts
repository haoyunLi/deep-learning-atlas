export type PaperCase = {
  id: string; // short lower-case, e.g. "c51"
  name: string; // e.g. "Distributional RL"
  year: string;
  question: string;
  bio: string; // Optional Bio/CS chapter id
  ai: string; // existing AI lesson id
  keywords: string[]; // Topic terms for the lesson
  source: { title: string; url: string; where: string; finding: string }; // original location, independently phrased finding and validation limit
  input: string; // concise scenario and assumptions
  control: {
    label: string;
    min: number;
    max: number;
    step: number;
    initial: number;
    unit?: string;
    hint: string;
  };
  presets: [{ label: string; value: number }, { label: string; value: number }]; // two landmarks
  run: (value: number) => {
    headline: string; // dynamic short result
    metrics: [
      { label: string; value: string },
      { label: string; value: string },
    ];
    plot: {
      title: string;
      max: number;
      unit: string;
      legend: [string, string];
      rows: { label: string; a: number; b: number }[];
    }; // 2-5 grouped bar rows with a,b each [0,max] nonnegative, labels short. show comparison reference vs current or two series, raw values up to 4 decimals
    steps: { title: string; body: string; math: string; row?: number }[]; // 4 short steps, optional zero-based row to highlight. math numbers updated on input
    explain: string; // dynamic mechanism
  };
  decision: { use: string; tune: string; failure: string }; // how choose, settings, debug
  practice: {
    clue: string;
    see: number; // zero-based calculation for the final check
    tasks: { prompt: string; answer: number; step: number; hint: string; why: string }[];
  };
  check: { prompt: string; options: string[]; correct: number; why: string }; // 0-based
};
