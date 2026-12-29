import {
  DEFAULT_CHUNK_BYTES,
  ENVELOPE_VERSION,
  HOZON_MANIFEST_SCHEMA,
  OTEGAMI_BUNDLE_SCHEMA,
  RELAY_COMPAT_SCHEMA,
  SNAPSHOT_COMPAT,
  STORE_SCHEMA,
  type AccountLabel,
  type DriveFileInput,
  type EnvelopeDescriptor,
  type HozonSealedArtifact,
  type OtegamiEnvelopeBundle,
  type RawGmailAttachmentInput,
  type RawGmailHeader,
  type RawGmailMessageInput,
  type RawGmailPayloadPart,
} from "./types.ts";

const B58_ALPHABET = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";
const B32_ALPHABET = "abcdefghijklmnopqrstuvwxyz234567";
const X25519_MULTICODEC = new Uint8Array([0xec, 0x01]);
const X25519_SPKI_PREFIX = new Uint8Array([
  0x30, 0x2a, 0x30, 0x05, 0x06, 0x03, 0x2b, 0x65, 0x6e, 0x03, 0x21, 0x00,
]);
const STRICT_B64URL_RE = /^[A-Za-z0-9_-]+$/;

const enc = new TextEncoder();
const dec = new TextDecoder("utf-8", { fatal: false });

export function utf8(s: string): Uint8Array {
  return enc.encode(s);
}

export function b64url(bytes: Uint8Array): string {
  let bin = "";
  const step = 0x8000;
  for (let i = 0; i < bytes.length; i += step) {
    bin += String.fromCharCode(...bytes.subarray(i, Math.min(bytes.length, i + step)));
  }
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export function unb64url(s: string): Uint8Array {
  if (typeof s !== "string" || s.length === 0) {
    throw new Error("empty base64url");
  }
  let t = s.replace(/-/g, "+").replace(/_/g, "/");
  const pad = (4 - (t.length % 4)) % 4;
  t += "=".repeat(pad);
  const bin = atob(t);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    out[i] = bin.charCodeAt(i);
  }
  return out;
}

export function assertValidX25519PublicKey(pubB64url: string): Uint8Array {
  if (!pubB64url || !STRICT_B64URL_RE.test(pubB64url)) {
    throw new Error("Invalid X25519 recipient public key encoding");
  }
  const raw = unb64url(pubB64url);
  if (raw.length !== 32) {
    throw new Error("Invalid X25519 recipient public key length (expected 32 bytes)");
  }
  return raw;
}

export function concatBytes(parts: readonly Uint8Array[]): Uint8Array {
  const total = parts.reduce((sum, p) => sum + p.length, 0);
  const out = new Uint8Array(total);
  let offset = 0;
  for (const p of parts) {
    out.set(p, offset);
    offset += p.length;
  }
  return out;
}

export async function sha256Hex(data: Uint8Array): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", data as BufferSource);
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function base32Lower(bytes: readonly number[]): string {
  let out = "";
  let buffer = 0;
  let bits = 0;
  for (const b of bytes) {
    buffer = (buffer << 8) | b;
    bits += 8;
    while (bits >= 5) {
      bits -= 5;
      out += B32_ALPHABET[(buffer >> bits) & 31];
    }
  }
  if (bits > 0) {
    out += B32_ALPHABET[(buffer << (5 - bits)) & 31];
  }
  return out;
}

export function cidForDigest(hexDigest: string): string {
  if (!/^[0-9a-f]{64}$/.test(hexDigest)) {
    throw new Error("Invalid sha256 hex digest for CID");
  }
  const bytes: number[] = [0x01, 0x55, 0x12, 0x20];
  for (let i = 0; i < hexDigest.length; i += 2) {
    bytes.push(Number.parseInt(hexDigest.slice(i, i + 2), 16));
  }
  return "b" + base32Lower(bytes);
}

