import type { IncomingMessage, ServerResponse } from 'node:http';
import { gateway } from '../server/github.js';

const serve = gateway();
export default async function github(
  req: IncomingMessage,
  res: ServerResponse,
) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'GET' || req.headers['sec-fetch-site'] === 'cross-site') {
    res.writeHead(req.method !== 'GET' ? 405 : 403).end();
    return;
  }
  const query = (req.url ?? '').split('?').slice(1).join('?');
  if (query.length > 128) {
    res.writeHead(400).end();
    return;
  }
  const ip = process.env.VERCEL
    ? String(req.headers['x-vercel-forwarded-for'] ?? req.socket.remoteAddress)
    : req.socket.remoteAddress;
  const response = await serve(
    new URLSearchParams(query),
    ip ?? 'unknown',
    process.env.GITHUB_TOKEN?.trim(),
  );
  response.headers.forEach((value, name) => res.setHeader(name, value));
  res.writeHead(response.status).end(await response.text());
}
