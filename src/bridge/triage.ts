import { extractMessagePlainAndHtml } from "./envelope.ts";
import {
  MANIMANI_TRIAGE_SCHEMA,
  createUnmeasuredWsjf,
  type AccountLabel,
  type HozonAttachmentManifest,
  type ManimaniTriageRecord,
  type RawGmailMessageInput,
  type SuggestedApp,
  type TriageCategory,
} from "./types.ts";

const SOCIAL_DOMAINS = new Set([
  "linkedin.com",
  "x.com",
  "twitter.com",
  "github.com",
  "bsky.app",
  "facebookmail.com",
  "slack.com",
  "discord.com",
]);

const MONTH_MAP: Readonly<Record<string, number>> = {
  jan: 0,
  january: 0,
  feb: 1,
  february: 1,
  mar: 2,
  march: 2,
  apr: 3,
  april: 3,
  may: 4,
  jun: 5,
  june: 5,
  jul: 6,
  july: 6,
  aug: 7,
  august: 7,
  sep: 8,
  sept: 8,
  september: 8,
  oct: 9,
  october: 9,
  nov: 10,
  november: 10,
  dec: 11,
  december: 11,
};

const DEADLINE_CUE_RE =
  /\b(?:departure|boarding|depart|departs|check-in|due|deadline|expires|expiration|by|before|cruise|flight|booking)\b|日時|締切|期限|出航|出発|乗船/i;

const KOTOBA_LINEAR_ISSUE_RE = /\b((?:AWAI|KOTOBA|JUN)-\d{1,6})\b/;

const MULTI_PART_TLD_SECOND_LEVEL = new Set(["co", "ne", "or", "go", "ac", "com", "net", "org"]);

function getHeader(msg: RawGmailMessageInput, name: string): string | null {
  const target = name.toLowerCase();
  for (const h of msg.payload?.headers ?? []) {
    if (h.name.toLowerCase() === target) return h.value;
  }
  return null;
}

export function extractSenderDomainAndOrg(fromHeader: string | null): {
  readonly senderDomain: string;
  readonly senderOrg: string;
} {
  if (!fromHeader) {
    return { senderDomain: "unknown.invalid", senderOrg: "unknown" };
  }
  const angleMatch = /<[^<>@]+@([A-Za-z0-9.-]+)>/i.exec(fromHeader);
  const bareMatch = /[^<>\s@]+@([A-Za-z0-9.-]+)/i.exec(fromHeader);
  const rawDomain = (angleMatch?.[1] ?? bareMatch?.[1] ?? "").trim().toLowerCase().replace(/\.$/, "");
  if (!rawDomain || !rawDomain.includes(".") || !/^[a-z0-9.-]+$/.test(rawDomain)) {
    return { senderDomain: "unknown.invalid", senderOrg: "unknown" };
  }
  const labels = rawDomain.split(".").filter(Boolean);
  let orgLabel = labels[0];
  if (labels.length >= 3 && MULTI_PART_TLD_SECOND_LEVEL.has(labels[labels.length - 2])) {
    orgLabel = labels[labels.length - 3];
  } else if (labels.length >= 2) {
    orgLabel = labels[labels.length - 2];
  }
  return {
    senderDomain: rawDomain,
    senderOrg: orgLabel || "unknown",
  };
}

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

function validDateParts(year: number, monthIndex0: number, day: number): boolean {
  if (year < 2000 || year > 2100 || monthIndex0 < 0 || monthIndex0 > 11 || day < 1 || day > 31) {
    return false;
  }
  const d = new Date(Date.UTC(year, monthIndex0, day));
  return d.getUTCFullYear() === year && d.getUTCMonth() === monthIndex0 && d.getUTCDate() === day;
}

interface DeadlineCandidate {
  readonly iso: string;
  readonly index: number;
  readonly priority: number;
}