export function base58Encode(bytes: Uint8Array): string {
  const digits: number[] = [0];
  for (const b of bytes) {
    let carry = b;
    for (let i = 0; i < digits.length; i++) {
      carry += digits[i] << 8;
      digits[i] = carry % 58;
      carry = Math.floor(carry / 58);
    }
    while (carry > 0) {
      digits.push(carry % 58);
      carry = Math.floor(carry / 58);
    }
  }
  let out = "";
  for (const b of bytes) {
    if (b === 0) out += B58_ALPHABET[0];
    else break;
  }
  for (let i = digits.length - 1; i >= 0; i--) {
    out += B58_ALPHABET[digits[i]];
  }
  return out;
}

export function deriveDidKeyFromX25519Pub(pubRaw32: Uint8Array): string {
  if (pubRaw32.length !== 32) {
    throw new Error("Expected 32-byte X25519 public key");
  }
  return "did:key:z" + base58Encode(concatBytes([X25519_MULTICODEC, pubRaw32]));
}

export interface GeneratedX25519Keypair {
  readonly pubRaw: Uint8Array;
  readonly pubB64url: string;
  readonly pkcs8: Uint8Array;
  readonly didKey: string;
  readonly pubFingerprint: string;
}

export async function generateX25519Keypair(): Promise<GeneratedX25519Keypair> {
  const pair = (await crypto.subtle.generateKey(
    { name: "X25519" },
    true,
    ["deriveBits"],
  )) as CryptoKeyPair;
  const spki = new Uint8Array(await crypto.subtle.exportKey("spki", pair.publicKey));
  const pubRaw =
    spki.length === X25519_SPKI_PREFIX.length + 32
      ? spki.slice(X25519_SPKI_PREFIX.length)
      : new Uint8Array(await crypto.subtle.exportKey("raw", pair.publicKey));
  const pkcs8 = new Uint8Array(await crypto.subtle.exportKey("pkcs8", pair.privateKey));
  const pubFingerprint = "sha256:" + (await sha256Hex(pubRaw));
  return {
    pubRaw,
    pubB64url: b64url(pubRaw),
    pkcs8,
    didKey: deriveDidKeyFromX25519Pub(pubRaw),
    pubFingerprint,
  };
}

async function hmacSha256(key: Uint8Array, data: Uint8Array): Promise<Uint8Array> {
  const k = await crypto.subtle.importKey(
    "raw",
    key as BufferSource,
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const sig = await crypto.subtle.sign("HMAC", k, data as BufferSource);
  return new Uint8Array(sig);
}

async function hkdfSha256(
  salt: Uint8Array | null,
  ikm: Uint8Array,
  info: Uint8Array,
  length: number,
): Promise<Uint8Array> {
  const safeSalt = salt && salt.length > 0 ? salt : new Uint8Array(32);
  const prk = await hmacSha256(safeSalt, ikm);
  const blocks: Uint8Array[] = [];
  let prev = new Uint8Array(0);
  let done = 0;
  let counter = 1;
  while (done < length) {
    const input = new Uint8Array(prev.length + info.length + 1);
    input.set(prev, 0);
    input.set(info, prev.length);
    input[input.length - 1] = counter;
    prev = (await hmacSha256(prk, input)) as Uint8Array<ArrayBuffer>;
    blocks.push(prev);
    done += prev.length;
    counter++;
  }
  const out = new Uint8Array(length);
  let off = 0;
  for (const b of blocks) {
    if (off >= length) break;
    out.set(b.subarray(0, length - off), off);
    off += b.length;
  }
  return out;
}

export function chunkNonce(epoch: number, index: number): Uint8Array {
  const out = new Uint8Array(12);
  const view = new DataView(out.buffer);
  view.setUint32(0, epoch, false);
  view.setUint32(4, Math.floor(index / 4294967296), false);
  view.setUint32(8, index % 4294967296, false);
  return out;
}

export function chunkAad(id: string, epoch: number, index: number, chunks: number): string {
  return `kotoba/envelope|${ENVELOPE_VERSION}|${id}|${epoch}|${index}|${chunks}`;
}

export function wrapAad(id: string, recipientId: string): string {
  return `kotoba/envelope/wrap|${ENVELOPE_VERSION}|${id}|${recipientId}`;
}

async function gcmEncrypt(
  rawKey: Uint8Array,
  iv: Uint8Array,
  plaintext: Uint8Array,
  aad: Uint8Array,
): Promise<Uint8Array> {
  const key = await crypto.subtle.importKey(
    "raw",
    rawKey as BufferSource,
    { name: "AES-GCM" },
    false,
    ["encrypt"],
  );
  const ct = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv: iv as BufferSource, additionalData: aad as BufferSource },
    key,
    plaintext as BufferSource,
  );
  return new Uint8Array(ct);
}

