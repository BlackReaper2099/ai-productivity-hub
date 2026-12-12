import { createFileRoute } from "@tanstack/react-router";
import { Eye, EyeOff, PlugZap, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { ErrorNote, Page, PageHeader } from "@/components/shared";
import { Button } from "@/components/ui/button";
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
import { activeModel, errorMessage, isConfigured, listModels, PROVIDERS } from "@/lib/ai";
import {
  planStore,
  researchStore,
  settingsStore,
  tasksStore,
  threadsStore,
  type ProviderId,
  type Settings,
} from "@/lib/data";
import { useStore } from "@/lib/store";

export const Route = createFileRoute("/settings")({
  head: () => ({
    meta: [
      { title: "Settings — AI Workplace Productivity Assistant" },
      {
        name: "description",
        content:
          "Connect your own AI API key, choose a model and set your work preferences. Everything stays in your browser.",
      },
      { property: "og:title", content: "Settings — AI Workplace Productivity Assistant" },
      {
        property: "og:description",
        content:
          "Connect your own AI API key, choose a model and set your work preferences. Everything stays in your browser.",
      },
    ],
  }),
  component: SettingsPage,
});

const PROVIDER_IDS = Object.keys(PROVIDERS) as ProviderId[];

function SettingsPage() {
  const settings = useStore(settingsStore);
  const provider = PROVIDERS[settings.provider];
  const [show, setShow] = useState(false);
  const [testing, setTesting] = useState(false);
  const [models, setModels] = useState<string[]>([]);
  const [error, setError] = useState("");
  const [confirmClear, setConfirmClear] = useState(false);

  const update = (patch: Partial<Settings>) => settingsStore.set((s) => ({ ...s, ...patch }));

  const test = async () => {
    setError("");
    setTesting(true);
    try {
      const list = await listModels(settings);
      setModels(list);
      toast.success(`Connected to ${provider.label} — ${list.length} models available`);
    } catch (e) {
      setModels([]);
      setError(errorMessage(e));
    } finally {
      setTesting(false);
    }
  };

  const modelMissing = models.length > 0 && !models.includes(activeModel(settings));

  return (
    <Page className="max-w-3xl">
      <PageHeader
        eyebrow="Settings"
        title="AI connection & preferences"
        description="Changes are saved automatically in this browser."
      />

      <section className="velvet-card grid gap-4 p-5">
        <h2 className="text-lg font-semibold">AI connection</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="grid gap-1.5">
            <Label>Provider</Label>
            <Select
              value={settings.provider}
              onValueChange={(v) => {
                update({ provider: v as ProviderId, model: "" });
                setModels([]);
                setError("");
              }}
            >
              <SelectTrigger aria-label="Provider">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {PROVIDER_IDS.map((id) => (
                  <SelectItem key={id} value={id}>
                    {PROVIDERS[id].label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="model">Model</Label>
            <Input
              id="model"
              list="model-options"
              value={settings.model}
              onChange={(e) => update({ model: e.target.value })}
              placeholder={`${provider.defaultModel} (default)`}
              autoComplete="off"
            />
            <datalist id="model-options">
              {models.map((m) => (
                <option key={m} value={m} />
              ))}
            </datalist>
          </div>
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="api-key">API key</Label>
          <div className="flex gap-2">
            <Input
              id="api-key"
              type={show ? "text" : "password"}
              value={settings.apiKey}
              onChange={(e) => update({ apiKey: e.target.value })}
              placeholder={provider.keyHint}
              autoComplete="off"
              spellCheck={false}
            />
            <Button
              type="button"
              size="icon"
              variant="outline"
              aria-label={show ? "Hide key" : "Show key"}
              onClick={() => setShow((s) => !s)}
            >
              {show ? <EyeOff /> : <Eye />}
            </Button>
          </div>
          <p className="text-xs text-muted-foreground">
            Get a key at{" "}
            <a
              className="text-primary-glow underline underline-offset-2"
              href={provider.keyUrl}
              target="_blank"
              rel="noreferrer"
            >
              {provider.keyUrl.replace("https://", "")}
            </a>
            . It is stored only in this browser and sent directly to {provider.label} — never to us.
            Use a key with a spending limit and remove it on shared computers.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="hero" disabled={!isConfigured(settings) || testing} onClick={test}>
            {testing ? <Spinner /> : <PlugZap />}
            Test connection & load models
          </Button>
          <Button
            variant="outline"
            disabled={!settings.apiKey}
            onClick={() => {
              update({ apiKey: "" });
              setModels([]);
            }}
          >
            <Trash2 /> Remove key
          </Button>
        </div>
        {models.length > 0 && !modelMissing && (
          <p className="text-sm text-success">Connected. Using model {activeModel(settings)}.</p>
        )}
        {modelMissing && (
          <p className="text-sm text-warning">
            “{activeModel(settings)}” isn't available for this key. Click the Model field and pick
            one from the list.
          </p>
        )}
        {error && <ErrorNote message={error} onRetry={test} />}
      </section>

      <section className="velvet-card grid gap-4 p-5">
        <h2 className="text-lg font-semibold">About you</h2>
        <p className="-mt-2 text-sm text-muted-foreground">
          Used to personalise plans, research and chat answers.
        </p>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="grid gap-1.5">
            <Label htmlFor="name">Name</Label>
            <Input
              id="name"
              value={settings.name}
              onChange={(e) => update({ name: e.target.value })}
              placeholder="e.g. Alex"
            />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="role">Role</Label>
            <Input
              id="role"
              value={settings.role}
              onChange={(e) => update({ role: e.target.value })}
              placeholder="e.g. Marketing manager"
            />
          </div>
          <div className="grid gap-1.5 sm:col-span-2">
            <Label htmlFor="tone">Preferred writing tone</Label>
            <Input
              id="tone"
              value={settings.tone}
              onChange={(e) => update({ tone: e.target.value })}
              placeholder="e.g. Professional and concise"
            />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="start">Workday starts</Label>
            <Input
              id="start"
              type="time"
              value={settings.workStart}
              onChange={(e) => update({ workStart: e.target.value })}
            />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="end">Workday ends</Label>
            <Input
              id="end"
              type="time"
              value={settings.workEnd}
              onChange={(e) => update({ workEnd: e.target.value })}
            />
          </div>
        </div>
      </section>

      <section className="velvet-card grid gap-3 p-5">
        <h2 className="text-lg font-semibold">Your data</h2>
        <p className="text-sm text-muted-foreground">
          Tasks, plans, research briefs and conversations are saved in this browser only. Clearing
          them cannot be undone.
        </p>
        <div className="flex flex-wrap gap-2">
          {confirmClear ? (
            <>
              <Button
                variant="destructive"
                onClick={() => {
                  tasksStore.set([]);
                  planStore.set(null);
                  researchStore.set([]);
                  threadsStore.set([]);
                  setConfirmClear(false);
                  toast.success("Saved tasks, plans, briefs and chats were cleared");
                }}
              >
                Yes, clear everything
              </Button>
              <Button variant="outline" onClick={() => setConfirmClear(false)}>
                Cancel
              </Button>
            </>
          ) : (
            <Button variant="outline" onClick={() => setConfirmClear(true)}>
              <Trash2 /> Clear tasks, plans, briefs and chats
            </Button>
          )}
        </div>
      </section>
    </Page>
  );
}
