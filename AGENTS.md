<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `get_connector_setup_url` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules

- The app is browser-only: no server functions, database or auth. Why: the owner required a frontend-only product.
- AI calls go straight from the browser to the provider the user picked, through `src/lib/ai.ts` only, using the key the user saved in Settings. Why: one place owns the key, streaming and error mapping, and no key is ever shipped in code. (This overrides the gateway note above for this project; `LOVABLE_API_KEY` is not used.)
- Every prompt lives in `src/lib/prompts.ts`; planner and research answers are requested as JSON and parsed with `extractJson`. Why: structured, editable output instead of free text.
- Saved data uses `createStore` in `src/lib/store.ts` (localStorage + `useSyncExternalStore`); never read localStorage during render. Why: avoids hydration mismatches.
- Without a configured key, tools render `SetupNotice` and never show placeholder or canned AI output.
- Chat threads are addressed by URL (`/chat/$threadId`); the chat window is client-only and keyed by thread id.