async function gcmDecrypt(
  rawKey: Uint8Array,
  iv: Uint8Array,
  ciphertext: Uint8Array,
  aad: Uint8Array,
): Promise<Uint8Array> {
  const key = await crypto.subtle.importKey(
    "raw",
    rawKey as BufferSource,
    { name: "AES-GCM" },
    false,
    ["decrypt"],
  );
  const pt = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv: iv as BufferSource, additionalData: aad as BufferSource },
    key,
    ciphertext as BufferSource,
  );
  return new Uint8Array(pt);
}

export function splitChunks(data: Uint8Array, size: number): Uint8Array[] {
  if (size <= 0 || !Number.isSafeInteger(size)) {
    throw new Error("Invalid chunk size");
  }
  if (data.length === 0) return [new Uint8Array(0)];
  const out: Uint8Array[] = [];
  for (let i = 0; i < data.length; i += size) {
    out.push(data.subarray(i, Math.min(data.length, i + size)));
  }
  return out;
}

export interface SealedObject {
  readonly envelope: EnvelopeDescriptor;
  readonly chunks: readonly Uint8Array[];
}

export async function sealBytes(
  objectId: string,
  plaintext: Uint8Array,
  recipientId: string,
  recipientPubB64url: string,
  chunkBytes = DEFAULT_CHUNK_BYTES,
): Promise<SealedObject> {
  const recipientPub = assertValidX25519PublicKey(recipientPubB64url);
  const chunks = splitChunks(plaintext, chunkBytes);
  const contentKey = crypto.getRandomValues(new Uint8Array(32));
  const sealed: Uint8Array[] = [];
  for (let i = 0; i < chunks.length; i++) {
    sealed.push(
      await gcmEncrypt(
        contentKey,
        chunkNonce(0, i),
        chunks[i],
        utf8(chunkAad(objectId, 0, i, chunks.length)),
      ),
    );
  }
  const eph = (await crypto.subtle.generateKey(
    { name: "X25519" },
    true,
    ["deriveBits"],
  )) as CryptoKeyPair;
  const ephPub = new Uint8Array(await crypto.subtle.exportKey("raw", eph.publicKey));
  const recipKey = await crypto.subtle.importKey(
    "raw",
    recipientPub as BufferSource,
    { name: "X25519" },
    false,
    [],
  );
  const shared = new Uint8Array(
    await crypto.subtle.deriveBits({ name: "X25519", public: recipKey }, eph.privateKey, 256),
  );
  const infoBase = utf8("kotoba/envelope/v1 wrap");
  const info = new Uint8Array(infoBase.length + 64);
  info.set(infoBase, 0);
  info.set(ephPub, infoBase.length);
  info.set(recipientPub, infoBase.length + 32);
  const wrapKey = await hkdfSha256(null, shared, info, 32);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const wrapped = await gcmEncrypt(wrapKey, iv, contentKey, utf8(wrapAad(objectId, recipientId)));
  contentKey.fill(0);
  shared.fill(0);
  wrapKey.fill(0);

  const envelope: EnvelopeDescriptor = {
    "envelope/id": objectId,
    "envelope/version": ENVELOPE_VERSION,
    "envelope/alg": "aes-256-gcm",
    "envelope/kdf": "hkdf-sha256",
    "envelope/kem": "x25519",
    "envelope/chunk-bytes": chunkBytes,
    "envelope/chunks": chunks.length,
    "envelope/nonce-epoch": 0,
    "envelope/recipients": [
      {
        "recipient/id": recipientId,
        "recipient/kind": "did",
        "recipient/pub": b64url(recipientPub),
        "recipient/ephemeral-pub": b64url(ephPub),
        "recipient/iv": b64url(iv),
        "recipient/wrapped": b64url(wrapped),
      },
    ],
  };
  return { envelope, chunks: sealed };
}

