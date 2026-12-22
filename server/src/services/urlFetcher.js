import { lookup } from 'node:dns/promises';
import { BlockList, isIP } from 'node:net';
import * as cheerio from 'cheerio';
import { AppError, badRequest } from '../lib/errors.js';
import { config } from '../config.js';

const privateRanges = new BlockList();
for (const [net, prefix] of [['0.0.0.0', 8], ['10.0.0.0', 8], ['100.64.0.0', 10], ['127.0.0.0', 8],
  ['169.254.0.0', 16], ['172.16.0.0', 12], ['192.168.0.0', 16]]) privateRanges.addSubnet(net, prefix, 'ipv4');
for (const [net, prefix] of [['::', 128], ['::1', 128], ['fc00::', 7], ['fe80::', 10]])
  privateRanges.addSubnet(net, prefix, 'ipv6');

/** Blocks requests to internal addresses (SSRF protection). */
export async function assertPublicUrl(rawUrl) {
  let url;
  try {
    url = new URL(rawUrl);
  } catch {
    throw badRequest('"url" is not a valid URL');
  }
  if (!['http:', 'https:'].includes(url.protocol)) throw badRequest('Only http and https URLs are allowed');

  const host = url.hostname.replace(/^\[|\]$/g, '');
  const addresses = isIP(host)
    ? [{ address: host, family: isIP(host) }]
    : await lookup(host, { all: true }).catch(() => {
        throw badRequest(`Could not resolve host "${host}"`);
      });
  if (addresses.some(({ address, family }) => privateRanges.check(address, `ipv${family}`))) {
    throw badRequest('URLs pointing to private or local addresses are not allowed');
  }
  return url;
}

const fetchFailed = (message) => new AppError(422, 'URL_FETCH_FAILED', message);

async function download(rawUrl) {
  let url = await assertPublicUrl(rawUrl);
  const signal = AbortSignal.timeout(config.limits.fetchTimeoutMs);

  for (let hop = 0; hop < 5; hop++) {
    const response = await fetch(url, { redirect: 'manual', signal, headers: { 'User-Agent': 'KnowledgeInbox/1.0' } });
    const location = response.headers.get('location');
    if (response.status < 300 || response.status >= 400 || !location) return response;
    url = await assertPublicUrl(new URL(location, url).href); // re-check every redirect
  }
  throw fetchFailed('Too many redirects');
}

async function readLimited(response) {
  const parts = [];
  let total = 0;
  for await (const part of response.body) {
    total += part.length;
    if (total > config.limits.pageBytes) throw fetchFailed('Page is too large');
    parts.push(part);
  }
  return Buffer.concat(parts).toString('utf8');
}

export function extractText(html) {
  const $ = cheerio.load(html);
  $('script, style, noscript, nav, header, footer, aside, form, svg, iframe').remove();
  const title = $('title').first().text().trim();
  const root = $('article').length ? $('article').first() : $('main').length ? $('main').first() : $('body');
  root.find('p, h1, h2, h3, h4, li, br, div, tr').append('\n');
  const text = root.text().replace(/[ \t]+/g, ' ').replace(/\s*\n\s*/g, '\n').trim();
  return { title, text };
}

export async function fetchPage(rawUrl) {
  try {
    const response = await download(rawUrl);
    if (!response.ok) throw fetchFailed(`The page returned HTTP ${response.status}`);

    const type = response.headers.get('content-type') ?? '';
    if (!/text\/(html|plain)/.test(type)) throw fetchFailed(`Unsupported content type: ${type || 'unknown'}`);

    const body = await readLimited(response);
    const { title, text } = type.includes('html') ? extractText(body) : { title: '', text: body.trim() };
    if (!text) throw fetchFailed('No readable text found (the page may need JavaScript)');
    return { title: title || rawUrl, text };
  } catch (error) {
    if (error instanceof AppError) throw error;
    throw fetchFailed(`Could not fetch the URL: ${error.message}`);
  }
}
