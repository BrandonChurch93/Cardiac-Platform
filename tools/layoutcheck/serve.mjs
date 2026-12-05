// A static file server on the loopback address for one directory. Every
// request and its status is kept so the audit can show what was served.
import {createServer} from 'node:http';
import {existsSync, readFileSync, statSync} from 'node:fs';
import {extname, join, resolve, sep} from 'node:path';

const mime = {'.html': 'text/html; charset=utf-8', '.js': 'application/javascript', '.mjs': 'application/javascript', '.css': 'text/css',
  '.json': 'application/json', '.glb': 'model/gltf-binary', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2', '.wasm': 'application/wasm', '.ico': 'image/x-icon', '.txt': 'text/plain; charset=utf-8'};

export async function serve(dir) {
  const root = resolve(dir), log = [];
  const server = createServer((req, res) => {
    let status = 400;
    try {
      const pathname = decodeURIComponent(new URL(req.url, 'http://127.0.0.1').pathname);
      let f = resolve(root, '.' + pathname);
      if (f !== root && !f.startsWith(root + sep)) status = 403;
      else {
        if (existsSync(f) && statSync(f).isDirectory()) f = join(f, 'index.html');
        if (!existsSync(f) || !statSync(f).isFile()) status = 404;
        else {
          status = 200;
          res.writeHead(200, {'content-type': mime[extname(f)] ?? 'application/octet-stream', 'cache-control': 'no-store'});
          res.end(readFileSync(f)); log.push([status, req.url]); return;
        }
      }
    } catch { status = 400; }
    log.push([status, req.url]); res.writeHead(status); res.end();
  });
  await new Promise(ok => server.listen(0, '127.0.0.1', ok));
  return {origin: 'http://127.0.0.1:' + server.address().port, log, close: () => new Promise(ok => server.close(ok))};
}
