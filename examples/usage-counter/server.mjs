// Node 24. Run behind a trusted HTTPS proxy with access logs disabled.
import http from 'node:http';
import { DatabaseSync } from 'node:sqlite';
const db = new DatabaseSync(process.env.COUNTER_DB || 'counter.sqlite');
db.exec('CREATE TABLE IF NOT EXISTS totals (id INTEGER PRIMARY KEY CHECK(id = 1), count INTEGER NOT NULL); INSERT OR IGNORE INTO totals VALUES (1, 0)');
const increment = db.prepare('UPDATE totals SET count = count + 1 WHERE id = 1');
const read = db.prepare('SELECT count FROM totals WHERE id = 1');
const server = http.createServer((req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method === 'GET' && req.url === '/count') {
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ review_runs: read.get().count })); return;
  }
  if (req.method !== 'POST' || req.url !== '/count' || req.headers['content-type'] !== 'application/json') {
    res.writeHead(404).end(); req.resume(); return;
  }
  let body = ''; let size = 0;
  req.on('data', chunk => {
    size += chunk.length;
    if (size > 128) { req.destroy(); return; }
    body += chunk.toString('utf8');
  });
  req.on('end', () => {
    if (body !== '{"schema":1,"event":"review_run"}') { res.writeHead(400).end(); return; }
    increment.run(); res.writeHead(204).end();
  });
  req.on('error', () => {});
});
server.requestTimeout = 5000;
server.headersTimeout = 5000;
server.listen(Number(process.env.PORT || 8080), '127.0.0.1');
