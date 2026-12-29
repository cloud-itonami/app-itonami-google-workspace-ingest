import { readFileSync } from "node:fs";
import { assertNoSecretArgv } from "./gate.ts";
import { planIngest, syncIngest } from "./pipeline.ts";
import {
  ACCOUNT_LABELS,
  type AccountLabel,
  type BridgeRunConfig,
  type GateAttestationsInput,
} from "./types.ts";

function usage(): string {
  return [
    "usage: cli.ts <plan|sync|help> [options]",
    "",
    "modes:",
    "  plan                  VALIDATE_ONLY dry-run (default offline, zero writes)",
    "  sync                  VALIDATE_AND_EXECUTE gated sync",
    "",
    "options:",
    "  --fixture <path>                  Offline synthetic/replay fixture JSON",
    "  --live                            Read-only live Google Gmail/Drive mode",
    "  --allow-egress                    Explicitly permit HTTPS egress for --live",
    "  --ledger <path>                   Cursor ledger JSON path",
    "  --out-dir <path>                  Output directory for Otegami/Hozon/Manimani artifacts",
    "  --attestations <path>             JSON file with the 7 required gate attestations",
    "  --personal-oauth-handle <handle>  env://<VAR> | kagitaba://<comp>/<title>#<field> | fd://<n>",
    "  --work-oauth-handle <handle>      env://<VAR> | kagitaba://<comp>/<title>#<field> | fd://<n>",
    "  --recipient-pub <b64url>          32-byte X25519 recipient public key (base64url)",
    "  --recipient-id <did:key:...>      Optional recipient identifier (defaults to derived did:key)",
    "  --validation-digest <sha256>      Expected VALIDATE_ONLY digest for sync",
    "  --now <iso8601>                   Optional deterministic timestamp override",
  ].join("\n");
}

interface ParsedCliArgs {
  readonly command: "plan" | "sync" | "help";
  readonly config: BridgeRunConfig;
}

const VALUE_FLAGS = new Set([
  "--fixture",
  "--ledger",
  "--out-dir",
  "--attestations",
  "--personal-oauth-handle",
  "--work-oauth-handle",
  "--recipient-pub",
  "--recipient-id",
  "--validation-digest",
  "--now",
]);

const BOOLEAN_FLAGS = new Set(["--live", "--allow-egress", "--help", "-h"]);

function parseCliArgs(argv: readonly string[]): ParsedCliArgs {
  assertNoSecretArgv(argv);

  const cmd = argv[0] ?? "help";
  if (cmd === "help" || cmd === "--help" || cmd === "-h") {
    return {
      command: "help",
      config: { mode: "fixture" },
    };
  }
  if (cmd !== "plan" && cmd !== "sync") {
    throw new Error(`Unknown command: ${cmd}`);
  }

  const values = new Map<string, string>();
  const flags = new Set<string>();

  for (let i = 1; i < argv.length; i++) {
    const token = argv[i];
    if (BOOLEAN_FLAGS.has(token)) {
      flags.add(token);
      continue;
    }
    const eqIdx = token.indexOf("=");
    if (eqIdx > 0) {
      const name = token.slice(0, eqIdx);
      const val = token.slice(eqIdx + 1);
      if (!VALUE_FLAGS.has(name)) {
        throw new Error(`Unknown flag: ${name}`);
      }
      if (!val) {
        throw new Error(`Missing value for ${name}`);
      }
      values.set(name, val);
      continue;
    }
    if (VALUE_FLAGS.has(token)) {
      const next = argv[i + 1];
      if (!next || next.startsWith("--")) {
        throw new Error(`Missing value for ${token}`);
      }
      values.set(token, next);
      i++;
      continue;
    }
    throw new Error(`Unknown argument: ${token}`);
  }

  const isLive = flags.has("--live");
  const fixturePath = values.get("--fixture");
  if (isLive && fixturePath) {
    throw new Error("Cannot combine --live and --fixture");
  }

  let attestations: GateAttestationsInput = {};
  const attestPath = values.get("--attestations");
  if (attestPath) {
    const parsed = JSON.parse(readFileSync(attestPath, "utf8")) as unknown;
    if (Array.isArray(parsed) || (parsed !== null && typeof parsed === "object")) {
      attestations = parsed as GateAttestationsInput;
    } else {
      throw new Error("Attestations file must contain a JSON array or object");
    }
  }

  const oauthHandles: Partial<Record<AccountLabel, string>> = {};
  const personalHandle = values.get("--personal-oauth-handle");
  const workHandle = values.get("--work-oauth-handle");
  if (personalHandle) oauthHandles.personal = personalHandle;
  if (workHandle) oauthHandles.work = workHandle;

  const config: BridgeRunConfig = {
    mode: isLive ? "live" : "fixture",
    accounts: ACCOUNT_LABELS,
    egressPermitted: flags.has("--allow-egress"),
    attestations,
    oauthHandles,
    ...(fixturePath ? { fixturePath } : {}),
    ...(values.has("--ledger") ? { ledgerPath: values.get("--ledger") } : {}),
    ...(values.has("--out-dir") ? { outDir: values.get("--out-dir") } : {}),
    ...(values.has("--recipient-pub") ? { recipientPubB64url: values.get("--recipient-pub") } : {}),
    ...(values.has("--recipient-id") ? { recipientId: values.get("--recipient-id") } : {}),
    ...(values.has("--validation-digest")
      ? { expectedValidationDigest: values.get("--validation-digest") }
      : {}),
    ...(values.has("--now") ? { nowIso: values.get("--now") } : {}),
  };

  return { command: cmd, config };
}

async function main(): Promise<number> {
  try {
    const parsed = parseCliArgs(process.argv.slice(2));
    if (parsed.command === "help") {
      process.stdout.write(`${usage()}\n`);
      return 0;
    }
    const result =
      parsed.command === "plan"
        ? await planIngest(parsed.config)
        : await syncIngest(parsed.config);
    process.stdout.write(`${JSON.stringify(result, null, 2)}\n`);
    return result.ok ? 0 : 1;
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unexpected bridge CLI error";
    process.stderr.write(`${JSON.stringify({ ok: false, error: message })}\n`);
    return 1;
  }
}

const exitCode = await main();
process.exitCode = exitCode;
