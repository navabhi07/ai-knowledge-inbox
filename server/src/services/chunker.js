/**
 * Splits text into chunks of at most `size` characters. It prefers to cut at a
 * paragraph, then a sentence, then a word, and repeats `overlap` characters so
 * a fact that sits on a boundary is not lost.
 */
export function chunkText(text, { size, overlap }) {
  const clean = text.replace(/\r/g, '').replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim();
  const chunks = [];
  let start = 0;

  while (start < clean.length) {
    let end = Math.min(start + size, clean.length);
    if (end < clean.length) end = start + findBreak(clean.slice(start, end), size);
    const piece = clean.slice(start, end).trim();
    if (piece) chunks.push(piece);
    if (end >= clean.length) break;
    start = Math.max(end - overlap, start + 1);
  }
  return chunks;
}

function findBreak(window, size) {
  for (const separator of ['\n\n', '. ', '\n', ' ']) {
    const index = window.lastIndexOf(separator);
    if (index > size / 2) return index + separator.length;
  }
  return window.length;
}
