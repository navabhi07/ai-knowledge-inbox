import { config } from './config.js';
import { openDatabase } from './db/database.js';
import { createAiClient } from './services/aiClient.js';
import { fetchPage } from './services/urlFetcher.js';
import { createApp } from './app.js';
import { logger } from './lib/logger.js';

if (!config.ai.apiKey) {
  logger.fatal('OPENAI_API_KEY is missing. Copy .env.example to .env and fill it in.');
  process.exit(1);
}

const app = createApp({
  db: await openDatabase(config.dbPath),
  aiClient: createAiClient(config.ai, config.limits.aiTimeoutMs),
  fetchPage,
});

app.listen(config.port, '127.0.0.1', (error) => {
  if (error) {
    logger.fatal({ err: error }, 'server failed to start');
    process.exit(1);
  }
  logger.info({ port: config.port }, 'server started');
});
