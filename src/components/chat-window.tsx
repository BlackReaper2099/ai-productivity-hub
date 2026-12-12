import { useNavigate } from "@tanstack/react-router";
import { Copy } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";

import {
  Conversation,
  ConversationContent,
  ConversationEmptyState,
  ConversationScrollButton,
} from "@/components/ai-elements/conversation";
import {
  Message,
  MessageAction,
  MessageActions,
  MessageContent,
  MessageResponse,
} from "@/components/ai-elements/message";
import {
  PromptInput,
  PromptInputFooter,
  PromptInputSubmit,
  PromptInputTextarea,
  type PromptInputMessage,
} from "@/components/ai-elements/prompt-input";
import { Shimmer } from "@/components/ai-elements/shimmer";
import { Suggestion } from "@/components/ai-elements/suggestion";
import { BrandMark } from "@/components/brand-mark";
import { Disclaimer, ErrorNote, SetupNotice } from "@/components/shared";
import { Button } from "@/components/ui/button";
import { copyText } from "@/lib/copy";
import { errorMessage, isConfigured, streamCompletion, type AIMessage } from "@/lib/ai";
import {
  ensureEmptyThread,
  settingsStore,
  tasksStore,
  threadsStore,
  uid,
  type ChatMessage,
} from "@/lib/data";
import { chatSystemPrompt, SUGGESTED_PROMPTS } from "@/lib/prompts";
import { useStore } from "@/lib/store";

type Status = "ready" | "submitted" | "streaming" | "error";

function appendMessage(threadId: string, message: ChatMessage) {
  threadsStore.set((prev) =>
    prev.map((t) =>
      t.id === threadId
        ? {
            ...t,
            updatedAt: Date.now(),
            title:
              t.messages.length === 0 && message.role === "user"
                ? message.text.slice(0, 60)
                : t.title,
            messages: [...t.messages, message],
          }
        : t,
    ),
  );
}

