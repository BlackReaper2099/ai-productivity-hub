import { createStore } from "./store";

export type ProviderId = "openai" | "gemini" | "openrouter";
export type Level = "low" | "medium" | "high";

export interface Settings {
  provider: ProviderId;
  apiKey: string;
  model: string;
  name: string;
  role: string;
  tone: string;
  workStart: string;
  workEnd: string;
}

export interface Task {
  id: string;
  title: string;
  deadline: string;
  minutes: number;
  urgency: Level;
  importance: Level;
  done: boolean;
}

export interface PlanBlock {
  id: string;
  time: string;
  title: string;
  priority: Level;
  notes: string;
  done: boolean;
}

export interface PlanDay {
  id: string;
  day: string;
  blocks: PlanBlock[];
}

export interface Plan {
  horizon: "daily" | "weekly";
  createdAt: number;
  overview: string;
  days: PlanDay[];
}

export interface Research {
  id: string;
  createdAt: number;
  source: string;
  summary: string;
  insights: string;
  recommendations: string;
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  text: string;
}

export interface Thread {
  id: string;
  title: string;
  updatedAt: number;
  messages: ChatMessage[];
}

export const settingsStore = createStore<Settings>("awpa.settings", {
  provider: "openai",
  apiKey: "",
  model: "",
  name: "",
  role: "",
  tone: "Professional and concise",
  workStart: "09:00",
  workEnd: "17:00",
});
export const tasksStore = createStore<Task[]>("awpa.tasks", []);
export const planStore = createStore<Plan | null>("awpa.plan", null);
export const researchStore = createStore<Research[]>("awpa.research", []);
export const threadsStore = createStore<Thread[]>("awpa.threads", []);

export const uid = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;

const WEIGHT: Record<Level, number> = { low: 1, medium: 2, high: 3 };

/** Higher score = do sooner. Urgency and importance count equally; near deadlines add weight. */
export function priorityScore(task: Task, now = Date.now()): number {
  let score = WEIGHT[task.urgency] * 2 + WEIGHT[task.importance] * 2;
  if (task.deadline) {
    const days = (new Date(`${task.deadline}T23:59:59`).getTime() - now) / 86_400_000;
    if (days < 0) score += 4;
    else if (days <= 1) score += 3;
    else if (days <= 3) score += 2;
    else if (days <= 7) score += 1;
  }
  return score;
}

export const sortByPriority = (tasks: Task[]) =>
  [...tasks].sort((a, b) => Number(a.done) - Number(b.done) || priorityScore(b) - priorityScore(a));

/** Returns the newest empty thread, or creates one. Safe to call twice in a row. */
export function ensureEmptyThread(): string {
  const threads = threadsStore.get();
  const empty = threads.find((t) => t.messages.length === 0);
  if (empty) return empty.id;
  const thread: Thread = {
    id: uid(),
    title: "New conversation",
    updatedAt: Date.now(),
    messages: [],
  };
  threadsStore.set([thread, ...threads]);
  return thread.id;
}

export function latestThreadId(): string {
  const threads = threadsStore.get();
  const latest = [...threads].sort((a, b) => b.updatedAt - a.updatedAt)[0];
  return latest ? latest.id : ensureEmptyThread();
}
