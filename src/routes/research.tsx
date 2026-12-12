import { createFileRoute } from "@tanstack/react-router";
import { Search, Trash2 } from "lucide-react";
import { useState, type FormEvent } from "react";

import { Shimmer } from "@/components/ai-elements/shimmer";
import { CopyButton, ErrorNote, Page, PageHeader, SetupNotice } from "@/components/shared";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { AIError, errorMessage, extractJson, isConfigured, streamCompletion } from "@/lib/ai";
import { researchStore, settingsStore, uid, type Research } from "@/lib/data";
import { researchPrompt } from "@/lib/prompts";
import { useStore } from "@/lib/store";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/research")({
  head: () => ({
    meta: [
      { title: "AI Research Assistant — AI Workplace Productivity Assistant" },
      {
        name: "description",
        content:
          "Enter a topic or a web page address and get a detailed summary, key insights and actionable recommendations.",
      },
      {
        property: "og:title",
        content: "AI Research Assistant — AI Workplace Productivity Assistant",
      },
      {
        property: "og:description",
        content:
          "Enter a topic or a web page address and get a detailed summary, key insights and actionable recommendations.",
      },
    ],
  }),
  component: ResearchPage,
});

const URL_RE = /^(https?:\/\/)?([\w-]+\.)+[a-z]{2,}(\/\S*)?$/i;
const toList = (v: unknown) =>
  Array.isArray(v) ? v.map((x) => `• ${String(x)}`).join("\n") : String(v ?? "");

// No server here, so pages are read through Jina's public reader, which returns a page as plain text.
async function readPage(url: string): Promise<string> {
  const full = /^https?:\/\//i.test(url) ? url : `https://${url}`;
  try {
    const res = await fetch(`https://r.jina.ai/${full}`);
    if (!res.ok) throw new Error(String(res.status));
    const text = (await res.text()).trim();
    if (text.length < 200) throw new Error("short");
    return text.slice(0, 20000);
  } catch {
    throw new AIError(
      "network",
      "Couldn't read that web page. Paste its text into the box below and try again.",
    );
  }
}

const SECTIONS = [
  { key: "summary", title: "Summary", rows: 10 },
  { key: "insights", title: "Key insights", rows: 8 },
  { key: "recommendations", title: "Actionable recommendations", rows: 8 },
] as const;

