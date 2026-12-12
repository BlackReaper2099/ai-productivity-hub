import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowUpRight, CalendarCheck, MessagesSquare, Search } from "lucide-react";

import { LevelBadge, Page, PageHeader, SetupNotice } from "@/components/shared";
import { Button } from "@/components/ui/button";
import { activeModel, isConfigured, PROVIDERS } from "@/lib/ai";
import { researchStore, settingsStore, sortByPriority, tasksStore, threadsStore } from "@/lib/data";
import { useStore } from "@/lib/store";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Dashboard — AI Workplace Productivity Assistant" },
      {
        name: "description",
        content:
          "Your workday at a glance: priorities, deadlines and three AI tools for planning, research and writing.",
      },
      { property: "og:title", content: "Dashboard — AI Workplace Productivity Assistant" },
      {
        property: "og:description",
        content:
          "Your workday at a glance: priorities, deadlines and three AI tools for planning, research and writing.",
      },
    ],
  }),
  component: Dashboard,
});

const TOOLS = [
  {
    to: "/planner",
    icon: CalendarCheck,
    title: "AI Task Planner",
    text: "Turn your task list into a prioritised daily or weekly schedule you can edit.",
  },
  {
    to: "/research",
    icon: Search,
    title: "AI Research Assistant",
    text: "Give it a topic or a web page and get a summary, insights and next steps.",
  },
  {
    to: "/chat",
    icon: MessagesSquare,
    title: "AI Chatbot",
    text: "Draft emails and reports, brainstorm and solve problems in saved conversations.",
  },
] as const;

function Dashboard() {
  const settings = useStore(settingsStore);
  const tasks = useStore(tasksStore);
  const threads = useStore(threadsStore);
  const research = useStore(researchStore);

  const open = sortByPriority(tasks.filter((t) => !t.done));
  const nextDeadline = open
    .filter((t) => t.deadline)
    .map((t) => t.deadline)
    .sort()[0];
  const stats = [
    { label: "Open tasks", value: String(open.length) },
    {
      label: "Next deadline",
      value: nextDeadline
        ? new Date(`${nextDeadline}T00:00`).toLocaleDateString("en-US", {
            month: "short",
            day: "numeric",
          })
        : "—",
    },
    { label: "Conversations", value: String(threads.filter((t) => t.messages.length).length) },
    { label: "Research briefs", value: String(research.length) },
  ];

  return (
    <Page>
      <PageHeader
        eyebrow="Dashboard"
        title={settings.name ? `Welcome back, ${settings.name}` : "Your workday, organised"}
        description="Three focused AI tools for planning, research and writing — powered by your own API key and stored only in this browser."
      />

      {isConfigured(settings) ? (
        <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
          <span className="size-2 rounded-full bg-success" />
          Connected to {PROVIDERS[settings.provider].label} · model{" "}
          <span className="text-foreground">{activeModel(settings)}</span>
        </div>
      ) : (
        <SetupNotice />
      )}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {stats.map((s) => (
          <div key={s.label} className="velvet-card p-4">
            <p className="text-xs uppercase tracking-wider text-muted-foreground">{s.label}</p>
            <p className="mt-2 font-display text-3xl font-semibold">{s.value}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        {TOOLS.map((tool) => (
          <Link
            key={tool.to}
            to={tool.to}
            className="velvet-card group flex flex-col gap-3 p-5 transition hover:border-primary/60 hover:shadow-glow"
          >
            <div className="flex items-center justify-between">
              <span className="flex size-11 items-center justify-center rounded-xl bg-gradient-crimson text-primary-foreground shadow-glow">
                <tool.icon className="size-5" />
              </span>
              <ArrowUpRight className="size-5 text-muted-foreground transition group-hover:text-foreground" />
            </div>
            <h2 className="text-lg font-semibold">{tool.title}</h2>
            <p className="text-sm text-muted-foreground">{tool.text}</p>
          </Link>
        ))}
      </div>

      <section className="velvet-card p-5">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-lg font-semibold">Top priorities</h2>
          <Button asChild size="sm" variant="outline">
            <Link to="/planner">Open planner</Link>
          </Button>
        </div>
        {open.length === 0 ? (
          <p className="mt-4 text-sm text-muted-foreground">
            No open tasks yet. Add a few in the Task Planner to see them ranked here.
          </p>
        ) : (
          <ul className="mt-4 divide-y divide-border">
            {open.slice(0, 4).map((t) => (
              <li key={t.id} className="flex flex-wrap items-center gap-2 py-3 text-sm">
                <span className="min-w-0 flex-1 truncate font-medium">{t.title}</span>
                {t.deadline && (
                  <span className="text-xs text-muted-foreground">Due {t.deadline}</span>
                )}
                <LevelBadge level={t.urgency} prefix="Urgency" />
                <LevelBadge level={t.importance} prefix="Importance" />
              </li>
            ))}
          </ul>
        )}
      </section>
    </Page>
  );
}
