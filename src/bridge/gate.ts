import { createHash } from "node:crypto";
import { isIP } from "node:net";
import {
  REQUIRED_ATTESTATIONS,
  type GateAttestationsInput,
  type GateVerdict,
  type RequiredAttestation,
} from "./types.ts";

export const ALLOWED_GOOGLE_HOSTS = new Set([
  "gmail.googleapis.com",
  "www.googleapis.com",
  "oauth2.googleapis.com",
]);

const FORBIDDEN_CREDENTIAL_KEYS = new Set([
  "access_token",
  "accesstoken",
  "refresh_token",
  "refreshtoken",
  "client_secret",
  "clientsecret",
  "private_key",
  "privatekey",
  "password",
  "passphrase",
  "secret",
  "token",
  "authorization",
  "cookie",
  "api_key",
  "apikey",
]);

const FORBIDDEN_ARGV_FLAGS = new Set([
  "--token",
  "--access-token",
  "--refresh-token",
  "--client-secret",
  "--secret",
  "--password",
  "--passphrase",
  "--private-key",
  "--key",
]);

const SECRET_VALUE_PATTERNS: readonly RegExp[] = [
  /\bya29\.[A-Za-z0-9._-]{16,}/,
  /\b1\/\/[0-9A-Za-z_-]{20,}/,
  /\bGOCSPX-[A-Za-z0-9_-]{16,}/,
  /\b(?:ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9_]{20,}\b/,
  /\bgithub_pat_[A-Za-z0-9_]{20,}\b/,
  /\bsk-[A-Za-z0-9_-]{16,}\b/,
  /\blin_api_[A-Za-z0-9_]{16,}\b/,
  /\bAKIA[0-9A-Z]{16}\b/,
  /-----BEGIN (?:RSA |EC |ED25519 |OPENSSH )?PRIVATE KEY-----/,
  /MC4CAQAwBQYDK2VwBCIE/,
  /302e020100300506032b656e04220420/i,
];

const ENV_HANDLE_RE = /^env:\/\/([A-Z][A-Z0-9_]{2,80})$/;
const KAGITABA_HANDLE_RE = /^kagitaba:\/\/(fleet|personal)\/([^#\r\n\0/]+)#([^#\r\n\0]+)$/;
const FD_HANDLE_RE = /^fd:\/\/(\d+)$/;

export type ParsedCredentialHandle =
  | { readonly kind: "env"; readonly handle: string; readonly envVar: string }
  | {
      readonly kind: "kagitaba";
      readonly handle: string;
      readonly compartment: "fleet" | "personal";
      readonly title: string;
      readonly field: string;
    }
  | { readonly kind: "fd"; readonly handle: string; readonly fd: number };

function isAttested(attestations: GateAttestationsInput, gate: RequiredAttestation): boolean {
  if (attestations === null || attestations === undefined) return false;
  if (attestations instanceof Set) {
    return attestations.has(gate);
  }
  if (Array.isArray(attestations)) {
    return attestations.includes(gate);
  }
  if (typeof attestations === "object") {
    return (attestations as Readonly<Record<string, boolean | undefined>>)[gate] === true;
  }
  return false;
}

export function evaluateGate(attestations: GateAttestationsInput): GateVerdict {
  const missing = REQUIRED_ATTESTATIONS.filter((gate) => !isAttested(attestations, gate));
  if (missing.length > 0) {
    return {
      status: "blocked",
      missing,
      required: REQUIRED_ATTESTATIONS,
    };
  }
  return {
    status: "ready",
    missing: [],
    required: REQUIRED_ATTESTATIONS,
  };
}

export function authorizeGate<TReady, TBlocked>(
  attestations: GateAttestationsInput,
  onReady: () => TReady,
  onBlocked: TBlocked,
): (TReady | TBlocked) & { readonly gate: GateVerdict } {
  const verdict = evaluateGate(attestations);
  if (verdict.status === "ready") {
    return { ...onReady(), gate: verdict };
  }
  return { ...onBlocked, gate: verdict };
}

export function canonicalizeJsonValue(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map((item) => canonicalizeJsonValue(item));
  }
  if (value !== null && typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const key of Object.keys(value as Record<string, unknown>).sort()) {
      const prop = (value as Record<string, unknown>)[key];
      if (prop !== undefined) {
        out[key] = canonicalizeJsonValue(prop);
      }
    }
    return out;
  }
  return value;
}

export function computeValidationDigest(payload: Record<string, unknown>): string {
  const filtered: Record<string, unknown> = {};
  for (const key of Object.keys(payload).sort()) {
    if (key !== "validationDigest" && key !== "executionMode" && payload[key] !== undefined) {
      filtered[key] = canonicalizeJsonValue(payload[key]);
    }
  }
  return createHash("sha256").update(JSON.stringify(filtered), "utf8").digest("hex");
}

