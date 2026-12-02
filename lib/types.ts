// [stem, options, correctIndex, passageKey?, explanation?]
export type Q = [
  stem: string,
  options: string[],
  answer: number,
  passage?: string,
  explanation?: string,
];

export type Section = { name: string; questions: Q[] };

export type Test = {
  id: string;
  title: string;
  durationMin: number;
  passages?: Record<string, string>;
  sections: Section[];
};

export type Flat = {
  n: number;
  section: string;
  stem: string;
  options: string[];
  answer: number;
  passage?: string;
  explanation?: string;
};

export type Saved = {
  answers: (number | null)[];
  flagged: number[];
  endAt: number;
  submitted: boolean;
  times: number[];
};

export type SectionResult = {
  name: string;
  correct: number;
  total: number;
  attempted: number;
  timeSec: number;
};

export type Attempt = {
  id: string;
  username: string;
  testId: string;
  testTitle: string;
  startedAt: number;
  submittedAt: number;
  durationSec: number;
  answers: (number | null)[];
  times: number[];
  score: number;
  total: number;
  sections: SectionResult[];
  grade?: string;
  remark?: string;
};