import "server-only";
import { spawn } from "node:child_process";
import { existsSync, readdirSync } from "node:fs";
import os from "node:os";
import path from "node:path";

/**
 * Runs Claude Code headless (`claude -p`) on this machine, logged in with your own Claude
 * subscription: no API key, no per-call cost. Only for local development, where you click
 * the button yourself. On Vercel there is no `claude` binary and no login, and the
 * subscription is for personal use, not for automations that run without you.
 */
export function isClaudeCliEnabled() {
  return process.env.NODE_ENV === "development" && process.env.CLAUDE_CLI !== "off";
}

export class ClaudeCliError extends Error {}

/** CLAUDE_CLI_PATH, else the native install, else the copy bundled with the VS Code extension. */
function claudeBinary() {
  if (process.env.CLAUDE_CLI_PATH) return process.env.CLAUDE_CLI_PATH;
  const exe = process.platform === "win32" ? "claude.exe" : "claude";
  const native = path.join(os.homedir(), ".local", "bin", exe);
  if (existsSync(native)) return native;
  for (const dir of [".vscode", ".vscode-insiders", ".cursor"]) {
    const root = path.join(os.homedir(), dir, "extensions");
    if (!existsSync(root)) continue;
    const newest = readdirSync(root)
      .filter((n) => n.startsWith("anthropic.claude-code-"))
      .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }))
      .reverse()
      .map((n) => path.join(root, n, "resources", "native-binary", exe))
      .find((p) => existsSync(p));
    if (newest) return newest;
  }
  return exe; // hope it is on the PATH
}

const TIMEOUT_MS = 5 * 60 * 1000;

/**
 * One prompt in, the structured JSON (matching `schema`) out. The prompt goes over stdin,
 * all tools are off (the founder's answers are untrusted text) and no project settings,
 * MCP servers or sessions are loaded or saved.
 */
export function runClaudeCli<T>({
  system,
  prompt,
  schema,
  model = "opus",
}: {
  system: string;
  prompt: string;
  schema: object;
  model?: string;
}): Promise<T> {
  const bin = claudeBinary();
  // z.toJSONSchema() adds "$schema": draft 2020-12, which the CLI's validator does not know
  // and rejects ("no schema with key or ref"). The schema itself is fine without it.
  const cliSchema: Record<string, unknown> = { ...schema };
  delete cliSchema.$schema;
  const args = [
    "-p",
    "--output-format", "json",
    "--json-schema", JSON.stringify(cliSchema),
    "--system-prompt", system,
    "--model", model,
    "--tools", "",
    "--strict-mcp-config",
    "--setting-sources", "",
    "--no-session-persistence",
  ];

  return new Promise((resolve, reject) => {
    const child = spawn(bin, args, { cwd: os.tmpdir(), windowsHide: true });
    let out = "";
    let err = "";
    const timer = setTimeout(() => {
      child.kill();
      reject(new ClaudeCliError("Claude Code took longer than 5 minutes. Try again."));
    }, TIMEOUT_MS);

    child.stdout.on("data", (d) => (out += d));
    child.stderr.on("data", (d) => (err += d));
    child.on("error", (e: NodeJS.ErrnoException) => {
      clearTimeout(timer);
      reject(
        new ClaudeCliError(
          e.code === "ENOENT"
            ? `Claude Code not found (${bin}). Install it, or set CLAUDE_CLI_PATH in .env.local.`
            : `Could not start Claude Code: ${e.message}`,
        ),
      );
    });
    child.on("close", (code) => {
      clearTimeout(timer);
      let json: { is_error?: boolean; result?: string; structured_output?: T } | null = null;
      try {
        json = JSON.parse(out);
      } catch {}
      if (code !== 0 || !json || json.is_error) {
        const detail = (json?.result || err || out).trim().slice(0, 300);
        if (/log ?in|auth|credential/i.test(detail)) {
          return reject(new ClaudeCliError("Claude Code is not logged in. Run `claude` once in a terminal and log in."));
        }
        if (/limit/i.test(detail)) return reject(new ClaudeCliError(`Subscription limit reached: ${detail}`));
        return reject(new ClaudeCliError(`Claude Code failed: ${detail || `exit code ${code}`}`));
      }
      if (!json.structured_output) return reject(new ClaudeCliError("Claude Code returned no structured answer. Try again."));
      resolve(json.structured_output);
    });

    child.stdin.end(prompt);
  });
}
