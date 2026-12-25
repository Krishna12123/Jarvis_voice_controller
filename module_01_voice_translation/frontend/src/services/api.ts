import type {
  HealthResponse,
  StructuredCommand,
  TranslationHistoryResponse,
  TranslationResult,
} from '../types/jarvis';

const DEFAULT_BASE_URL = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000').replace(
  /\/$/,
  ''
);

function getBaseUrl(override?: string): string {
  const url = (override ?? DEFAULT_BASE_URL).trim();
  return url.replace(/\/$/, '');
}

async function parseResponse<T>(response: Response): Promise<T> {
  if (!response.ok) {
    let message = `Request failed (${response.status})`;
    try {
      const data = await response.json();
      if (data?.detail) {
        message = String(data.detail);
      }
    } catch {
      // keep fallback error message
    }
    throw new Error(message);
  }
  return response.json() as Promise<T>;
}

export async function checkBackendHealth(baseUrl?: string): Promise<HealthResponse> {
  const response = await fetch(`${getBaseUrl(baseUrl)}/api/v1/voice/health`);
  return parseResponse<HealthResponse>(response);
}

export async function translateSpokenText(
  text: string,
  baseUrl?: string
): Promise<TranslationResult> {
  const response = await fetch(`${getBaseUrl(baseUrl)}/api/v1/voice/translate-text`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text }),
  });
  return parseResponse<TranslationResult>(response);
}

export async function translateAudioFile(
  audioBlob: Blob,
  baseUrl?: string
): Promise<TranslationResult> {
  const formData = new FormData();
  formData.append('audio', audioBlob, 'voice.webm');
  const response = await fetch(`${getBaseUrl(baseUrl)}/api/v1/voice/translate`, {
    method: 'POST',
    body: formData,
  });
  return parseResponse<TranslationResult>(response);
}

export async function parseEnglishCommand(
  text: string,
  baseUrl?: string
): Promise<StructuredCommand> {
  const response = await fetch(`${getBaseUrl(baseUrl)}/api/v1/voice/parse-command`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text }),
  });
  return parseResponse<StructuredCommand>(response);
}

export async function fetchTranslationHistory(
  limit = 20,
  offset = 0,
  baseUrl?: string
): Promise<TranslationHistoryResponse> {
  const response = await fetch(
    `${getBaseUrl(baseUrl)}/api/v1/translations?limit=${encodeURIComponent(
      limit
    )}&offset=${encodeURIComponent(offset)}`
  );
  return parseResponse<TranslationHistoryResponse>(response);
}

export async function deleteTranslationRecord(id: number, baseUrl?: string): Promise<void> {
  const response = await fetch(
    `${getBaseUrl(baseUrl)}/api/v1/translations/${encodeURIComponent(id)}`,
    { method: 'DELETE' }
  );
  await parseResponse<{ status: string; id: number }>(response);
}

export async function reportPermissionEvent(
  event: {
    source: string;
    permission: string;
    status: string;
    detail: string;
    platform?: string;
  },
  baseUrl?: string
): Promise<void> {
  try {
    await fetch(`${getBaseUrl(baseUrl)}/api/v1/voice/permission-event`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(event),
    });
  } catch {
    // Non-blocking diagnostic logging only; never mask the user-facing error.
  }
}
