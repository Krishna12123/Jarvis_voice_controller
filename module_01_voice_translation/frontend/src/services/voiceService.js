const BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '');

async function parseResponse(response) {
  if (!response.ok) {
    let message = `Request failed (${response.status})`;
    try {
      const data = await response.json();
      if (data?.detail) {
        message = data.detail;
      }
    } catch {
      // keep fallback message
    }
    throw new Error(message);
  }
  return response.json();
}

export async function checkHealth() {
  const response = await fetch(`${BASE_URL}/api/v1/voice/health`);
  return parseResponse(response);
}

export async function translateSpokenText(text) {
  const response = await fetch(`${BASE_URL}/api/v1/voice/translate-text`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text }),
  });
  return parseResponse(response);
}

export async function translateVoice(audioBlob) {
  const formData = new FormData();
  formData.append('audio', audioBlob, 'voice.webm');

  const response = await fetch(`${BASE_URL}/api/v1/voice/translate`, {
    method: 'POST',
    body: formData,
  });
  return parseResponse(response);
}

export async function fetchHistory(limit = 20, offset = 0) {
  const response = await fetch(
    `${BASE_URL}/api/v1/translations?limit=${encodeURIComponent(limit)}&offset=${encodeURIComponent(offset)}`
  );
  return parseResponse(response);
}

export async function deleteTranslation(id) {
  const response = await fetch(`${BASE_URL}/api/v1/translations/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
  return parseResponse(response);
}