export async function openBytes(
  envelope: EnvelopeDescriptor,
  recipientId: string,
  recipientPriv: Uint8Array,
  sealedChunks: readonly Uint8Array[],
): Promise<Uint8Array> {
  const entry = envelope["envelope/recipients"].find((r) => r["recipient/id"] === recipientId);
  if (!entry) {
    throw new Error("recipient entry missing");
  }
  const ephPub = unb64url(entry["recipient/ephemeral-pub"]);
  const recipPub = unb64url(entry["recipient/pub"]);
  const privKey =
    recipientPriv.length === 48
      ? await crypto.subtle.importKey(
          "pkcs8",
          recipientPriv as BufferSource,
          { name: "X25519" },
          false,
          ["deriveBits"],
        )
      : await crypto.subtle.importKey(
          "raw",
          recipientPriv as BufferSource,
          { name: "X25519" },
          false,
          ["deriveBits"],
        );
  const ephKey = await crypto.subtle.importKey(
    "raw",
    ephPub as BufferSource,
    { name: "X25519" },
    false,
    [],
  );
  const shared = new Uint8Array(
    await crypto.subtle.deriveBits({ name: "X25519", public: ephKey }, privKey, 256),
  );
  const infoBase = utf8("kotoba/envelope/v1 wrap");
  const info = new Uint8Array(infoBase.length + 64);
  info.set(infoBase, 0);
  info.set(ephPub, infoBase.length);
  info.set(recipPub, infoBase.length + 32);
  const wrapKey = await hkdfSha256(null, shared, info, 32);
  const contentKey = await gcmDecrypt(
    wrapKey,
    unb64url(entry["recipient/iv"]),
    unb64url(entry["recipient/wrapped"]),
    utf8(wrapAad(envelope["envelope/id"], recipientId)),
  );
  const total = envelope["envelope/chunks"];
  if (sealedChunks.length !== total) {
    throw new Error("chunk count mismatch");
  }
  const parts: Uint8Array[] = [];
  for (let i = 0; i < sealedChunks.length; i++) {
    parts.push(
      await gcmDecrypt(
        contentKey,
        chunkNonce(envelope["envelope/nonce-epoch"], i),
        sealedChunks[i],
        utf8(chunkAad(envelope["envelope/id"], envelope["envelope/nonce-epoch"], i, total)),
      ),
    );
  }
  contentKey.fill(0);
  shared.fill(0);
  wrapKey.fill(0);
  return concatBytes(parts);
}

interface EdnKw {
  readonly __kw: string;
}

function kw(name: string): EdnKw {
  return { __kw: name.startsWith(":") ? name.slice(1) : name };
}

function isEdnKw(v: unknown): v is EdnKw {
  return v !== null && typeof v === "object" && "__kw" in v && typeof (v as EdnKw).__kw === "string";
}

function ednString(s: string): string {
  return JSON.stringify(s);
}

