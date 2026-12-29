import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { assertAllowedGoogleEndpoint, validateCredentialHandle } from "./gate.ts";

export const DEFAULT_KAGITABA_BIN = join(homedir(), ".local", "bin", "kagitaba");
export const GOOGLE_OAUTH_TOKEN_URL = "https://oauth2.googleapis.com/token";

export interface ResolvedCredential {
  readonly accessToken: string;
  readonly handleRef: string;
  readonly sourceKind: "env" | "kagitaba" | "fd";
}

interface RefreshBundle {
  readonly clientId: string;
  readonly clientSecret: string;
  readonly refreshToken: string;
}

function tryParseRefreshBundle(raw: string): RefreshBundle | null {
  if (!raw.startsWith("{")) return null;
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return null;
  }
  if (parsed === null || typeof parsed !== "object" || Array.isArray(parsed)) {
    return null;
  }
  const rec = parsed as Record<string, unknown>;
  const clientId =
    typeof rec.clientId === "string"
      ? rec.clientId
      : typeof rec.client_id === "string"
        ? rec.client_id
        : "";
  const clientSecret =
    typeof rec.clientSecret === "string"
      ? rec.clientSecret
      : typeof rec.client_secret === "string"
        ? rec.client_secret
        : "";
  const refreshToken =
    typeof rec.refreshToken === "string"
      ? rec.refreshToken
      : typeof rec.refresh_token === "string"
        ? rec.refresh_token
        : "";
  if (clientId && clientSecret && refreshToken) {
    return { clientId, clientSecret, refreshToken };
  }
  return null;
}

export async function resolveCredentialHandle(
  handle: string,
  opts: {
    readonly env?: NodeJS.ProcessEnv;
    readonly kagitabaBin?: string;
    readonly allowEgressForRefresh?: boolean;
    readonly fetchFn?: typeof fetch;
  } = {},
): Promise<ResolvedCredential> {
  const parsed = validateCredentialHandle(handle);
  let rawMaterial = "";

  if (parsed.kind === "env") {
    const envMap = opts.env ?? process.env;
    rawMaterial = (envMap[parsed.envVar] ?? "").trim();
    if (!rawMaterial) {
      throw new Error(`Missing OAuth credential material for handle ${parsed.handle}`);
    }
  } else if (parsed.kind === "kagitaba") {
    const bin = opts.kagitabaBin ?? DEFAULT_KAGITABA_BIN;
    try {
      const buf = execFileSync(
        bin,
        ["reveal", "--title", parsed.title, "--field", parsed.field],
        {
          stdio: ["ignore", "pipe", "pipe"],
          maxBuffer: 256 * 1024,
        },
      );
      rawMaterial = buf.toString("utf8").trim();
      buf.fill(0);
    } catch {
      throw new Error(`Failed to reveal credential from handle ${parsed.handle}`);
    }
    if (!rawMaterial) {
      throw new Error(`Empty credential material for handle ${parsed.handle}`);
    }
  } else {
    try {
      rawMaterial = readFileSync(parsed.fd, "utf8").trim();
    } catch {
      throw new Error(`Failed to read credential from handle ${parsed.handle}`);
    }
    if (!rawMaterial) {
      throw new Error(`Empty credential material for handle ${parsed.handle}`);
    }
  }

  const refreshBundle = tryParseRefreshBundle(rawMaterial);
  if (refreshBundle) {
    if (opts.allowEgressForRefresh !== true) {
      throw new Error("egress-disabled-cannot-refresh-oauth-token");
    }
    const tokenUrl = assertAllowedGoogleEndpoint(GOOGLE_OAUTH_TOKEN_URL);
    const doFetch = opts.fetchFn ?? fetch;
    const body = new URLSearchParams({
      grant_type: "refresh_token",
      client_id: refreshBundle.clientId,
      client_secret: refreshBundle.clientSecret,
      refresh_token: refreshBundle.refreshToken,
    });
    const res = await doFetch(tokenUrl, {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body,
    });
    if (!res.ok) {
      throw new Error(`OAuth token refresh failed with HTTP ${res.status} for ${parsed.handle}`);
    }
    const json = (await res.json()) as { access_token?: unknown };
    if (typeof json.access_token !== "string" || json.access_token.trim().length === 0) {
      throw new Error(`OAuth token refresh returned no access token for ${parsed.handle}`);
    }
    return {
      accessToken: json.access_token.trim(),
      handleRef: parsed.handle,
      sourceKind: parsed.kind,
    };
  }

  if (/\s/.test(rawMaterial)) {
    throw new Error(`Malformed access token material for handle ${parsed.handle}`);
  }

  return {
    accessToken: rawMaterial,
    handleRef: parsed.handle,
    sourceKind: parsed.kind,
  };
}
