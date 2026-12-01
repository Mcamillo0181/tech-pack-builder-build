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

export async function sendTechPackMessage(
  history: ConversationTurn[],
  currentTechPack: TechPack | null,
  isTableSync: boolean
): Promise<{ data: AiStructuredResponse; rawText: string }> {
  const maxAttempts = 5;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    let res: Response;
    try {
      res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: history,
          currentTechPack,
          isTableSync,
        }),
      });
    } catch (networkErr) {
      if (attempt < maxAttempts) {
        await new Promise((resolve) => setTimeout(resolve, 1500));
        continue;
      }
      throw networkErr;
    }

    const contentType = res.headers.get('content-type');
    const responseText = await res.text();

    if (isServerStartingHtml(responseText, contentType)) {
      if (attempt < maxAttempts) {
        await new Promise((resolve) => setTimeout(resolve, 1500));
        continue;
      }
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
      if ((res.status === 502 || res.status === 503 || res.status === 504) && attempt < maxAttempts) {
        await new Promise((resolve) => setTimeout(resolve, 1500));
        continue;
      }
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

  throw new Error('The server is still starting up. Please try again in a moment.');
}
