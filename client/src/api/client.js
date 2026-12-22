function formatApiError(status, data) {
  const code = data?.error?.code;
  const raw = data?.error?.message ?? `Request failed (${status})`;

  if (code === 'AI_UNREACHABLE') return 'Could not reach the AI provider. Check your internet connection or API URL.';
  if (code === 'AI_ERROR') {
    if (raw.includes('503') || /high demand|unavailable/i.test(raw)) {
      return 'The AI model is temporarily busy. Please try again in a few seconds.';
    }
    if (raw.includes('429') || /quota|rate limit/i.test(raw)) {
      return 'AI rate limit reached. Please wait a moment and try again.';
    }
    if (raw.includes('401') || raw.includes('403') || /api key/i.test(raw)) {
      return 'Invalid or missing AI API key. Check server/.env and restart the server.';
    }
    return 'The AI provider returned an error. Please try again.';
  }
  if (code === 'PAYLOAD_TOO_LARGE') return 'That note is too large. Please keep it under 200 KB.';
  return raw;
}

async function request(path, body) {
  const options = body && {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  };
  const response = await fetch(`/api${path}`, options).catch(() => {
    throw new Error('Cannot reach the server. Is it running on port 3000?');
  });
  const data = await response.json().catch(() => null);
  if (!response.ok || !data) throw new Error(formatApiError(response.status, data));
  return data;
}

export const api = {
  listItems: () => request('/items'),
  ingest: (item) => request('/ingest', item),
  query: (question) => request('/query', { question }),
};
