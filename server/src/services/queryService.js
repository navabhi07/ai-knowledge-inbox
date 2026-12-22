import { topMatches } from './vectorSearch.js';
import { buildMessages } from './prompt.js';
import { config } from '../config.js';
import { logger } from '../lib/logger.js';

export function createQueryService({ repository, aiClient }) {
  return async function query({ question }) {
    const startedAt = Date.now();
    const chunks = repository.chunksForModel(aiClient.embeddingModel);
    if (!chunks.length) {
      return { answer: 'Nothing is saved yet. Add a note or URL first.', sources: [] };
    }

    const [queryVector] = await aiClient.embed([question]);
    const matches = topMatches(queryVector, chunks, config.retrieval.topK);
    const answer = await aiClient.chat(buildMessages(question, matches));

    logger.info(
      { scanned: chunks.length, scores: matches.map((m) => Number(m.score.toFixed(3))), ms: Date.now() - startedAt },
      'query answered'
    );
    return {
      answer,
      sources: matches.map((m, i) => ({
        ref: i + 1,
        itemId: m.itemId,
        title: m.title,
        url: m.url,
        sourceType: m.sourceType,
        snippet: m.text,
        score: Number(m.score.toFixed(3)),
        cited: answer.includes(`[${i + 1}]`),
      })),
    };
  };
}
