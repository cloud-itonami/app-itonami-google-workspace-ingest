import { assertAllowedGoogleEndpoint } from "./gate.ts";
import type {
  DriveAccountCursor,
  DriveChangesPageInput,
  GmailAccountCursor,
  GmailHistoryPageInput,
  RawGmailAttachmentInput,
  RawGmailMessageInput,
  RawGmailPayloadPart,
} from "./types.ts";

export const GMAIL_API_BASE = "https://gmail.googleapis.com/gmail/v1";
export const DRIVE_API_BASE = "https://www.googleapis.com/drive/v3";

function collectAttachmentRefs(
  part: RawGmailPayloadPart | undefined,
  out: Array<{ attachmentId: string; filename?: string; mimeType: string; sizeBytes?: number }>,
): void {
  if (!part) return;
  if (part.body?.attachmentId) {
    out.push({
      attachmentId: part.body.attachmentId,
      ...(part.filename ? { filename: part.filename } : {}),
      mimeType: part.mimeType ?? "application/octet-stream",
      ...(typeof part.body.size === "number" ? { sizeBytes: part.body.size } : {}),
    });
  }
  for (const child of part.parts ?? []) {
    collectAttachmentRefs(child, out);
  }
}

async function googleGetJson(
  urlString: string,
  accessToken: string,
  fetchFn: typeof fetch,
): Promise<{ status: number; body: unknown }> {
  const url = assertAllowedGoogleEndpoint(urlString);
  const res = await fetchFn(url, {
    method: "GET",
    headers: {
      authorization: `Bearer ${accessToken}`,
      accept: "application/json",
    },
  });
  let body: unknown = {};
  if (res.status === 200) {
    body = await res.json();
  }
  return { status: res.status, body };
}

