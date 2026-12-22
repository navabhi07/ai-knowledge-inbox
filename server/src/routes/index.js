import { Router } from 'express';
import { parseIngest, parseQuery } from '../lib/validate.js';

export function createRouter({ ingest, query, repository }) {
  const router = Router();

  router.post('/ingest', async (req, res) => {
    res.status(201).json({ item: await ingest(parseIngest(req.body)) });
  });

  router.get('/items', (_req, res) => {
    res.json({ items: repository.list() });
  });

  router.post('/query', async (req, res) => {
    res.json(await query(parseQuery(req.body)));
  });

  return router;
}
