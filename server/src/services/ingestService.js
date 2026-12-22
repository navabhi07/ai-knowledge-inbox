import { chunkText } from './chunker.js';
import { config } from '../config.js';
import { logger } from '../lib/logger.js';

export function createIngestService({ repository, aiClient, fetchPage }) {
  async function toItem(input) {
    if (input.type === 'note') {
      return { sourceType: 'note', title: input.content.split('\n')[0].slice(0, 80), content: input.content };
    }
    const page = await fetchPage(input.url);
    return { sourceType: 'url', title: page.title, url: input.url, content: page.text };
  }

  return async function ingest(input) {
    const startedAt = Date.now();
    const item = await toItem(input);
    const texts = chunkText(item.content, config.chunk);
    const vectors = await aiClient.embed(texts);
    const chunks = texts.map((text, i) => ({ text, embedding: vectors[i] }));
    const saved = repository.save(item, chunks, aiClient.embeddingModel);
    logger.info({ itemId: saved.id, type: saved.sourceType, chunks: chunks.length, ms: Date.now() - startedAt }, 'item ingested');
    return saved;
  };
}
