export function cosineSimilarity(a, b) {
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  return normA && normB ? dot / Math.sqrt(normA * normB) : 0;
}

/** Brute-force search: exact and simple, O(number of chunks) per query. */
export function topMatches(queryVector, chunks, k) {
  return chunks
    .map(({ embedding, ...chunk }) => ({ ...chunk, score: cosineSimilarity(queryVector, embedding) }))
    .sort((a, b) => b.score - a.score)
    .slice(0, k);
}