export function assertNoSecretArgv(args: readonly string[]): void {
  for (const arg of args) {
    const eqIdx = arg.indexOf("=");
    const flagName = eqIdx >= 0 ? arg.slice(0, eqIdx) : arg;
    if (FORBIDDEN_ARGV_FLAGS.has(flagName)) {
      throw new Error(
        `Credential Cards violation (ADR-0093): forbidden secret CLI flag "${flagName}"`,
      );
    }
    for (const pattern of SECRET_VALUE_PATTERNS) {
      if (pattern.test(arg)) {
        throw new Error(
          "Credential Cards violation (ADR-0093): secret pattern detected in CLI arguments",
        );
      }
    }
  }
}

export function assertNoSecretLeakage(
  value: unknown,
  extraForbiddenMarkers: readonly string[] = [],
  pathLabel = "$",
  seen = new WeakSet<object>(),
): void {
  if (typeof value === "string") {
    for (const pattern of SECRET_VALUE_PATTERNS) {
      if (pattern.test(value)) {
        throw new Error(`Zero-secret violation (ADR-0093): secret pattern at ${pathLabel}`);
      }
    }
    for (const marker of extraForbiddenMarkers) {
      if (marker.length > 0 && value.includes(marker)) {
        throw new Error(`Plaintext leakage violation: forbidden marker at ${pathLabel}`);
      }
    }
    return;
  }

  if (value === null || value === undefined || typeof value !== "object") {
    return;
  }
  if (value instanceof Uint8Array) {
    return;
  }
  if (seen.has(value)) {
    return;
  }
  seen.add(value);

  if (Array.isArray(value)) {
    for (let i = 0; i < value.length; i++) {
      assertNoSecretLeakage(value[i], extraForbiddenMarkers, `${pathLabel}[${i}]`, seen);
    }
    return;
  }

  for (const [key, propVal] of Object.entries(value as Record<string, unknown>)) {
    if (FORBIDDEN_CREDENTIAL_KEYS.has(key.toLowerCase())) {
      throw new Error(
        `Zero-secret violation (ADR-0093): forbidden credential key "${key}" at ${pathLabel}`,
      );
    }
    assertNoSecretLeakage(propVal, extraForbiddenMarkers, `${pathLabel}.${key}`, seen);
  }
}

export function validateCredentialHandle(handle: string): ParsedCredentialHandle {
  const trimmed = handle.trim();
  const envMatch = ENV_HANDLE_RE.exec(trimmed);
  if (envMatch) {
    return { kind: "env", handle: trimmed, envVar: envMatch[1] };
  }

  const kagitabaMatch = KAGITABA_HANDLE_RE.exec(trimmed);
  if (kagitabaMatch) {
    const compartment = kagitabaMatch[1] as "fleet" | "personal";
    const title = kagitabaMatch[2];
    const field = kagitabaMatch[3];
    if (title.includes("..") || title.trim().length === 0 || field.trim().length === 0) {
      throw new Error("Invalid kagitaba:// credential handle");
    }
    return {
      kind: "kagitaba",
      handle: trimmed,
      compartment,
      title,
      field,
    };
  }

  const fdMatch = FD_HANDLE_RE.exec(trimmed);
  if (fdMatch) {
    const fd = Number(fdMatch[1]);
    if (!Number.isSafeInteger(fd) || fd < 0) {
      throw new Error("Invalid fd:// credential handle");
    }
    return { kind: "fd", handle: trimmed, fd };
  }

  throw new Error(
    "Invalid credential handle: expected env://<VAR>, kagitaba://<fleet|personal>/<title>#<field>, or fd://<n>",
  );
}

export function assertAllowedGoogleEndpoint(urlString: string): URL {
  let parsed: URL;
  try {
    parsed = new URL(urlString);
  } catch {
    throw new Error("Invalid endpoint URL");
  }
  if (parsed.protocol !== "https:") {
    throw new Error(`Blocked non-HTTPS endpoint protocol: ${parsed.protocol}`);
  }
  if (parsed.username !== "" || parsed.password !== "") {
    throw new Error("Blocked endpoint URL with embedded credentials");
  }
  if (parsed.port !== "" && parsed.port !== "443") {
    throw new Error(`Blocked non-standard endpoint port: ${parsed.port}`);
  }
  const hostname = parsed.hostname.toLowerCase();
  if (isIP(hostname) !== 0 || hostname.startsWith("[")) {
    throw new Error(`Blocked IP literal endpoint host: ${hostname}`);
  }
  if (!ALLOWED_GOOGLE_HOSTS.has(hostname)) {
    throw new Error(`Blocked non-allowlisted endpoint host: ${hostname}`);
  }
  return parsed;
}
