import { describe, expect, it } from "vitest";

import { AIError, extractJson, isConfigured, streamCompletion } from "@/lib/ai";
import { priorityScore, settingsStore, sortByPriority, type Task } from "@/lib/data";

const NOW = new Date("2026-12-11T09:00:00").getTime();
const task = (patch: Partial<Task>): Task => ({
  id: patch.title ?? "t",
  title: "t",
  deadline: "",
  minutes: 30,
  urgency: "medium",
  importance: "medium",
  done: false,
  ...patch,
});

describe("task prioritisation", () => {
  it("ranks urgent and important work above everything else", () => {
    const sorted = sortByPriority([
      task({ title: "low", urgency: "low", importance: "low" }),
      task({ title: "top", urgency: "high", importance: "high" }),
      task({ title: "mid", urgency: "high", importance: "low" }),
    ]);
    expect(sorted.map((t) => t.title)).toEqual(["top", "mid", "low"]);
  });

  it("weighs urgency and importance equally", () => {
    expect(priorityScore(task({ urgency: "high", importance: "low" }), NOW)).toBe(
      priorityScore(task({ urgency: "low", importance: "high" }), NOW),
    );
  });

  it("raises a task as its deadline approaches", () => {
    const far = priorityScore(task({ deadline: "2027-03-01" }), NOW);
    const soon = priorityScore(task({ deadline: "2026-12-12" }), NOW);
    const overdue = priorityScore(task({ deadline: "2026-12-01" }), NOW);
    expect(soon).toBeGreaterThan(far);
    expect(overdue).toBeGreaterThan(soon);
  });

  it("puts finished tasks last", () => {
    const sorted = sortByPriority([
      task({ title: "done", urgency: "high", importance: "high", done: true }),
      task({ title: "open", urgency: "low", importance: "low" }),
    ]);
    expect(sorted[0]?.title).toBe("open");
  });
});

describe("AI setup", () => {
  it("is not configured without an API key and never ships one", () => {
    expect(settingsStore.initial.apiKey).toBe("");
    expect(isConfigured(settingsStore.initial)).toBe(false);
  });

  it("refuses to generate anything without a key instead of faking an answer", async () => {
    await expect(
      streamCompletion({
        messages: [{ role: "user", content: "hi" }],
        settings: settingsStore.initial,
      }),
    ).rejects.toMatchObject({ kind: "config" });
  });

  it("reads structured answers wrapped in code fences and rejects prose", () => {
    expect(extractJson<{ a: number }>('```json\n{"a":1}\n```')).toEqual({ a: 1 });
    expect(() => extractJson("no json here")).toThrow(AIError);
  });
});
