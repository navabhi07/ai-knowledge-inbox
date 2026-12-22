const env = process.env;

export const config = {
  port: Number(env.PORT ?? 4000),
  dbPath: env.DB_PATH ?? './data/inbox.db',
  ai: {
    baseUrl: env.AI_BASE_URL ?? env.OPENAI_BASE_URL ?? 'https://generativelanguage.googleapis.com/v1beta/openai',
    apiKey: env.AI_API_KEY ?? env.OPENAI_API_KEY ?? '',
    chatModel: env.AI_CHAT_MODEL ?? env.CHAT_MODEL ?? 'gemini-3.8-flash',
    embeddingModel: env.AI_EMBEDDING_MODEL ?? env.EMBEDDING_MODEL ?? 'gemini-embedding-001',
  },
  chunk: { size: 800, overlap: 150 },
  retrieval: { topK: 4 },
  limits: { noteChars: 50_000, pageBytes: 2_000_000, questionChars: 1_000, fetchTimeoutMs: 10_000, aiTimeoutMs: 60_000 },
};
