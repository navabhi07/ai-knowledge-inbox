import express from 'express';
import { createRouter } from './routes/index.js';
import { requestLogger } from './middleware/requestLogger.js';
import { errorHandler } from './middleware/errorHandler.js';
import { createItemRepository } from './db/itemRepository.js';
import { createIngestService } from './services/ingestService.js';
import { createQueryService } from './services/queryService.js';

/** Wires dependencies together. Tests pass in a fake AI client. */
export function createApp({ db, aiClient, fetchPage }) {
  const repository = createItemRepository(db);
  const app = express();

  app.use(requestLogger);
  app.use(express.json({ limit: '200kb' }));
  app.use(
    createRouter({
      repository,
      ingest: createIngestService({ repository, aiClient, fetchPage }),
      query: createQueryService({ repository, aiClient }),
    })
  );
  app.use((req, res) =>
    res.status(404).json({ error: { code: 'NOT_FOUND', message: `No route for ${req.method} ${req.path}`, requestId: req.id } })
  );
  app.use(errorHandler);
  return app;
}
