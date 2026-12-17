import { STAGES } from "@/game/stages";

export type Screen =
  | "intro"
  | "map"
  | "notebook"
  | "lesson"
  | "quiz"
  | "fail"
  | "clear"
  | "passage"
  | "victory";

export type Attempt = {
  qIndex: number;
  mistakes: number;
  picked: string | null;
};

export type GameState = {
  name: string;
  muted: boolean;
  cleared: number[];
  stars: Partial<Record<number, 1 | 2 | 3>>;
  nonce: Partial<Record<number, number>>;
  attempts: Partial<Record<number, Attempt>>;
  stage: number;
  lastEarned: 0 | 1 | 2 | 3;
  lastBest: 0 | 1 | 2 | 3;
  lastReplay: boolean;
  screen: Screen;
};

export const initialState: GameState = {
  name: "",
  muted: false,
  cleared: [],
  stars: {},
  nonce: {},
  attempts: {},
  stage: 0,
  lastEarned: 0,
  lastBest: 0,
  lastReplay: false,
  screen: "intro",
};

const SCREENS: Screen[] = [
  "intro",
  "map",
  "notebook",
  "lesson",
  "quiz",
  "fail",
  "clear",
  "passage",
  "victory",
];

export type Action =
  | { type: "hydrate"; state: GameState }
  | { type: "rename"; name: string }
  | { type: "toggle-mute" }
  | { type: "screen"; screen: Screen }
  | { type: "goto-stage"; stage: number }
  | { type: "start-quiz" }
  | { type: "restart-stage" }
  | { type: "pick"; id: string }
  | { type: "advance" }
  | { type: "show-fail" }
  | { type: "succeed" }
  | { type: "passage-next" }
  | { type: "reset" };

export function attemptOf(state: GameState, stage = state.stage): Attempt {
  return state.attempts[stage] ?? { qIndex: 0, mistakes: 0, picked: null };
}

function cleanAttempt(raw: unknown): Attempt | null {
  if (!raw || typeof raw !== "object") return null;
  const a = raw as Attempt;
  const qIndex = Number(a.qIndex);
  const mistakes = Number(a.mistakes);
  if (!Number.isInteger(qIndex) || qIndex < 0 || qIndex > 6) return null;
  if (!Number.isInteger(mistakes) || mistakes < 0 || mistakes > 3) return null;
  const picked = a.picked === null || typeof a.picked === "string" ? a.picked : null;
  return { qIndex, mistakes, picked };
}

export function sanitize(input: unknown): GameState | null {
  if (!input || typeof input !== "object") return null;
  const raw = input as Partial<GameState>;
  if (!SCREENS.includes(raw.screen as Screen)) return null;
  const stage = Number(raw.stage);
  if (!Number.isInteger(stage) || stage < 0 || stage > 6) return null;
  const cleared = Array.isArray(raw.cleared)
    ? [...new Set(raw.cleared.map(Number))].filter((n) => Number.isInteger(n) && n >= 0 && n <= 6)
    : [];
  const stars: GameState["stars"] = {};
  if (raw.stars && typeof raw.stars === "object") {
    for (const [key, value] of Object.entries(raw.stars)) {
      const id = Number(key);
      if (id >= 0 && id <= 6 && (value === 1 || value === 2 || value === 3)) stars[id] = value;
    }
  }
  const nonce: GameState["nonce"] = {};
  if (raw.nonce && typeof raw.nonce === "object") {
    for (const [key, value] of Object.entries(raw.nonce)) {
      const id = Number(key);
      const n = Number(value);
      if (id >= 0 && id <= 6 && Number.isInteger(n) && n > 0 && n < 1000) nonce[id] = n;
    }
  }
  const attempts: GameState["attempts"] = {};
  if (raw.attempts && typeof raw.attempts === "object") {
    for (const [key, value] of Object.entries(raw.attempts)) {
      const id = Number(key);
      const att = cleanAttempt(value);
      if (id >= 0 && id <= 6 && att) attempts[id] = att;
    }
  }
  const lastEarned = raw.lastEarned;
  const lastBest = raw.lastBest;
  return {
    name: typeof raw.name === "string" ? raw.name.slice(0, 24) : "",
    muted: Boolean(raw.muted),
    cleared,
    stars,
    nonce,
    attempts,
    stage,
    lastEarned: lastEarned === 1 || lastEarned === 2 || lastEarned === 3 ? lastEarned : 0,
    lastBest: lastBest === 1 || lastBest === 2 || lastBest === 3 ? lastBest : 0,
    lastReplay: Boolean(raw.lastReplay),
    screen: raw.screen as Screen,
  };
}