function ResearchPage() {
  const settings = useStore(settingsStore);
  const history = useStore(researchStore);
  const ready = isConfigured(settings);

  const [source, setSource] = useState("");
  const [focus, setFocus] = useState("");
  const [pasted, setPasted] = useState("");
  const [stage, setStage] = useState<"" | "reading" | "analysing">("");
  const [error, setError] = useState("");
  const [activeId, setActiveId] = useState<string | null>(null);

  const active = history.find((r) => r.id === activeId) ?? history[0];
  const isUrl = URL_RE.test(source.trim());

  const run = async (e?: FormEvent) => {
    e?.preventDefault();
    const topic = source.trim();
    if (!topic) return;
    setError("");
    try {
      let pageText: string | null = pasted.trim() ? pasted.trim().slice(0, 20000) : null;
      if (!pageText && isUrl) {
        setStage("reading");
        pageText = await readPage(topic);
      }
      setStage("analysing");
      const raw = await streamCompletion({
        messages: researchPrompt(settings, topic, pageText, focus),
      });
      const parsed = extractJson<{
        summary?: unknown;
        insights?: unknown;
        recommendations?: unknown;
      }>(raw);
      const result: Research = {
        id: uid(),
        createdAt: Date.now(),
        source: topic,
        summary: String(parsed.summary ?? ""),
        insights: toList(parsed.insights),
        recommendations: toList(parsed.recommendations),
      };
      researchStore.set((prev) => [result, ...prev].slice(0, 12));
      setActiveId(result.id);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setStage("");
    }
  };

  const patch = (id: string, key: (typeof SECTIONS)[number]["key"], value: string) =>
    researchStore.set((prev) => prev.map((r) => (r.id === id ? { ...r, [key]: value } : r)));

  return (
    <Page>
      <PageHeader
        eyebrow="Research Assistant"
        title="Research any topic or web page"
        description="Get a detailed summary, the key insights and concrete next steps. Every section is editable and ready to copy."
      />
      {!ready && <SetupNotice />}

      <form onSubmit={run} className="velvet-card grid gap-4 p-5">
        <div className="grid gap-1.5">
          <Label htmlFor="research-source">Topic or web page address</Label>
          <Input
            id="research-source"
            value={source}
            onChange={(e) => setSource(e.target.value)}
            placeholder="e.g. Hybrid work policies for small teams — or https://example.com/article"
          />
          {isUrl && !pasted.trim() && (
            <p className="text-xs text-muted-foreground">
              The page will be fetched through the public Jina Reader service so the AI can read it.
            </p>
          )}
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          <div className="grid gap-1.5">
            <Label htmlFor="research-focus">What do you want to learn? (optional)</Label>
            <Textarea
              id="research-focus"
              rows={3}
              value={focus}
              onChange={(e) => setFocus(e.target.value)}
              placeholder="e.g. Costs, risks and what to pilot first"
            />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="research-paste">Paste source text (optional)</Label>
            <Textarea
              id="research-paste"
              rows={3}
              value={pasted}
              onChange={(e) => setPasted(e.target.value)}
              placeholder="Paste an article or notes to base the briefing strictly on them"
            />
          </div>
        </div>
        <Button
          type="submit"
          variant="hero"
          className="justify-self-start"
          disabled={!ready || !source.trim() || stage !== ""}
        >
          {stage ? <Spinner /> : <Search />}
          {stage ? "Researching…" : "Research"}
        </Button>
        {stage && (
          <Shimmer className="text-sm">
            {stage === "reading" ? "Reading the web page…" : "Analysing and writing your briefing…"}
          </Shimmer>
        )}
        {error && <ErrorNote message={error} onRetry={() => void run()} />}
      </form>

      {active && (
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_16rem]">
          <section className="grid gap-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="min-w-0 truncate text-lg font-semibold">{active.source}</h2>
              <CopyButton
                label="Copy all"
                text={SECTIONS.map((s) => `${s.title}\n${active[s.key]}`).join("\n\n")}
              />
            </div>
            {SECTIONS.map((s) => (
              <div key={s.key} className="velvet-card grid gap-3 p-5">
                <div className="flex items-center justify-between gap-2">
                  <Label htmlFor={`research-${s.key}`} className="text-base font-semibold">
                    {s.title}
                  </Label>
                  <CopyButton text={active[s.key]} />
                </div>
                <Textarea
                  id={`research-${s.key}`}
                  rows={s.rows}
                  className="leading-relaxed"
                  value={active[s.key]}
                  onChange={(e) => patch(active.id, s.key, e.target.value)}
                />
              </div>
            ))}
          </section>
          <aside className="velvet-card h-fit p-4">
            <h2 className="text-sm font-semibold">Saved briefs</h2>
            <ul className="mt-3 grid gap-1">
              {history.map((r) => (
                <li
                  key={r.id}
                  className={cn(
                    "flex items-center gap-1 rounded-lg",
                    r.id === active.id && "bg-accent",
                  )}
                >
                  <button
                    type="button"
                    onClick={() => setActiveId(r.id)}
                    className="min-w-0 flex-1 cursor-pointer truncate px-3 py-2 text-left text-sm"
                  >
                    {r.source}
                  </button>
                  <Button
                    size="icon-sm"
                    variant="ghost"
                    aria-label={`Delete ${r.source}`}
                    onClick={() => researchStore.set((prev) => prev.filter((x) => x.id !== r.id))}
                  >
                    <Trash2 />
                  </Button>
                </li>
              ))}
            </ul>
          </aside>
        </div>
      )}
    </Page>
  );
}
