// Snippets: `send_input` actions from the config ("tasks"), saved from the terminal.
import { invoke } from "@tauri-apps/api/core";
import type { App } from "./state.svelte";
import type { UserAction } from "./commands";

export const tasks = (app: App): UserAction[] => app.userActions.filter((a) => a.spec.command === "send_input" && typeof a.spec.input === "string");

/** Save the selection (or the command being typed) as a snippet in config.toml. */
export async function saveSnippet(app: App) {
  const s = app.session;
  const text = (s?.term.getSelection() || s?.shell.currentCommandLine() || "").trim();
  if (!s || !text) {
    app.toast("Select text or type a command to save it as a snippet.", "warn");
    return false;
  }
  const name = await app.promptText("Save snippet", text.split("\n")[0].slice(0, 40), "Snippet name");
  s.focus();
  if (!name) return;
  try {
    const value = { name, command: "send_input", input: text };
    await invoke("config_update", { ops: [{ op: "insert", path: ["action"], value }] });
    app.toast(`Snippet "${name}" saved`);
  } catch (e) {
    app.toast(`Cannot save snippet: ${e}`, "error");
  }
}