export default function ChatWindow({ threadId }: { threadId: string }) {
  const threads = useStore(threadsStore);
  const settings = useStore(settingsStore);
  const thread = threads.find((t) => t.id === threadId);
  const ready = isConfigured(settings);
  const navigate = useNavigate();

  const [status, setStatus] = useState<Status>("ready");
  const [streamText, setStreamText] = useState("");
  const [error, setError] = useState("");
  const abortRef = useRef<AbortController | null>(null);
  const inputRef = useRef<HTMLTextAreaElement | null>(null);
  const busy = status === "submitted" || status === "streaming";

  useEffect(() => {
    inputRef.current?.focus();
  }, [status, threadId]);

  useEffect(() => () => abortRef.current?.abort(), []);

  const run = useCallback(async () => {
    const current = threadsStore.get().find((t) => t.id === threadId);
    if (!current) return;
    const messages: AIMessage[] = [
      {
        role: "system",
        content: chatSystemPrompt(
          settingsStore.get(),
          tasksStore.get().filter((t) => !t.done),
        ),
      },
      ...current.messages.map((m) => ({ role: m.role, content: m.text })),
    ];
    const controller = new AbortController();
    abortRef.current = controller;
    setError("");
    setStreamText("");
    setStatus("submitted");
    let partial = "";
    try {
      const full = await streamCompletion({
        messages,
        signal: controller.signal,
        onDelta: (text) => {
          partial = text;
          setStreamText(text);
          setStatus("streaming");
        },
      });
      appendMessage(threadId, { id: uid(), role: "assistant", text: full });
      setStatus("ready");
    } catch (e) {
      if (controller.signal.aborted) {
        // Stopped by the user or by leaving the page: keep what was written so far.
        if (partial.trim())
          appendMessage(threadId, { id: uid(), role: "assistant", text: partial });
        setStatus("ready");
      } else {
        setError(errorMessage(e));
        setStatus("error");
      }
    } finally {
      setStreamText("");
    }
  }, [threadId]);

  const send = (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || busy || !ready) return;
    appendMessage(threadId, { id: uid(), role: "user", text: trimmed });
    void run();
  };

  if (!thread) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-4 p-8 text-center">
        <h1 className="text-xl font-semibold">Conversation not found</h1>
        <p className="max-w-sm text-sm text-muted-foreground">
          It may have been deleted or saved in a different browser.
        </p>
        <Button
          variant="hero"
          onClick={() =>
            void navigate({ to: "/chat/$threadId", params: { threadId: ensureEmptyThread() } })
          }
        >
          Start a new chat
        </Button>
      </div>
    );
  }

  const awaitingReply = thread.messages.at(-1)?.role === "user";

  return (
    <div className="flex h-full min-h-0 flex-col">
      <Conversation className="min-h-0 flex-1">
        <ConversationContent className="mx-auto w-full max-w-3xl gap-6 px-4 py-6">
          {thread.messages.length === 0 ? (
            <ConversationEmptyState className="gap-5 py-10">
              <BrandMark className="size-14" />
              <div>
                <h1 className="text-2xl font-semibold text-gradient">
                  How can I help with work today?
                </h1>
                <p className="mt-2 text-sm text-muted-foreground">
                  Emails, reports, brainstorming, research and problem-solving — I know your open
                  tasks and preferences.
                </p>
              </div>
              {ready ? (
                <div className="flex max-w-2xl flex-wrap justify-center gap-2">
                  {SUGGESTED_PROMPTS.map((p) => (
                    <Suggestion
                      key={p}
                      suggestion={p}
                      onClick={send}
                      className="h-auto whitespace-normal py-2 text-left"
                    />
                  ))}
                </div>
              ) : (
                <div className="w-full max-w-xl text-left">
                  <SetupNotice />
                </div>
              )}
            </ConversationEmptyState>
          ) : (
            thread.messages.map((m) => (
              <Message key={m.id} from={m.role}>
                <MessageContent className="group-[.is-user]:bg-primary group-[.is-user]:text-primary-foreground">
                  {m.role === "assistant" ? (
                    <MessageResponse>{m.text}</MessageResponse>
                  ) : (
                    <p className="whitespace-pre-wrap">{m.text}</p>
                  )}
                </MessageContent>
                {m.role === "assistant" && (
                  <MessageActions>
                    <MessageAction
                      tooltip="Copy"
                      label="Copy answer"
                      onClick={() => void copyText(m.text)}
                    >
                      <Copy className="size-4" />
                    </MessageAction>
                  </MessageActions>
                )}
              </Message>
            ))
          )}
          {status === "submitted" && <Shimmer className="text-sm">Thinking…</Shimmer>}
          {status === "streaming" && (
            <Message from="assistant">
              <MessageContent>
                <MessageResponse>{streamText}</MessageResponse>
              </MessageContent>
            </Message>
          )}
          {status === "error" && (
            <ErrorNote message={error} {...(awaitingReply ? { onRetry: () => void run() } : {})} />
          )}
          {thread.messages.length > 0 && !ready && <SetupNotice />}
        </ConversationContent>
        <ConversationScrollButton />
      </Conversation>

      <div className="mx-auto grid w-full max-w-3xl gap-2 px-4 pb-4">
        <PromptInput
          onSubmit={(message: PromptInputMessage) => send(message.text ?? "")}
          className="rounded-2xl bg-card shadow-velvet"
        >
          <PromptInputTextarea
            ref={inputRef}
            autoFocus
            disabled={!ready}
            placeholder={
              ready
                ? "Ask for an email draft, a report outline, ideas…"
                : "Add your API key in Settings to start chatting"
            }
          />
          <PromptInputFooter className="justify-end">
            <PromptInputSubmit
              status={status}
              disabled={!ready}
              onStop={() => abortRef.current?.abort()}
            />
          </PromptInputFooter>
        </PromptInput>
        <Disclaimer compact />
      </div>
    </div>
  );
}