export function toEdn(value: unknown): string {
  if (value === null || value === undefined) return "nil";
  if (typeof value === "boolean") return value ? "true" : "false";
  if (typeof value === "number") return Number.isFinite(value) ? String(value) : "nil";
  if (isEdnKw(value)) return `:${value.__kw}`;
  if (typeof value === "string") return ednString(value);
  if (Array.isArray(value)) return `[${value.map((item) => toEdn(item)).join(" ")}]`;
  if (typeof value === "object") {
    const entries = Object.entries(value as Record<string, unknown>)
      .filter(([, v]) => v !== undefined)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([k, v]) => {
        const keyStr = k.startsWith(":") ? k : ednString(k);
        return `${keyStr} ${toEdn(v)}`;
      });
    return `{${entries.join(", ")}}`;
  }
  return "nil";
}

function getHeaders(payload: RawGmailPayloadPart | undefined): readonly RawGmailHeader[] {
  return payload?.headers ?? [];
}

function findHeader(payload: RawGmailPayloadPart | undefined, name: string): string | null {
  const target = name.toLowerCase();
  for (const h of getHeaders(payload)) {
    if (h.name.toLowerCase() === target) {
      return h.value;
    }
  }
  return null;
}

function collectTextParts(part: RawGmailPayloadPart | undefined, out: { text: string[]; html: string[] }): void {
  if (!part) return;
  const mime = (part.mimeType ?? "").toLowerCase();
  if (part.body?.data) {
    try {
      const decoded = dec.decode(unb64url(part.body.data));
      if (mime === "text/plain" || mime === "") out.text.push(decoded);
      else if (mime === "text/html") out.html.push(decoded);
    } catch {
      // Ignore malformed body chunks during synthesis.
    }
  }
  for (const child of part.parts ?? []) {
    collectTextParts(child, out);
  }
}

export function extractMessagePlainAndHtml(msg: RawGmailMessageInput): {
  readonly text: string;
  readonly html: string;
} {
  const out = { text: [] as string[], html: [] as string[] };
  collectTextParts(msg.payload, out);
  return {
    text: out.text.join("\n"),
    html: out.html.join("\n"),
  };
}

export function synthesizeRawMimeBytes(msg: RawGmailMessageInput): Uint8Array {
  if (typeof msg.raw === "string" && msg.raw.length > 0) {
    return unb64url(msg.raw);
  }
  const headers = getHeaders(msg.payload);
  const lines: string[] = [];
  for (const h of headers) {
    lines.push(`${h.name}: ${h.value}`);
  }
  if (!findHeader(msg.payload, "Message-ID")) {
    lines.push(`Message-ID: <${msg.id}@gmail.invalid>`);
  }
  lines.push("MIME-Version: 1.0");
  lines.push('Content-Type: text/plain; charset="utf-8"');
  lines.push("");
  const { text, html } = extractMessagePlainAndHtml(msg);
  lines.push(text || html || msg.snippet || "");
  return utf8(lines.join("\r\n"));
}

function buildSealedPartsEdn(
  msg: RawGmailMessageInput,
  attachmentIds: readonly string[],
): Record<string, unknown> {
  const { text, html } = extractMessagePlainAndHtml(msg);
  const toVal = findHeader(msg.payload, "To");
  const ccVal = findHeader(msg.payload, "Cc");
  const headerMap: Record<string, string> = {};
  for (const h of getHeaders(msg.payload)) {
    headerMap[h.name.toLowerCase()] = h.value;
  }
  return {
    ":from": findHeader(msg.payload, "From"),
    ":to": toVal ? toVal.split(/,\s*/).filter(Boolean) : [],
    ":cc": ccVal ? ccVal.split(/,\s*/).filter(Boolean) : [],
    ":subject": findHeader(msg.payload, "Subject"),
    ":message-id": findHeader(msg.payload, "Message-ID") ?? `<${msg.id}@gmail.invalid>`,
    ":date": findHeader(msg.payload, "Date"),
    ":text": text || null,
    ":html": html || null,
    ":headers": headerMap,
    ":spf": null,
    ":dkim": null,
    ":dmarc": null,
    ":attachments": attachmentIds.map((id) => ({ ":id": id, ":stored": kw("hozon") })),
  };
}

