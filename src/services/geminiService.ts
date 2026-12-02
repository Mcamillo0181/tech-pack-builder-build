import { AiStructuredResponse, TechPack } from '../types/techPack';

export class JsonParseReplyError extends Error {
  rawReply: string;
  constructor(rawReply: string) {
    super('Something went wrong, please try again');
    this.name = 'JsonParseReplyError';
    this.rawReply = rawReply;
  }
}

export interface ConversationTurn {
  role: 'user' | 'model';
  text: string;
}

function isServerStartingHtml(text: string, contentType: string | null): boolean {
  const trimmed = text.trim().toLowerCase();
  if (contentType && contentType.includes('text/html')) {
    return true;
  }
  return (
    trimmed.startsWith('<!doctype') ||
    trimmed.startsWith('<html') ||
    trimmed.includes('starting server...')
  );
}

async function checkServerHealth(): Promise<boolean> {
  try {
    const res = await fetch('/api/health', { cache: 'no-store' });
    const contentType = res.headers.get('content-type');
    const text = await res.text();
    if (!res.ok || isServerStartingHtml(text, contentType)) {
      return false;
    }
    const data = JSON.parse(text) as { ok?: boolean };
    return data?.ok === true;
  } catch {
    return false;
  }
}

async function waitForServerReady(onStatusChange?: (status: string) => void): Promise<void> {
  const timeoutMs = 60_000;
  const intervalMs = 2_000;
  const deadline = Date.now() + timeoutMs;

  if (await checkServerHealth()) {
    return;
  }

  onStatusChange?.('Starting up...');

  while (Date.now() < deadline) {
    const remaining = deadline - Date.now();
    await new Promise((resolve) => setTimeout(resolve, Math.min(intervalMs, Math.max(0, remaining))));
    if (await checkServerHealth()) {
      onStatusChange?.('Thinking');
      return;
    }
  }

  throw new Error('The server is still starting up. Please try again in a moment.');
}

export async function sendTechPackMessage(
  history: ConversationTurn[],
  currentTechPack: TechPack | null,
  isTableSync: boolean,
  onStatusChange?: (status: string) => void
): Promise<{ data: AiStructuredResponse; rawText: string }> {
  await waitForServerReady(onStatusChange);

  const res = await fetch('/api/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      messages: history,
      currentTechPack,
      isTableSync,
    }),
  });

  const contentType = res.headers.get('content-type');
  const responseText = await res.text();

  if (isServerStartingHtml(responseText, contentType)) {
    throw new Error('The server is still starting up. Please try again in a moment.');
  }

  let payload: {
    data?: AiStructuredResponse;
    rawText?: string;
    error?: string;
    parseError?: boolean;
    rawReply?: string;
  };

  try {
    payload = JSON.parse(responseText);
  } catch {
    console.error('Failed to parse server response as JSON. Raw reply:', responseText);
    throw new JsonParseReplyError(responseText);
  }

  if (payload?.parseError) {
    console.error('Model returned unparseable JSON. Raw reply:', payload.rawReply ?? '');
    throw new JsonParseReplyError(payload.rawReply ?? '');
  }

  if (!res.ok) {
    throw new Error(payload?.error || `Request failed (${res.status})`);
  }

  if (
    !payload?.data ||
    typeof payload.data !== 'object' ||
    !payload.data.step ||
    !payload.data.type
  ) {
    console.error('Unexpected JSON structure from /api/chat:', payload);
    throw new JsonParseReplyError(responseText);
  }

  return {
    data: payload.data,
    rawText: payload.rawText ?? JSON.stringify(payload.data),
  };
}