export function reducer(state: GameState, action: Action): GameState {
  switch (action.type) {
    case "hydrate":
      return action.state;
    case "rename":
      return { ...state, name: action.name.slice(0, 24) };
    case "toggle-mute":
      return { ...state, muted: !state.muted };
    case "screen":
      return { ...state, screen: action.screen };
    case "goto-stage":
      return { ...state, stage: action.stage, screen: "lesson" };
    case "start-quiz": {
      const att = attemptOf(state);
      if (att.mistakes >= 3) return state;
      const fresh = !state.attempts[state.stage];
      const practice = fresh && state.cleared.includes(state.stage);
      return {
        ...state,
        screen: "quiz",
        nonce: practice
          ? { ...state.nonce, [state.stage]: (state.nonce[state.stage] ?? 1) + 1 }
          : state.nonce,
        attempts: { ...state.attempts, [state.stage]: att },
      };
    }
    case "restart-stage": {
      const n = (state.nonce[state.stage] ?? 1) + 1;
      return {
        ...state,
        screen: "lesson",
        nonce: { ...state.nonce, [state.stage]: n },
        attempts: {
          ...state.attempts,
          [state.stage]: { qIndex: 0, mistakes: 0, picked: null },
        },
      };
    }
    case "pick": {
      const att = attemptOf(state);
      if (att.picked) return state;
      const question = STAGES[state.stage]?.questions[att.qIndex];
      if (!question) return state;
      const mistakes = att.mistakes + (action.id === question.answerId ? 0 : 1);
      return {
        ...state,
        attempts: {
          ...state.attempts,
          [state.stage]: { ...att, picked: action.id, mistakes },
        },
      };
    }
    case "advance": {
      const att = attemptOf(state);
      return {
        ...state,
        attempts: {
          ...state.attempts,
          [state.stage]: { qIndex: att.qIndex + 1, mistakes: att.mistakes, picked: null },
        },
      };
    }
    case "show-fail":
      return { ...state, screen: "fail" };
    case "succeed": {
      const att = attemptOf(state);
      const earned = (3 - att.mistakes) as 1 | 2 | 3;
      const prev = state.stars[state.stage] ?? 0;
      const best = Math.max(prev, earned) as 1 | 2 | 3;
      const was = state.cleared.includes(state.stage);
      const attempts = { ...state.attempts };
      delete attempts[state.stage];
      return {
        ...state,
        screen: "clear",
        attempts,
        cleared: was ? state.cleared : [...state.cleared, state.stage],
        stars: { ...state.stars, [state.stage]: best },
        lastEarned: earned,
        lastBest: best,
        lastReplay: was,
      };
    }
    case "passage-next":
      if (state.stage >= 6) return { ...state, screen: "victory" };
      return { ...state, stage: state.stage + 1, screen: "lesson" };
    case "reset":
      return { ...initialState };
    default:
      return state;
  }
}

const KEY = "haft-khan-jabr-v1";

export function loadGame(): GameState | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { version?: number; state?: unknown };
    if (parsed.version !== 1) return null;
    return sanitize(parsed.state);
  } catch {
    return null;
  }
}

export function saveGame(state: GameState) {
  try {
    localStorage.setItem(KEY, JSON.stringify({ version: 1, state }));
  } catch {
    /* private mode or full storage — the journey still works in memory */
  }
}
