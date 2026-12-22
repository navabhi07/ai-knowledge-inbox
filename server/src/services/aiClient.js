import { AppError } from '../lib/errors.js';

/** Works with any OpenAI-compatible API (OpenAI, Ollama, etc.). */
export function createAiClient({ baseUrl, apiKey, chatModel, embeddingModel }, timeoutMs) {
  async function post(path, body) {
    let response;
    try {
      response = await fetch(`${baseUrl}${path}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(timeoutMs),
      });
    } catch (error) {
      throw new AppError(502, 'AI_UNREACHABLE', `Could not reach the AI provider: ${error.message}`);
    }
    if (!response.ok) {
      const detail = (await response.text()).slice(0, 300);
      throw new AppError(502, 'AI_ERROR', `AI provider returned ${response.status}: ${detail}`);
    }
    return response.json();
  }

  return {
    embeddingModel,
    async embed(texts) {
      const vectors = [];
      for (let i = 0; i < texts.length; i += 64) {
        const { data } = await post('/embeddings', { model: embeddingModel, input: texts.slice(i, i + 64) });
        vectors.push(...data.sort((a, b) => a.index - b.index).map((d) => d.embedding));
      }
      return vectors;
    },
    async chat(messages) {
      const data = await post('/chat/completions', { model: chatModel, messages, temperature: 0.1 });
      return data.choices[0].message.content;
    },
  };
}