export interface BuildOtegamiBundleParams {
  readonly account: AccountLabel;
  readonly inboxId: string;
  readonly messageDigestId: string;
  readonly threadKey: string;
  readonly receivedAt: string;
  readonly senderDomain: string;
  readonly msg: RawGmailMessageInput;
  readonly attachmentIds: readonly string[];
  readonly recipientId: string;
  readonly recipientPubB64url: string;
  readonly chunkBytes?: number;
}

export async function buildOtegamiEnvelopeBundle(
  params: BuildOtegamiBundleParams,
): Promise<OtegamiEnvelopeBundle> {
  const rawBytes = synthesizeRawMimeBytes(params.msg);
  const plaintextDigest = await sha256Hex(rawBytes);
  const shortId = plaintextDigest.slice(0, 16);
  const objectId = `mail:${params.inboxId}:${params.receivedAt}:${shortId}`;
  const chunkBytes = params.chunkBytes ?? DEFAULT_CHUNK_BYTES;

  const rawSealed = await sealBytes(
    `${objectId}:raw`,
    rawBytes,
    params.recipientId,
    params.recipientPubB64url,
    chunkBytes,
  );

  const parsedPayload = {
    ":mail-relay.store/schema": STORE_SCHEMA,
    ":mail-relay.store/parts": buildSealedPartsEdn(params.msg, params.attachmentIds),
    ":mail-relay.store/plaintext-digest": plaintextDigest,
  };
  const parsedSealed = await sealBytes(
    `${objectId}:parsed`,
    utf8(toEdn(parsedPayload)),
    params.recipientId,
    params.recipientPubB64url,
    chunkBytes,
  );

  const ciphertextDigest = await sha256Hex(concatBytes(rawSealed.chunks));
  const cid = cidForDigest(ciphertextDigest);

  return {
    schema: OTEGAMI_BUNDLE_SCHEMA,
    relayCompatSchema: RELAY_COMPAT_SCHEMA,
    storeSchema: STORE_SCHEMA,
    snapshotCompat: SNAPSHOT_COMPAT,
    account: params.account,
    inboxId: params.inboxId,
    messageDigestId: params.messageDigestId,
    shortId,
    sourceMessageId: params.msg.id,
    threadKey: params.threadKey,
    receivedAt: params.receivedAt,
    custody: "self",
    cidCovers: "ciphertext",
    ciphertextDigest,
    cid,
    sizeBytes: rawBytes.length,
    objectKeys: {
      raw: `mail/${params.inboxId}/${shortId}/raw`,
      parsed: `mail/${params.inboxId}/${shortId}/parsed`,
      envelope: `mail/${params.inboxId}/${shortId}/envelope.json`,
      index: `index/${params.inboxId}/${shortId}`,
    },
    envelope: {
      raw: rawSealed.envelope,
      parsed: parsedSealed.envelope,
      schema: RELAY_COMPAT_SCHEMA,
      custody: "self",
      cidCovers: "ciphertext",
      storeSchema: STORE_SCHEMA,
    },
    rawChunksBase64url: rawSealed.chunks.map((c) => b64url(c)),
    parsedChunksBase64url: parsedSealed.chunks.map((c) => b64url(c)),
    clearIndex: {
      id: shortId,
      inbox: params.inboxId,
      account: params.account,
      senderDomain: params.senderDomain,
      receivedAt: params.receivedAt,
      size: rawBytes.length,
      ciphertextDigest,
      cid,
      custody: "self",
      sealed: true,
    },
    attachmentIds: [...params.attachmentIds],
  };
}

export interface OpenedOtegamiBundle {
  readonly rawPlaintext: Uint8Array;
  readonly parsedEdnText: string;
  readonly plaintextDigest: string;
  readonly ciphertextDigest: string;
  readonly cid: string;
}

