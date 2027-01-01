// Statische server voor public/. Geen dependencies.
//   node server.mjs           → http://localhost:8600 (alleen deze computer)
//   node server.mjs --https   → https op het thuisnetwerk, voor de telefoon
import { createServer as http } from 'node:http';
import { createServer as https } from 'node:https';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { networkInterfaces, hostname } from 'node:os';
import { extname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('./public', import.meta.url));
const secure = process.argv.includes('--https');
const port = Number(process.env.PORT) || (secure ? 8643 : 8600);
const TYPES = { '.png': 'image/png', '.html': 'text/html; charset=utf-8', '.mjs': 'text/javascript', '.js': 'text/javascript', '.css': 'text/css', '.wasm': 'application/wasm' };
const HEADERS = {
  // connect-src 'self' blokkeert ook de gebruiksstatistieken die MediaPipe naar Google wil sturen.
  'Content-Security-Policy': "default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; connect-src 'self'; object-src 'none'; base-uri 'none'; form-action 'none'",
  'Permissions-Policy': 'camera=(self), microphone=()',
  'Referrer-Policy': 'no-referrer',
  'Cache-Control': 'no-cache',
};

async function handle(req, res) {
  try {
    const path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    const file = resolve(join(root, path === '/' ? 'index.html' : path));
    if (!file.startsWith(root + sep)) throw new Error('outside root');
    const body = await readFile(file);
    res.writeHead(200, { ...HEADERS, 'Content-Type': TYPES[extname(file)] || 'application/octet-stream' }).end(body);
  } catch {
    res.writeHead(404, HEADERS).end('niet gevonden');
  }
}

const lan = Object.values(networkInterfaces()).flat().filter((n) => n.family === 'IPv4' && !n.internal).map((n) => n.address);
const local = `${hostname().replace(/\.local$/, '')}.local`;

function certificate() {
  const dir = fileURLToPath(new URL('./.cert', import.meta.url));
  const key = join(dir, 'key.pem'), cert = join(dir, 'cert.pem');
  if (!existsSync(cert)) {
    mkdirSync(dir, { recursive: true, mode: 0o700 });
    const san = ['DNS:localhost', `DNS:${local}`, 'IP:127.0.0.1', ...lan.map((ip) => `IP:${ip}`)].join(',');
    execFileSync('openssl', ['req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-days', '30', '-keyout', key, '-out', cert,
      '-subj', '/CN=tandenpoets-poc', '-addext', `subjectAltName=${san}`, '-addext', 'extendedKeyUsage=serverAuth'], { stdio: 'ignore' });
  }
  return { key: readFileSync(key), cert: readFileSync(cert) };
}

if (secure) {
  https(certificate(), handle).listen(port, '0.0.0.0', () => {
    console.log('Open op je telefoon (zelfde wifi):');
    for (const host of [local, ...lan]) console.log(`  https://${host}:${port}`);
  });
} else {
  http(handle).listen(port, '127.0.0.1', () => console.log(`Open http://localhost:${port}`));
}
