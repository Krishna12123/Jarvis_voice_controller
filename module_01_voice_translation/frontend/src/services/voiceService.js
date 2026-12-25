const API_BASE = '/api/v1/voice';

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
  const response = await fetch(`${API_BASE}/health`);
  return parseResponse(response);
}

export async function transcribeAudio(audioBlob, language = 'auto') {
  const formData = new FormData();
  formData.append('audio', audioBlob, 'recording.webm');
  formData.append('language', language);

  const response = await fetch(`${API_BASE}/transcribe`, {
    method: 'POST',
    body: formData,
  });
  return parseResponse(response);
}

export async function translateText(text, sourceLanguage = 'auto', targetLanguage = 'hi') {
  const response = await fetch(`${API_BASE}/translate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      text,
      source_language: sourceLanguage,
      target_language: targetLanguage,
    }),
  });
  return parseResponse(response);
}

export async function processVoice(audioBlob, sourceLanguage = 'auto', targetLanguage = 'hi') {
  const formData = new FormData();
  formData.append('audio', audioBlob, 'recording.webm');
  formData.append('source_language', sourceLanguage);
  formData.append('target_language', targetLanguage);

  const response = await fetch(`${API_BASE}/process`, {
    method: 'POST',
    body: formData,
  });
  return parseResponse(response);
}
