import { createFileRoute } from "@tanstack/react-router";
import { CalendarCheck, Plus, Trash2 } from "lucide-react";
import { useState, type FormEvent } from "react";

import { Shimmer } from "@/components/ai-elements/shimmer";
import {
  CopyButton,
  ErrorNote,
  LevelBadge,
  Page,
  PageHeader,
  SetupNotice,
} from "@/components/shared";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Spinner } from "@/components/ui/spinner";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { errorMessage, extractJson, isConfigured, streamCompletion } from "@/lib/ai";
import {
  planStore,
  settingsStore,
  sortByPriority,
  tasksStore,
  uid,
  type Level,
  type Plan,
  type PlanBlock,
  type Task,
} from "@/lib/data";
import { plannerPrompt } from "@/lib/prompts";
import { useStore } from "@/lib/store";

export const Route = createFileRoute("/planner")({
  head: () => ({
    meta: [
      { title: "AI Task Planner — AI Workplace Productivity Assistant" },
      {
        name: "description",
        content:
          "Add your tasks and deadlines, then let AI build a prioritised daily or weekly schedule you can edit.",
      },
      { property: "og:title", content: "AI Task Planner — AI Workplace Productivity Assistant" },
      {
        property: "og:description",
        content:
          "Add your tasks and deadlines, then let AI build a prioritised daily or weekly schedule you can edit.",
      },
    ],
  }),
  component: Planner,
});

const LEVELS: Level[] = ["high", "medium", "low"];
const asLevel = (v: unknown): Level => (v === "high" || v === "low" ? v : "medium");

