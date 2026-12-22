export function createItemRepository(db) {
  const insertItem = db.prepare(
    'INSERT INTO items (source_type, title, url, content, created_at) VALUES (?, ?, ?, ?, ?)'
  );
  const insertChunk = db.prepare(
    'INSERT INTO chunks (item_id, position, text, embedding, embedding_model) VALUES (?, ?, ?, ?, ?)'
  );
  const selectItems = db.prepare(`
    SELECT i.id, i.source_type AS sourceType, i.title, i.url, i.created_at AS createdAt,
           substr(i.content, 1, 200) AS preview, COUNT(c.id) AS chunkCount
    FROM items i LEFT JOIN chunks c ON c.item_id = i.id
    GROUP BY i.id ORDER BY i.id DESC
  `);
  const selectChunks = db.prepare(`
    SELECT c.item_id AS itemId, c.position, c.text, c.embedding, i.title, i.url, i.source_type AS sourceType
    FROM chunks c JOIN items i ON i.id = c.item_id
    WHERE c.embedding_model = ?
  `);

  return {
    /** Saves the item and its chunks in one transaction, so no half-indexed items exist. */
    save({ sourceType, title, url = null, content }, chunks, model) {
      const createdAt = new Date().toISOString();
      db.exec('BEGIN');
      try {
        const id = Number(insertItem.run(sourceType, title, url, content, createdAt).lastInsertRowid);
        chunks.forEach((chunk, position) =>
          insertChunk.run(id, position, chunk.text, JSON.stringify(chunk.embedding), model)
        );
        db.exec('COMMIT');
        return { id, sourceType, title, url, createdAt, preview: content.slice(0, 200), chunkCount: chunks.length };
      } catch (error) {
        db.exec('ROLLBACK');
        throw error;
      }
    },
    list: () => selectItems.all(),
    chunksForModel: (model) =>
      selectChunks.all(model).map((row) => ({ ...row, embedding: JSON.parse(row.embedding) })),
  };
}
