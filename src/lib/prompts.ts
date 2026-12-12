import type { AIMessage } from "./ai";
import type { Settings, Task } from "./data";

const today = () =>
  new Date().toLocaleDateString("en-US", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });

function profile(s: Settings) {
  return [
    s.name && `Name: ${s.name}`,
    s.role && `Role: ${s.role}`,
    `Preferred tone: ${s.tone || "Professional and concise"}`,
    `Working hours: ${s.workStart}–${s.workEnd}`,
  ]
    .filter(Boolean)
    .join("\n");
}

const taskLine = (t: Task) =>
  `- ${t.title} | deadline: ${t.deadline || "none"} | estimate: ${t.minutes} min | urgency: ${t.urgency} | importance: ${t.importance}`;

export function plannerPrompt(
  s: Settings,
  tasks: Task[],
  horizon: "daily" | "weekly",
  notes: string,
): AIMessage[] {
  return [
    {
      role: "system",
      content: `You are an expert workplace productivity planner. Build a realistic ${horizon} schedule from the user's own tasks.
Rules:
- Use ONLY the tasks provided; never invent work. You may add short breaks and one buffer block per day.
- Prioritise with the Eisenhower matrix: urgent+important first, important-not-urgent scheduled in focus time, urgent-not-important batched, the rest last. Never schedule a task after its deadline.
- Stay inside the working hours, respect time estimates, split tasks longer than 90 minutes, put demanding work earlier in the day.
- ${horizon === "daily" ? "Plan today only (one day)." : "Plan the next 5 working days starting today, spreading work by deadline."}
- If everything cannot fit, say what to defer in the overview.
Respond with ONLY a JSON object, no markdown, in this exact shape:
{"overview":"2-3 sentences on the prioritisation logic and any risks","days":[{"day":"Weekday, Month D","blocks":[{"time":"HH:MM–HH:MM","title":"string","priority":"high|medium|low","notes":"one short, specific tip or reason"}]}]}`,
    },
    {
      role: "user",
      content: `Today is ${today()}.
User profile:
${profile(s)}

Tasks:
${tasks.map(taskLine).join("\n")}

Extra constraints from the user: ${notes.trim() || "none"}`,
    },
  ];
}

export function researchPrompt(
  s: Settings,
  topic: string,
  pageText: string | null,
  focus: string,
): AIMessage[] {
  return [
    {
      role: "system",
      content: `You are a rigorous workplace research analyst. Produce a briefing the user can act on.
Rules:
- ${pageText ? "Base the briefing strictly on the SOURCE TEXT provided. Do not add facts that are not in it; if it is thin, say so." : "No source text is available: rely on your general knowledge, be explicit about uncertainty, and never fabricate statistics, quotes or citations."}
- Be specific to the topic. No filler, no generic advice.
- Tailor recommendations to the user's role when it is given.
Respond with ONLY a JSON object, no markdown fences, in this exact shape:
{"summary":"3-5 detailed paragraphs separated by \\n\\n","insights":["5-7 specific key insights"],"recommendations":["4-6 concrete, actionable next steps, each starting with a verb"]}`,
    },
    {
      role: "user",
      content: `Today is ${today()}.
User profile:
${profile(s)}

Research request: ${topic}
Specific angle or question: ${focus.trim() || "none"}
${pageText ? `\nSOURCE TEXT:\n"""\n${pageText}\n"""` : ""}`,
    },
  ];
}

export function chatSystemPrompt(s: Settings, openTasks: Task[]): string {
  return `You are a workplace assistant inside the "AI Workplace Productivity Assistant" app. You help with emails, reports, brainstorming, research and problem-solving.
Today is ${today()}.

User profile:
${profile(s)}

The user's open tasks (use them when relevant, do not recite them unprompted):
${openTasks.length ? openTasks.slice(0, 15).map(taskLine).join("\n") : "none saved"}

How to respond:
- Use the conversation so far; build on earlier messages rather than restarting.
- Be specific and directly usable: write the actual email, outline or analysis, not advice about how to write it.
- Ask one short clarifying question only when a missing detail would change the answer; otherwise state your assumption and proceed.
- Format with markdown: short headings, bullets and tables where they help. Put drafts the user will copy (emails, messages) in a clearly separated block.
- Never invent facts, figures, names or sources. Say when you are unsure and what to verify.`;
}

export const SUGGESTED_PROMPTS = [
  "Draft a polite follow-up email for a proposal I sent last week",
  "Turn my open tasks into a short status report for my manager",
  "Brainstorm 8 ways to make our weekly team meeting shorter",
  "Help me structure a one-page project proposal",
  "I'm behind on a deadline — help me plan how to tell stakeholders",
];