export function extractDeadlineIso(text: string): string | null {
  if (!text) return null;
  const candidates: DeadlineCandidate[] = [];

  const record = (iso: string, index: number, hasTime: boolean): void => {
    const windowStart = Math.max(0, index - 40);
    const windowEnd = Math.min(text.length, index + 40);
    const context = text.slice(windowStart, windowEnd);
    const cueBonus = DEADLINE_CUE_RE.test(context) ? 10 : 0;
    const timeBonus = hasTime ? 2 : 0;
    candidates.push({ iso, index, priority: cueBonus + timeBonus });
  };

  // 1. Full ISO-8601 datetime with timezone
  for (const m of text.matchAll(
    /\b(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?(Z|[+-]\d{2}:\d{2})\b/g,
  )) {
    const dt = new Date(m[0]);
    if (!Number.isNaN(dt.getTime())) {
      record(dt.toISOString(), m.index ?? 0, true);
    }
  }

  // 2. YYYY-MM-DD HH:mm[Z] or YYYY/MM/DD HH:mm[Z]
  for (const m of text.matchAll(
    /\b(\d{4})[-/](\d{2})[-/](\d{2})[ ]+(\d{1,2}):(\d{2})(?::(\d{2}))?(Z)?\b/g,
  )) {
    const year = Number(m[1]);
    const month = Number(m[2]) - 1;
    const day = Number(m[3]);
    const hour = Number(m[4]);
    const min = Number(m[5]);
    const sec = m[6] ? Number(m[6]) : 0;
    if (validDateParts(year, month, day) && hour >= 0 && hour <= 23 && min >= 0 && min <= 59) {
      const dt = new Date(Date.UTC(year, month, day, hour, min, sec));
      record(dt.toISOString(), m.index ?? 0, true);
    }
  }

  // 3. Date-only YYYY-MM-DD or YYYY/MM/DD (avoid matching inside full timestamps)
  for (const m of text.matchAll(/\b(\d{4})[-/](\d{2})[-/](\d{2})\b(?![T ]\d{1,2}:\d{2})/g)) {
    const year = Number(m[1]);
    const month = Number(m[2]) - 1;
    const day = Number(m[3]);
    if (validDateParts(year, month, day)) {
      record(`${year}-${pad2(month + 1)}-${pad2(day)}`, m.index ?? 0, false);
    }
  }

  // 4. Japanese date YYYY年M月D日
  for (const m of text.matchAll(/(\d{4})年(\d{1,2})月(\d{1,2})日/g)) {
    const year = Number(m[1]);
    const month = Number(m[2]) - 1;
    const day = Number(m[3]);
    if (validDateParts(year, month, day)) {
      record(`${year}-${pad2(month + 1)}-${pad2(day)}`, m.index ?? 0, false);
    }
  }

  // 5. English month dates e.g. January 15, 2027 [09:30 AM]
  for (const m of text.matchAll(
    /\b(Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:t|tember)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)\s+(\d{1,2}),?\s+(\d{4})(?:\s+(\d{1,2}):(\d{2})(?:\s*(AM|PM))?)?\b/gi,
  )) {
    const month = MONTH_MAP[m[1].toLowerCase()];
    const day = Number(m[2]);
    const year = Number(m[3]);
    if (month !== undefined && validDateParts(year, month, day)) {
      if (m[4] && m[5]) {
        let hour = Number(m[4]);
        const min = Number(m[5]);
        const ampm = m[6]?.toUpperCase();
        if (ampm === "PM" && hour < 12) hour += 12;
        if (ampm === "AM" && hour === 12) hour = 0;
        if (hour >= 0 && hour <= 23 && min >= 0 && min <= 59) {
          record(new Date(Date.UTC(year, month, day, hour, min, 0)).toISOString(), m.index ?? 0, true);
          continue;
        }
      }
      record(`${year}-${pad2(month + 1)}-${pad2(day)}`, m.index ?? 0, false);
    }
  }

  if (candidates.length === 0) return null;
  candidates.sort((a, b) => b.priority - a.priority || a.index - b.index);
  return candidates[0].iso;
}

function isSocialDomain(domain: string): boolean {
  for (const social of SOCIAL_DOMAINS) {
    if (domain === social || domain.endsWith(`.${social}`)) return true;
  }
  return false;
}

