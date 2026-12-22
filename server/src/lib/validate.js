import { config } from '../config.js';
import { badRequest } from './errors.js';

function requireText(value, field, maxLength) {
  if (typeof value !== 'string' || !value.trim()) throw badRequest(`"${field}" must be a non-empty string`);
  if (value.length > maxLength) throw badRequest(`"${field}" must be at most ${maxLength} characters`);
  return value.trim();
}

export function parseIngest(body = {}) {
  if (body.type === 'note') {
    return { type: 'note', content: requireText(body.content, 'content', config.limits.noteChars) };
  }
  if (body.type === 'url') {
    return { type: 'url', url: requireText(body.url, 'url', 2048) };
  }
  throw badRequest('"type" must be "note" or "url"');
}

export function parseQuery(body = {}) {
  return { question: requireText(body.question, 'question', config.limits.questionChars) };
}
