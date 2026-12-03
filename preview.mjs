import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { execFile } from 'node:child_process';

const types = { html:'text/html; charset=utf-8', js:'text/javascript', mjs:'text/javascript', css:'text/css', jpg:'image/jpeg', webp:'image/webp', png:'image/png', wav:'audio/wav', m4a:'audio/mp4' };
const port = Number(process.argv[2] ?? 4173);
const server = createServer(async (request,response) => {
  const path = new URL(request.url, 'http://localhost').pathname;
  const relative = path === '/' ? 'index.html' : path === '/flashback/' ? 'flashback/index.html' : path.slice(1);
  const extension = relative.split('.').at(-1);
  if (!/^(index\.html|(tactical|flashback)\/(?:[a-z0-9-]+\/)*[a-z0-9.-]+)$/.test(relative) || !types[extension]) {
    response.writeHead(404); response.end(); return;
  }
  try {
    const bytes = await readFile(new URL(relative, import.meta.url));
    response.writeHead(200, { 'Content-Type':types[extension], 'Cache-Control':'no-store' });
    response.end(bytes);
  } catch {
    response.writeHead(404); response.end();
  }
});
server.listen(port, '127.0.0.1', () => {
  const url = `http://127.0.0.1:${port}/`;
  console.log(`Battle Cannon: ${url}`);
  if (process.platform === 'win32' && process.argv.includes('--open')) {
    execFile('rundll32.exe', ['url.dll,FileProtocolHandler', url], error => {
      if (error) console.log('Open the URL above in your browser.');
    });
  }
});