function classifyCategory(params: {
  readonly senderDomain: string;
  readonly subject: string;
  readonly bodyText: string;
  readonly hasListUnsubscribe: boolean;
}): TriageCategory {
  const haystack = `${params.subject}\n${params.bodyText}`;

  if (
    /\b(?:security alert|new sign-in|sign-in attempt|suspicious login|password reset|verification code|two-factor|2fa|oauth consent|one-time code)\b|セキュリティ警告|ログイン通知|認証コード|パスワードリセット/i.test(
      haystack,
    )
  ) {
    return "security";
  }

  if (
    /\b(?:marina|cruise|boarding pass|e-ticket|eticket|flight confirmation|ferry|shinkansen|reservation confirmation|booking confirmation|itinerary|check-in opens|ticket confirmation)\b|乗船|搭乗|クルーズ|チケット|予約確認|航空券/i.test(
      haystack,
    )
  ) {
    return "travel-ticket";
  }

  if (
    /\b(?:invoice|receipt|payment due|billing statement|charge notice|subscription renewal|amount due)\b|請求書|領収書|お支払い|引き落とし/i.test(
      haystack,
    )
  ) {
    return "billing";
  }

  if (
    isSocialDomain(params.senderDomain) ||
    /\b(?:new connection|mentioned you|sent you a message|new follower|reacted to your post)\b/i.test(
      haystack,
    )
  ) {
    return "social";
  }

  if (
    /\b(?:action required|please respond|please review|approval needed|rsvp|urgent|deadline|follow-up required)\b|対応依頼|至急|確認依頼|要対応|締切/i.test(
      haystack,
    )
  ) {
    return "action-required";
  }

  if (
    params.hasListUnsubscribe ||
    /\b(?:newsletter|weekly digest|unsubscribe|monthly roundup)\b|メルマガ|配信停止/i.test(haystack)
  ) {
    return "newsletter";
  }

  return "other";
}

function suggestApp(category: TriageCategory, attachmentCount: number): SuggestedApp {
  if (category === "travel-ticket") return "yotei";
  if (category === "billing") return attachmentCount > 0 ? "hozon" : "linear";
  if (category === "action-required") return "linear";
  if (category === "security" || category === "social" || category === "newsletter") return "otegami";
  return attachmentCount > 0 ? "hozon" : "otegami";
}

function requiresOwnerFor(category: TriageCategory): boolean {
  return (
    category === "travel-ticket" ||
    category === "action-required" ||
    category === "billing" ||
    category === "security"
  );
}

function actionHintFor(
  category: TriageCategory,
  deadline: string | null,
  attachmentCount: number,
  unreadBody: boolean,
): string {
  switch (category) {
    case "travel-ticket":
      return deadline
        ? `Confirm ticket and schedule calendar entry before ${deadline}${attachmentCount > 0 ? " (attachment sealed in Hozon)" : ""}`
        : `Confirm booking details in Otegami${attachmentCount > 0 ? " (attachment sealed in Hozon)" : ""}`;
    case "security":
      return "Review account security event inside sealed Otegami envelope";
    case "billing":
      return attachmentCount > 0
        ? "Verify billing document reference in Hozon and confirm payment status"
        : "Review billing notice and track payment date in Linear";
    case "action-required":
      return deadline
        ? `Review action request before ${deadline}`
        : "Review action request and decide owner response";
    case "social":
      return unreadBody
        ? "Unread external social notification indexed (open in Otegami if needed)"
        : "External social notification archived";
    case "newsletter":
      return "Newsletter archived in Otegami (low priority)";
    default:
      return attachmentCount > 0
        ? "Inspect sealed attachment metadata in Hozon"
        : "Open sealed envelope in Otegami if review is needed";
  }
}