function LevelSelect({
  value,
  onChange,
  label,
}: {
  value: Level;
  onChange: (v: Level) => void;
  label: string;
}) {
  return (
    <Select value={value} onValueChange={(v) => onChange(asLevel(v))}>
      <SelectTrigger aria-label={label} className="capitalize">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {LEVELS.map((l) => (
          <SelectItem key={l} value={l} className="capitalize">
            {l}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

function planToText(plan: Plan) {
  return [
    plan.overview,
    ...plan.days.map(
      (d) =>
        `\n${d.day}\n${d.blocks.map((b) => `  ${b.time}  ${b.title} [${b.priority}]${b.notes ? ` — ${b.notes}` : ""}`).join("\n")}`,
    ),
  ].join("\n");
}

function Planner() {
  const settings = useStore(settingsStore);
  const tasks = useStore(tasksStore);
  const plan = useStore(planStore);
  const ready = isConfigured(settings);

  const [draft, setDraft] = useState({
    title: "",
    deadline: "",
    minutes: 60,
    urgency: "medium" as Level,
    importance: "medium" as Level,
  });
  const [horizon, setHorizon] = useState<"daily" | "weekly">("daily");
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const openTasks = tasks.filter((t) => !t.done);

  const addTask = (e: FormEvent) => {
    e.preventDefault();
    if (!draft.title.trim()) return;
    const task: Task = {
      id: uid(),
      done: false,
      ...draft,
      title: draft.title.trim(),
      minutes: Math.max(5, draft.minutes || 30),
    };
    tasksStore.set((prev) => [...prev, task]);
    setDraft((d) => ({ ...d, title: "", deadline: "" }));
  };

  const generate = async () => {
    setError("");
    setLoading(true);
    try {
      const raw = await streamCompletion({
        messages: plannerPrompt(settings, sortByPriority(openTasks), horizon, notes),
      });
      const parsed = extractJson<{
        overview?: unknown;
        days?: {
          day?: unknown;
          blocks?: { time?: unknown; title?: unknown; priority?: unknown; notes?: unknown }[];
        }[];
      }>(raw);
      const days = (Array.isArray(parsed.days) ? parsed.days : []).map((d) => ({
        id: uid(),
        day: String(d.day ?? "Day"),
        blocks: (Array.isArray(d.blocks) ? d.blocks : []).map((b): PlanBlock => ({
          id: uid(),
          time: String(b.time ?? ""),
          title: String(b.title ?? ""),
          priority: asLevel(b.priority),
          notes: String(b.notes ?? ""),
          done: false,
        })),
      }));
      if (!days.length) throw new Error("empty");
      planStore.set({
        horizon,
        createdAt: Date.now(),
        overview: String(parsed.overview ?? ""),
        days,
      });
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setLoading(false);
    }
  };

  const updatePlan = (fn: (p: Plan) => Plan) => planStore.set((p) => (p ? fn(p) : p));
  const updateBlock = (dayId: string, blockId: string, patch: Partial<PlanBlock>) =>
    updatePlan((p) => ({
      ...p,
      days: p.days.map((d) =>
        d.id === dayId
          ? { ...d, blocks: d.blocks.map((b) => (b.id === blockId ? { ...b, ...patch } : b)) }
          : d,
      ),
    }));

  return (
    <Page>
      <PageHeader
        eyebrow="Task Planner"
        title="Plan your day or week"
        description="List what's on your plate. The AI ranks it by urgency and importance, respects your deadlines and builds a schedule you can edit."
      />
      {!ready && <SetupNotice />}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <section className="velvet-card flex flex-col gap-4 p-5">
          <h2 className="text-lg font-semibold">Your tasks</h2>
          <form onSubmit={addTask} className="grid gap-3">
            <div className="grid gap-1.5">
              <Label htmlFor="task-title">Task</Label>
              <Input
                id="task-title"
                value={draft.title}
                onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                placeholder="e.g. Finish Q3 budget report"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="grid gap-1.5">
                <Label htmlFor="task-deadline">Deadline</Label>
                <Input
                  id="task-deadline"
                  type="date"
                  value={draft.deadline}
                  onChange={(e) => setDraft({ ...draft, deadline: e.target.value })}
                />
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="task-minutes">Minutes needed</Label>
                <Input
                  id="task-minutes"
                  type="number"
                  min={5}
                  step={5}
                  value={draft.minutes}
                  onChange={(e) => setDraft({ ...draft, minutes: Number(e.target.value) })}
                />
              </div>
              <div className="grid gap-1.5">
                <Label>Urgency</Label>
                <LevelSelect
                  label="Urgency"
                  value={draft.urgency}
                  onChange={(urgency) => setDraft({ ...draft, urgency })}
                />
              </div>
              <div className="grid gap-1.5">
                <Label>Importance</Label>
                <LevelSelect
                  label="Importance"
                  value={draft.importance}
                  onChange={(importance) => setDraft({ ...draft, importance })}
                />
              </div>
            </div>
            <Button type="submit" variant="secondary" disabled={!draft.title.trim()}>
              <Plus /> Add task
            </Button>
          </form>

          {tasks.length === 0 ? (
            <p className="rounded-lg border border-dashed border-border p-4 text-sm text-muted-foreground">
              No tasks yet. Add at least one to generate a plan.
            </p>
          ) : (
            <ul className="divide-y divide-border">
              {sortByPriority(tasks).map((t) => (
                <li key={t.id} className="flex items-start gap-3 py-3">
                  <Checkbox
                    className="mt-1"
                    checked={t.done}
                    aria-label={`Mark ${t.title} done`}
                    onCheckedChange={(c) =>
                      tasksStore.set((prev) =>
                        prev.map((x) => (x.id === t.id ? { ...x, done: c === true } : x)),
                      )
                    }
                  />
                  <div className="min-w-0 flex-1">
                    <p
                      className={
                        t.done
                          ? "text-sm text-muted-foreground line-through"
                          : "text-sm font-medium"
                      }
                    >
                      {t.title}
                    </p>
                    <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
                      <LevelBadge level={t.urgency} prefix="Urgency" />
                      <LevelBadge level={t.importance} prefix="Importance" />
                      <span>{t.minutes} min</span>
                      {t.deadline && <span>· due {t.deadline}</span>}
                    </div>
                  </div>
                  <Button
                    size="icon-sm"
                    variant="ghost"
                    aria-label={`Delete ${t.title}`}
                    onClick={() => tasksStore.set((prev) => prev.filter((x) => x.id !== t.id))}
                  >
                    <Trash2 />
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="flex min-w-0 flex-col gap-4">
          <div className="velvet-card grid gap-4 p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-lg font-semibold">Generate schedule</h2>
              <Tabs
                value={horizon}
                onValueChange={(v) => setHorizon(v === "weekly" ? "weekly" : "daily")}
              >
                <TabsList>
                  <TabsTrigger value="daily">Daily</TabsTrigger>
                  <TabsTrigger value="weekly">Weekly</TabsTrigger>
                </TabsList>
              </Tabs>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="grid gap-1.5">
                <Label htmlFor="work-start">Workday starts</Label>
                <Input
                  id="work-start"
                  type="time"
                  value={settings.workStart}
                  onChange={(e) => settingsStore.set((s) => ({ ...s, workStart: e.target.value }))}
                />
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="work-end">Workday ends</Label>
                <Input
                  id="work-end"
                  type="time"
                  value={settings.workEnd}
                  onChange={(e) => settingsStore.set((s) => ({ ...s, workEnd: e.target.value }))}
                />
              </div>
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="plan-notes">Anything else to consider? (optional)</Label>
              <Textarea
                id="plan-notes"
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="e.g. Meetings 2–3pm daily, I focus best in the morning"
              />
            </div>
            <Button
              variant="hero"
              disabled={!ready || loading || openTasks.length === 0}
              onClick={generate}
            >
              {loading ? <Spinner /> : <CalendarCheck />}
              {loading ? "Building your plan…" : plan ? "Regenerate plan" : "Generate plan"}
            </Button>
            {ready && openTasks.length === 0 && (
              <p className="text-xs text-muted-foreground">Add an open task first.</p>
            )}
            {loading && (
              <Shimmer className="text-sm">
                Prioritising tasks and fitting them into your hours…
              </Shimmer>
            )}
            {error && <ErrorNote message={error} onRetry={generate} />}
          </div>

          {plan && (
            <div className="velvet-card grid gap-5 p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-lg font-semibold capitalize">{plan.horizon} plan</h2>
                <div className="flex gap-2">
                  <CopyButton text={planToText(plan)} label="Copy plan" />
                  <Button size="sm" variant="ghost" onClick={() => planStore.set(null)}>
                    <Trash2 /> Clear
                  </Button>
                </div>
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="plan-overview">Overview</Label>
                <Textarea
                  id="plan-overview"
                  rows={3}
                  value={plan.overview}
                  onChange={(e) => updatePlan((p) => ({ ...p, overview: e.target.value }))}
                />
              </div>
              {plan.days.map((day) => (
                <div key={day.id} className="grid gap-2">
                  <h3 className="font-semibold text-primary-glow">{day.day}</h3>
                  {day.blocks.map((b) => (
                    <div
                      key={b.id}
                      className="grid gap-2 rounded-xl border border-border bg-background/40 p-3"
                    >
                      <div className="flex flex-wrap items-center gap-2">
                        <Checkbox
                          checked={b.done}
                          aria-label="Mark block done"
                          onCheckedChange={(c) => updateBlock(day.id, b.id, { done: c === true })}
                        />
                        <Input
                          aria-label="Time"
                          className="h-8 w-28"
                          value={b.time}
                          onChange={(e) => updateBlock(day.id, b.id, { time: e.target.value })}
                        />
                        <Input
                          aria-label="Activity"
                          className={`h-8 min-w-24 flex-1 ${b.done ? "line-through opacity-60" : ""}`}
                          value={b.title}
                          onChange={(e) => updateBlock(day.id, b.id, { title: e.target.value })}
                        />
                        <div className="w-24">
                          <LevelSelect
                            label="Priority"
                            value={b.priority}
                            onChange={(priority) => updateBlock(day.id, b.id, { priority })}
                          />
                        </div>
                        <Button
                          size="icon-sm"
                          variant="ghost"
                          aria-label="Remove block"
                          onClick={() =>
                            updatePlan((p) => ({
                              ...p,
                              days: p.days.map((d) =>
                                d.id === day.id
                                  ? { ...d, blocks: d.blocks.filter((x) => x.id !== b.id) }
                                  : d,
                              ),
                            }))
                          }
                        >
                          <Trash2 />
                        </Button>
                      </div>
                      <Input
                        aria-label="Notes"
                        className="h-8 text-muted-foreground"
                        value={b.notes}
                        placeholder="Notes"
                        onChange={(e) => updateBlock(day.id, b.id, { notes: e.target.value })}
                      />
                    </div>
                  ))}
                  <Button
                    size="sm"
                    variant="outline"
                    className="justify-self-start"
                    onClick={() =>
                      updatePlan((p) => ({
                        ...p,
                        days: p.days.map((d) =>
                          d.id === day.id
                            ? {
                                ...d,
                                blocks: [
                                  ...d.blocks,
                                  {
                                    id: uid(),
                                    time: "",
                                    title: "",
                                    priority: "medium",
                                    notes: "",
                                    done: false,
                                  },
                                ],
                              }
                            : d,
                        ),
                      }))
                    }
                  >
                    <Plus /> Add block
                  </Button>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </Page>
  );
}
