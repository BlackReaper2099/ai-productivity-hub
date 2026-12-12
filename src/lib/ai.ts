import { settingsStore, type ProviderId, type Settings } from "./data";

// The key the user enters is kept in this browser's localStorage and sent only to the
// provider they picked. Nothing is hardcoded and there is no server in between.
export const PROVIDERS: Record<
  ProviderId,
  { label: string; baseUrl: string; defaultModel: string; keyUrl: string; keyHint: string }
> = {
  openai: {
    label: "OpenAI",
    baseUrl: "https://api.openai.com/v1",
    defaultModel: "gpt-4o-mini",
    keyUrl: "https://platform.openai.com/api-keys",
    keyHint: "sk-…",
  },
  gemini: {
    label: "Google Gemini",
    baseUrl: "https://generativelanguage.googleapis.com/v1beta/openai",
    defaultModel: "gemini-2.5-flash",
    keyUrl: "https://aistudio.google.com/apikey",
    keyHint: "AIza…",
  },
  openrouter: {
    label: "OpenRouter",
    baseUrl: "https://openrouter.ai/api/v1",
    defaultModel: "openai/gpt-4o-mini",
    keyUrl: "https://openrouter.ai/keys",
    keyHint: "sk-or-v1-…",
  },
};

export type AIErrorKind = "config" | "auth" | "rate" | "model" | "network" | "provider" | "parse";

export class AIError extends Error {
  kind: AIErrorKind;
  constructor(kind: AIErrorKind, message: string) {
    super(message);
    this.kind = kind;
  }
}

export const isConfigured = (s: Settings) => s.apiKey.trim().length > 0;
export const activeModel = (s: Settings) => s.model.trim() || PROVIDERS[s.provider].defaultModel;

export interface AIMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

async function readError(res: Response): Promise<AIError> {
  let detail = "";
  try {
    const body: unknown = await res.json();
    const first = Array.isArray(body) ? body[0] : body;
    const err = (first as { error?: { message?: string } | string } | undefined)?.error;
    detail = typeof err === "string" ? err : (err?.message ?? "");
  } catch {
    detail = "";
  }
  const tail = detail ? ` (${detail})` : "";
  if (res.status === 401 || res.status === 403)
    return new AIError("auth", `Your API key was rejected. Check it in Settings.${tail}`);
  if (res.status === 429)
    return new AIError(
      "rate",
      `The AI provider is limiting requests or your account is out of credit. Try again shortly.${tail}`,
    );
  if (res.status === 404 || /model/i.test(detail))
    return new AIError(
      "model",
      `The selected model isn't available for this key. Pick another model in Settings.${tail}`,
    );
  return new AIError("provider", `The AI provider returned an error (${res.status}).${tail}`);
}

function request(path: string, init: RequestInit, settings: Settings) {
  if (!isConfigured(settings))
    throw new AIError("config", "AI is not set up yet. Add your API key in Settings.");
  return fetch(`${PROVIDERS[settings.provider].baseUrl}${path}`, {
    ...init,
    headers: { ...init.headers, Authorization: `Bearer ${settings.apiKey.trim()}` },
  }).catch((e: unknown) => {
    if (e instanceof DOMException && e.name === "AbortError") throw e;
    throw new AIError(
      "network",
      "Couldn't reach the AI provider. Check your internet connection and try again.",
    );
  });
}

/** Streams a reply and resolves with the full text. `onDelta` receives the text so far. */
export async function streamCompletion(opts: {
  messages: AIMessage[];
  onDelta?: (fullText: string) => void;
  signal?: AbortSignal;
  settings?: Settings;
}): Promise<string> {
  const settings = opts.settings ?? settingsStore.get();
  const res = await request(
    "/chat/completions",
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ model: activeModel(settings), messages: opts.messages, stream: true }),
      ...(opts.signal ? { signal: opts.signal } : {}),
    },
    settings,
  );
  if (!res.ok) throw await readError(res);
  if (!res.body) throw new AIError("provider", "The AI provider sent an empty response.");

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let text = "";
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop() ?? "";
    for (const raw of lines) {
      const line = raw.trim();
      if (!line.startsWith("data:")) continue;
      const payload = line.slice(5).trim();
      if (!payload || payload === "[DONE]") continue;
      try {
        const chunk = JSON.parse(payload) as {
          choices?: { delta?: { content?: string | null } }[];
          error?: { message?: string };
        };
        if (chunk.error)
          throw new AIError(
            "provider",
            chunk.error.message ?? "The AI provider reported an error.",
          );
        const delta = chunk.choices?.[0]?.delta?.content;
        if (delta) {
          text += delta;
          opts.onDelta?.(text);
        }
      } catch (e) {
        if (e instanceof AIError) throw e;
      }
    }
  }
  if (!text.trim())
    throw new AIError(
      "provider",
      "The AI returned an empty answer. Try again or pick another model.",
    );
  return text;
}

export async function listModels(settings: Settings): Promise<string[]> {
  const res = await request("/models", { method: "GET" }, settings);
  if (!res.ok) throw await readError(res);
  const body = (await res.json()) as { data?: { id?: string }[] };
  return (body.data ?? [])
    .map((m) => (m.id ?? "").replace(/^models\//, ""))
    .filter(Boolean)
    .sort();
}

/** Pulls the JSON object out of a model reply, tolerating code fences and stray prose. */
export function extractJson<T>(text: string): T {
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start === -1 || end <= start)
    throw new AIError("parse", "The AI answer wasn't in the expected format. Please try again.");
  try {
    return JSON.parse(text.slice(start, end + 1)) as T;
  } catch {
    throw new AIError("parse", "The AI answer wasn't in the expected format. Please try again.");
  }
}

export const errorMessage = (e: unknown) =>
  e instanceof AIError ? e.message : "Something went wrong. Please try again.";