export function extractKotobaLinearCandidate(
  text: string,
  category: TriageCategory,
): string | null {
  const match = KOTOBA_LINEAR_ISSUE_RE.exec(text);
  if (match) return match[1];
  if (
    category === "travel-ticket" ||
    category === "action-required" ||
    category === "billing" ||
    category === "security"
  ) {
    return "JUN-385";
  }
  return null;
}

export interface ExtractTriageParams {
  readonly account: AccountLabel;
  readonly inboxId: string;
  readonly messageDigestId: string;
  readonly threadKey: string;
  readonly receivedAt: string;
  readonly msg: RawGmailMessageInput;
  readonly hozonManifests: readonly HozonAttachmentManifest[];
  readonly otegamiEnvelopeCid: string;
}

export function extractManimaniTriageRecord(params: ExtractTriageParams): ManimaniTriageRecord {
  const fromHeader = getHeader(params.msg, "From");
  const subject = getHeader(params.msg, "Subject") ?? "";
  const listUnsubscribe = getHeader(params.msg, "List-Unsubscribe");
  const { text, html } = extractMessagePlainAndHtml(params.msg);
  const bodyText = text || html || params.msg.snippet || "";
  const { senderDomain, senderOrg } = extractSenderDomainAndOrg(fromHeader);

  const category = classifyCategory({
    senderDomain,
    subject,
    bodyText,
    hasListUnsubscribe: Boolean(listUnsubscribe && listUnsubscribe.trim().length > 0),
  });

  const combinedText = `${subject}\n${bodyText}`;
  const deadline = extractDeadlineIso(combinedText);
  const labels = (params.msg.labelIds ?? []).map((l) => l.toUpperCase());
  const isUnreadLabel = labels.includes("UNREAD");
  const isStubBody = text.trim().length === 0 && html.trim().length === 0;
  const unreadBody = isUnreadLabel || (category === "social" && isStubBody);

  const attachmentCount = params.hozonManifests.length;
  const suggestedApp = suggestApp(category, attachmentCount);
  const requiresOwner = requiresOwnerFor(category);
  const linearLinkCandidate = extractKotobaLinearCandidate(combinedText, category);
  const actionHint = actionHintFor(category, deadline, attachmentCount, unreadBody);

  // Strictly PII-minimized synthetic summary (zero raw subject/body/snippet/localpart substrings).
  const subjectRedacted = `[${category}] ${senderOrg} (${senderDomain})`;
  const summaryParts = [
    category,
    `from=${senderOrg}`,
    `account=${params.account}`,
  ];
  if (deadline) summaryParts.push(`deadline=${deadline}`);
  if (attachmentCount > 0) summaryParts.push(`attachments=${attachmentCount}`);
  if (unreadBody) summaryParts.push("unreadBody=true");
  const actionSummary = summaryParts.join(" | ");

  const receivedAtMs = Date.parse(params.receivedAt);
  const receivedAtUnix = Number.isFinite(receivedAtMs) ? Math.floor(receivedAtMs / 1000) : 0;

  return {
    schema: MANIMANI_TRIAGE_SCHEMA,
    id: `triage:${params.account}:${params.messageDigestId.slice(0, 16)}`,
    messageDigestId: params.messageDigestId,
    account: params.account,
    threadKey: params.threadKey,
    receivedAt: params.receivedAt,
    senderDomain,
    senderOrg,
    category,
    actionSummary,
    actionHint,
    deadline,
    unreadBody,
    requiresOwner,
    suggestedApp,
    linearLinkCandidate,
    attachmentCount,
    hozonRefs: params.hozonManifests.map((m) => m.sealedRef),
    otegamiEnvelopeCid: params.otegamiEnvelopeCid,
    wsjf: createUnmeasuredWsjf(),
    tayoriProjection: {
      messageId: `gws:${params.account}:${params.messageDigestId.slice(0, 16)}`,
      inboxId: params.inboxId,
      providerKind: "kagi_gmail",
      personaAddress: `kagi:gmail:${params.account}`,
      senderDomain,
      subjectRedacted,
      ciphertextCid: params.otegamiEnvelopeCid,
      receivedAtUnix,
      sealedAdr0046: true,
    },
  };
}
