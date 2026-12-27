// 로컬에서 보기: node scripts/serve.mjs [포트]
import http from 'node:http';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const ROOT = fileURLToPath(new URL('../site', import.meta.url)), PORT = +process.argv[2] || 4173;
const TYPE = { html: 'text/html; charset=utf-8', js: 'text/javascript', css: 'text/css', json: 'application/json', svg: 'image/svg+xml', png: 'image/png', woff2: 'font/woff2', xml: 'application/xml', txt: 'text/plain; charset=utf-8' };
if (!existsSync(ROOT)) { console.error('site/가 없습니다. 먼저 node scripts/build.mjs를 돌려 주세요.'); process.exit(1); }

http.createServer((req, res) => {
  let file;
  try { file = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://localhost').pathname)); } catch { res.writeHead(400).end(); return; }
  if (file !== ROOT && !file.startsWith(ROOT + path.sep)) { res.writeHead(403).end(); return; }
  if (existsSync(file) && statSync(file).isDirectory()) file = path.join(file, 'index.html');
  const found = existsSync(file); if (!found) file = path.join(ROOT, '404.html');
  res.writeHead(found ? 200 : 404, { 'content-type': TYPE[file.split('.').pop()] || 'application/octet-stream' }).end(readFileSync(file));
}).listen(PORT, '127.0.0.1', () => console.log(`http://127.0.0.1:${PORT}`));
