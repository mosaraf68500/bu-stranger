#!/usr/bin/env node
/**
 * Run the whole app for testing from phones on the same Wi-Fi.
 *
 *   npm run dev:lan
 *
 * Browsers only allow the microphone on HTTPS (or localhost), so this starts the API and the
 * web dev server as usual and puts a single HTTPS reverse proxy in front of both:
 *
 *   https://<your-lan-ip>:3443/            → Next.js dev server (:3030)
 *   https://<your-lan-ip>:3443/api/v1/*    → API (:5050)
 *   https://<your-lan-ip>:3443/socket.io/* → API websockets (:5050)
 *
 * Same origin for everything means the self-signed certificate only has to be accepted once.
 */
import { execFileSync, spawn } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import https from 'node:https';
import { networkInterfaces } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import httpProxy from 'http-proxy';
import qrcode from 'qrcode-terminal';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const PROXY_PORT = Number(process.env.LAN_PORT ?? 3443);
const WEB_PORT = 3030;
const API_PORT = 5050;

function lanIp() {
  const candidates = Object.entries(networkInterfaces())
    .flatMap(([name, addrs]) => (addrs ?? []).map((a) => ({ name, ...a })))
    .filter((a) => a.family === 'IPv4' && !a.internal);
  const preferred = candidates.find((a) => /^(en|eth|wlan|wl)/.test(a.name)) ?? candidates[0];
  if (!preferred) throw new Error('No LAN IPv4 address found. Are you connected to Wi-Fi?');
  return preferred.address;
}

/** Self-signed certificate for the LAN IP, regenerated when the IP changes. */
function ensureCert(ip) {
  const dir = join(root, '.certs');
  const key = join(dir, 'lan-key.pem');
  const cert = join(dir, 'lan-cert.pem');
  const stamp = join(dir, 'lan-ip.txt');
  if (existsSync(cert) && existsSync(stamp) && readFileSync(stamp, 'utf8') === ip) {
    return { key: readFileSync(key), cert: readFileSync(cert) };
  }
  mkdirSync(dir, { recursive: true });
  execFileSync('openssl', [
    'req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-sha256', '-days', '365',
    '-keyout', key, '-out', cert,
    '-subj', '/CN=BU Stranger LAN',
    '-addext', `subjectAltName=IP:${ip},DNS:localhost,IP:127.0.0.1`,
  ], { stdio: 'ignore' });
  writeFileSync(stamp, ip);
  return { key: readFileSync(key), cert: readFileSync(cert) };
}

const ip = lanIp();
const origin = `https://${ip}:${PROXY_PORT}`;
const tls = ensureCert(ip);

const children = [];
function run(name, color, args, env) {
  const child = spawn('npm', args, { cwd: root, env: { ...process.env, ...env, FORCE_COLOR: '1' }, stdio: ['ignore', 'pipe', 'pipe'] });
  const tag = `\x1b[${color}m[${name}]\x1b[0m `;
  const pipe = (stream, out) =>
    stream.on('data', (chunk) => out.write(chunk.toString().replace(/^(?=.)/gm, tag)));
  pipe(child.stdout, process.stdout);
  pipe(child.stderr, process.stderr);
  child.on('exit', (code) => {
    console.log(`${tag}exited (${code})`);
    shutdown(code ?? 1);
  });
  children.push(child);
}

run('api', 35, ['--prefix', 'backend', 'run', 'dev'], {
  CORS_ORIGINS: `${origin},http://localhost:${WEB_PORT},http://127.0.0.1:${WEB_PORT},http://${ip}:${WEB_PORT}`,
});
run('web', 36, ['--prefix', 'frontend', 'run', 'dev'], {
  NEXT_PUBLIC_API_URL: origin,
  NEXT_PUBLIC_SITE_URL: origin,
  API_URL_INTERNAL: `http://localhost:${API_PORT}`,
  NEXT_PUBLIC_DEV_API_PORT: String(API_PORT),
  LAN_HOST: ip,
});

const proxy = httpProxy.createProxyServer({ xfwd: true, ws: true });
proxy.on('error', (err, _req, res) => {
  if (res && 'writeHead' in res && !res.headersSent) {
    res.writeHead(502, { 'Content-Type': 'text/plain' });
    res.end('Starting up… refresh in a few seconds.');
  } else res?.destroy?.();
});

const targetFor = (url = '/') =>
  url.startsWith('/api/v1') || url.startsWith('/socket.io') ? `http://localhost:${API_PORT}` : `http://localhost:${WEB_PORT}`;

const server = https.createServer(tls, (req, res) => proxy.web(req, res, { target: targetFor(req.url) }));
server.on('upgrade', (req, socket, head) => proxy.ws(req, socket, head, { target: targetFor(req.url) }));
server.listen(PROXY_PORT, '0.0.0.0', () => {
  console.log(`\n\x1b[1m📱 Open on your phone (same Wi-Fi):\x1b[0m  \x1b[32m${origin}\x1b[0m\n`);
  qrcode.generate(origin, { small: true });
  console.log(
    '\nFirst visit shows a certificate warning (self-signed). Tap "Advanced" → "Proceed" (Chrome)\n' +
      'or "Show Details" → "visit this website" (Safari). Then allow the microphone for voice calls.\n' +
      'Use the same https link on this computer too (accept the warning once).\n',
  );
});

let stopping = false;
function shutdown(code = 0) {
  if (stopping) return;
  stopping = true;
  server.close();
  for (const child of children) child.kill('SIGTERM');
  setTimeout(() => process.exit(code), 500);
}
process.on('SIGINT', () => shutdown(0));
process.on('SIGTERM', () => shutdown(0));