export async function openOtegamiEnvelopeBundle(
  bundle: OtegamiEnvelopeBundle,
  recipientPriv: Uint8Array,
  recipientId?: string,
): Promise<OpenedOtegamiBundle> {
  const chosenId = recipientId ?? bundle.envelope.raw["envelope/recipients"][0]?.["recipient/id"];
  if (!chosenId) {
    throw new Error("Missing recipient ID in Otegami envelope");
  }
  const rawChunks = bundle.rawChunksBase64url.map((c) => unb64url(c));
  const parsedChunks = bundle.parsedChunksBase64url.map((c) => unb64url(c));

  const rawPlaintext = await openBytes(bundle.envelope.raw, chosenId, recipientPriv, rawChunks);
  const parsedBytes = await openBytes(bundle.envelope.parsed, chosenId, recipientPriv, parsedChunks);
  const parsedEdnText = dec.decode(parsedBytes);

  if (!parsedEdnText.includes(`"${STORE_SCHEMA}"`)) {
    throw new Error("Unexpected sealed parsed payload schema");
  }
  const digestMatch = /:mail-relay\.store\/plaintext-digest\s+"([0-9a-f]{64})"/.exec(parsedEdnText);
  if (!digestMatch) {
    throw new Error("Missing plaintext-digest in sealed parsed payload");
  }
  const plaintextDigest = await sha256Hex(rawPlaintext);
  if (digestMatch[1] !== plaintextDigest) {
    throw new Error("plaintext-digest mismatch");
  }
  const shortId = plaintextDigest.slice(0, 16);
  if (!bundle.envelope.raw["envelope/id"].endsWith(`:${shortId}:raw`)) {
    throw new Error("raw envelope ID digest mismatch");
  }
  if (!bundle.envelope.parsed["envelope/id"].endsWith(`:${shortId}:parsed`)) {
    throw new Error("parsed envelope ID digest mismatch");
  }

  const ciphertextDigest = await sha256Hex(concatBytes(rawChunks));
  if (ciphertextDigest !== bundle.ciphertextDigest) {
    throw new Error("ciphertext-digest mismatch");
  }
  const cid = cidForDigest(ciphertextDigest);
  if (cid !== bundle.cid) {
    throw new Error("CID mismatch");
  }

  return {
    rawPlaintext,
    parsedEdnText,
    plaintextDigest,
    ciphertextDigest,
    cid,
  };
}

export async function buildHozonAttachmentArtifact(params: {
  readonly account: AccountLabel;
  readonly sourceMessageDigest: string;
  readonly attachment: RawGmailAttachmentInput;
  readonly recipientId: string;
  readonly recipientPubB64url: string;
  readonly chunkBytes?: number;
}): Promise<HozonSealedArtifact> {
  const att = params.attachment;
  const safeBytes = att.dataBase64url ? unb64url(att.dataBase64url) : null;

  if (safeBytes !== null) {
    const sha256 = await sha256Hex(safeBytes);
    const objectId = `hozon:${params.account}:${params.sourceMessageDigest.slice(0, 16)}:${att.attachmentId}`;
    const sealed = await sealBytes(
      objectId,
      safeBytes,
      params.recipientId,
      params.recipientPubB64url,
      params.chunkBytes ?? DEFAULT_CHUNK_BYTES,
    );
    const ciphertextDigest = await sha256Hex(concatBytes(sealed.chunks));
    const cid = cidForDigest(ciphertextDigest);
    return {
      manifest: {
        schema: HOZON_MANIFEST_SCHEMA,
        attachmentId: att.attachmentId,
        source: "gmail-attachment",
        account: params.account,
        sha256,
        mimeType: att.mimeType || "application/octet-stream",
        sizeBytes: safeBytes.length,
        sealedRef: `hozon://${params.account}/${params.sourceMessageDigest.slice(0, 16)}/${att.attachmentId}#cid:${cid}`,
        sourceMessageDigest: params.sourceMessageDigest,
        ciphertextDigest,
        cid,
        envelopeId: objectId,
      },
      envelope: sealed.envelope,
      sealedChunks: sealed.chunks,
    };
  }

  const metaDigest = await sha256Hex(
    utf8(`${params.account}|${params.sourceMessageDigest}|${att.attachmentId}|${att.mimeType}|${att.sizeBytes ?? 0}`),
  );
  return {
    manifest: {
      schema: HOZON_MANIFEST_SCHEMA,
      attachmentId: att.attachmentId,
      source: "gmail-attachment",
      account: params.account,
      sha256: metaDigest,
      mimeType: att.mimeType || "application/octet-stream",
      sizeBytes: att.sizeBytes ?? 0,
      sealedRef: `hozon://meta/${params.account}/${params.sourceMessageDigest.slice(0, 16)}/${att.attachmentId}`,
      sourceMessageDigest: params.sourceMessageDigest,
      ciphertextDigest: null,
      cid: null,
      envelopeId: null,
    },
  };
}