export async function fetchGmailAccountPage(params: {
  readonly cursor: GmailAccountCursor;
  readonly accessToken: string;
  readonly egressPermitted: boolean;
  readonly maxResults?: number;
  readonly fetchFn?: typeof fetch;
}): Promise<GmailHistoryPageInput> {
  if (params.egressPermitted !== true) {
    throw new Error("Green-Cross violation (ADR-2608130100): egress disabled for Gmail fetch");
  }
  const doFetch = params.fetchFn ?? fetch;
  const maxResults = params.maxResults ?? 25;

  let historyPage: GmailHistoryPageInput;
  const addedIds: string[] = [];

  if (params.cursor.historyId) {
    const url = new URL(`${GMAIL_API_BASE}/users/me/history`);
    url.searchParams.set("startHistoryId", params.cursor.historyId);
    url.searchParams.append("historyTypes", "messageAdded");
    url.searchParams.append("historyTypes", "messageDeleted");
    url.searchParams.set("maxResults", String(maxResults));
    if (params.cursor.pageToken) {
      url.searchParams.set("pageToken", params.cursor.pageToken);
    }
    const res = await googleGetJson(url.toString(), params.accessToken, doFetch);
    if (res.status !== 200) {
      return { status: res.status, body: {}, fetchedMessages: {} };
    }
    const body = res.body as GmailHistoryPageInput["body"];
    for (const entry of body.history ?? []) {
      for (const item of entry.messagesAdded ?? []) {
        if (item?.message?.id) addedIds.push(item.message.id);
      }
    }
    historyPage = { status: 200, body, fetchedMessages: {} };
  } else {
    const profileRes = await googleGetJson(
      `${GMAIL_API_BASE}/users/me/profile`,
      params.accessToken,
      doFetch,
    );
    if (profileRes.status !== 200) {
      return { status: profileRes.status, body: {}, fetchedMessages: {} };
    }
    const profile = profileRes.body as { historyId?: string | number };

    const listUrl = new URL(`${GMAIL_API_BASE}/users/me/messages`);
    listUrl.searchParams.set("maxResults", String(maxResults));
    if (params.cursor.pageToken) {
      listUrl.searchParams.set("pageToken", params.cursor.pageToken);
    }
    const listRes = await googleGetJson(listUrl.toString(), params.accessToken, doFetch);
    if (listRes.status !== 200) {
      return { status: listRes.status, body: {}, fetchedMessages: {} };
    }
    const listBody = listRes.body as {
      messages?: Array<{ id: string; threadId?: string }>;
      nextPageToken?: string;
    };
    const stubs = listBody.messages ?? [];
    for (const s of stubs) addedIds.push(s.id);
    historyPage = {
      status: 200,
      body: {
        history: [
          {
            messagesAdded: stubs.map((s) => ({ message: { id: s.id, threadId: s.threadId } })),
          },
        ],
        historyId: profile.historyId,
        ...(listBody.nextPageToken ? { nextPageToken: listBody.nextPageToken } : {}),
      },
      fetchedMessages: {},
    };
  }

  const fetchedMessages: Record<string, RawGmailMessageInput> = {};
  const uniqueIds = [...new Set(addedIds)];
  for (const id of uniqueIds) {
    const msgUrl = new URL(`${GMAIL_API_BASE}/users/me/messages/${encodeURIComponent(id)}`);
    msgUrl.searchParams.set("format", "full");
    const msgRes = await googleGetJson(msgUrl.toString(), params.accessToken, doFetch);
    if (msgRes.status !== 200) {
      // Leave missing so stepGmailHistoryPage holds the cursor as :unmeasured.
      continue;
    }
    const msg = msgRes.body as RawGmailMessageInput;
    const refs: Array<{ attachmentId: string; filename?: string; mimeType: string; sizeBytes?: number }> = [];
    collectAttachmentRefs(msg.payload, refs);

    const attachments: RawGmailAttachmentInput[] = [];
    for (const ref of refs) {
      const attUrl = `${GMAIL_API_BASE}/users/me/messages/${encodeURIComponent(id)}/attachments/${encodeURIComponent(ref.attachmentId)}`;
      const attRes = await googleGetJson(attUrl, params.accessToken, doFetch);
      if (attRes.status === 200) {
        const attBody = attRes.body as { data?: string; size?: number };
        attachments.push({
          attachmentId: ref.attachmentId,
          ...(ref.filename ? { filename: ref.filename } : {}),
          mimeType: ref.mimeType,
          sizeBytes: attBody.size ?? ref.sizeBytes,
          ...(attBody.data ? { dataBase64url: attBody.data } : {}),
        });
      } else {
        attachments.push({
          attachmentId: ref.attachmentId,
          ...(ref.filename ? { filename: ref.filename } : {}),
          mimeType: ref.mimeType,
          ...(ref.sizeBytes !== undefined ? { sizeBytes: ref.sizeBytes } : {}),
        });
      }
    }

    fetchedMessages[id] = {
      ...msg,
      id: msg.id ?? id,
      ...(attachments.length > 0 ? { attachments } : {}),
    };
  }

  return {
    ...historyPage,
    fetchedMessages,
  };
}

export async function fetchDriveAccountPage(params: {
  readonly cursor: DriveAccountCursor;
  readonly accessToken: string;
  readonly egressPermitted: boolean;
  readonly pageSize?: number;
  readonly fetchFn?: typeof fetch;
}): Promise<DriveChangesPageInput> {
  if (params.egressPermitted !== true) {
    throw new Error("Green-Cross violation (ADR-2608130100): egress disabled for Drive fetch");
  }
  const doFetch = params.fetchFn ?? fetch;
  let pageToken = params.cursor.pageToken;

  if (!pageToken) {
    const startRes = await googleGetJson(
      `${DRIVE_API_BASE}/changes/startPageToken`,
      params.accessToken,
      doFetch,
    );
    if (startRes.status !== 200) {
      return { status: startRes.status, body: {} };
    }
    const startBody = startRes.body as { startPageToken?: string };
    if (!startBody.startPageToken) {
      return { status: null, body: {} };
    }
    pageToken = startBody.startPageToken;
  }

  const url = new URL(`${DRIVE_API_BASE}/changes`);
  url.searchParams.set("pageToken", pageToken);
  url.searchParams.set("pageSize", String(params.pageSize ?? 50));
  url.searchParams.set(
    "fields",
    "nextPageToken,newStartPageToken,changes(fileId,removed,file(id,name,mimeType,modifiedTime,size,sha256Checksum))",
  );
  const res = await googleGetJson(url.toString(), params.accessToken, doFetch);
  if (res.status !== 200) {
    return { status: res.status, body: {} };
  }
  return {
    status: 200,
    body: res.body as DriveChangesPageInput["body"],
  };
}