export async function buildHozonDriveArtifact(params: {
  readonly account: AccountLabel;
  readonly file: DriveFileInput;
  readonly recipientId: string;
  readonly recipientPubB64url: string;
  readonly chunkBytes?: number;
}): Promise<HozonSealedArtifact> {
  const f = params.file;
  const sourceMessageDigest = await sha256Hex(utf8(`gdrive:${params.account}:${f.id}`));
  const sizeNum =
    typeof f.size === "number"
      ? f.size
      : typeof f.size === "string"
        ? Number.parseInt(f.size, 10) || 0
        : 0;

  if (f.dataBase64url) {
    const rawBytes = unb64url(f.dataBase64url);
    const sha256 = await sha256Hex(rawBytes);
    const objectId = `hozon:${params.account}:drive:${f.id}`;
    const sealed = await sealBytes(
      objectId,
      rawBytes,
      params.recipientId,
      params.recipientPubB64url,
      params.chunkBytes ?? DEFAULT_CHUNK_BYTES,
    );
    const ciphertextDigest = await sha256Hex(concatBytes(sealed.chunks));
    const cid = cidForDigest(ciphertextDigest);
    return {
      manifest: {
        schema: HOZON_MANIFEST_SCHEMA,
        attachmentId: `gdrive:${f.id}`,
        source: "drive-file",
        account: params.account,
        sha256,
        mimeType: f.mimeType ?? "application/octet-stream",
        sizeBytes: rawBytes.length,
        sealedRef: `hozon://${params.account}/drive/${f.id}#cid:${cid}`,
        sourceMessageDigest,
        ciphertextDigest,
        cid,
        envelopeId: objectId,
        ...(f.modifiedTime ? { modifiedAt: f.modifiedTime } : {}),
      },
      envelope: sealed.envelope,
      sealedChunks: sealed.chunks,
    };
  }

  const metaSha =
    typeof f.sha256Checksum === "string" && /^[0-9a-f]{64}$/i.test(f.sha256Checksum)
      ? f.sha256Checksum.toLowerCase()
      : await sha256Hex(
          utf8(`gdrive-meta|${params.account}|${f.id}|${f.mimeType ?? ""}|${f.modifiedTime ?? ""}|${sizeNum}`),
        );

  return {
    manifest: {
      schema: HOZON_MANIFEST_SCHEMA,
      attachmentId: `gdrive:${f.id}`,
      source: "drive-file",
      account: params.account,
      sha256: metaSha,
      mimeType: f.mimeType ?? "application/octet-stream",
      sizeBytes: sizeNum,
      sealedRef: `hozon://drive-meta/${params.account}/${f.id}`,
      sourceMessageDigest,
      ciphertextDigest: null,
      cid: null,
      envelopeId: null,
      ...(f.modifiedTime ? { modifiedAt: f.modifiedTime } : {}),
    },
  };
}
