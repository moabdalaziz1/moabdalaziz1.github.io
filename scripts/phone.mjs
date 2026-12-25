/**
 * Serves the finished site (`npm run build` first) to phones on the same Wi-Fi, the way GitHub Pages does: compressed,
 * and with 404.html for unknown addresses. A small meter on the page shows the frames per second and sends what it
 * measures back to this terminal. None of it is part of the site.
 */
import { createReadStream, existsSync, readFileSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { networkInterfaces } from 'node:os';
import { extname, join, resolve, sep } from 'node:path';
import { gzipSync } from 'node:zlib';

const ROOT = resolve('build/client');
const PORT = Number(process.env.PORT ?? 4180);
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.json': 'application/json', '.data': 'text/plain', '.glb': 'model/gltf-binary', '.pdf': 'application/pdf', '.txt': 'text/plain', '.xml': 'application/xml' };
const SMALLER = new Set(['.html', '.js', '.css', '.svg', '.json', '.data', '.glb', '.txt', '.xml']);

/** Runs on the phone. */
function meter() {
  const badge = document.createElement('div');
  badge.style.cssText = 'position:fixed;left:6px;bottom:6px;z-index:99;padding:2px 8px;border-radius:6px;font:600 13px/1.5 monospace;background:#000c;color:#fff;pointer-events:none';
  const send = (data) => navigator.sendBeacon('/__meter', JSON.stringify({ path: location.pathname, ...data }));
  let lcp = 0;
  let shift = 0;
  const watch = (type, use) => {
    try {
      new PerformanceObserver((list) => list.getEntries().forEach(use)).observe({ type, buffered: true });
    } catch {
      // This browser doesn't measure it
    }
  };
  watch('largest-contentful-paint', (entry) => (lcp = entry.startTime));
  watch('layout-shift', (entry) => (shift += entry.hadRecentInput ? 0 : entry.value));
  addEventListener('error', (event) => send({ error: event.message }));
  addEventListener('unhandledrejection', (event) => send({ error: String(event.reason) }));

  let last = performance.now();
  let from = last;
  let path = location.pathname;
  let frames = 0;
  let worst = 0;
  let scrolled = scrollY;
  const tick = (now) => {
    frames++;
    worst = Math.max(worst, now - last);
    last = now;
    if (now - from > 1000) {
      const fps = Math.round((frames * 1000) / (now - from));
      const canvas = [...document.querySelectorAll('canvas')].map((c) => `${c.width}x${c.height}`).join(' ') || 'none';
      badge.textContent = `${fps} fps`;
      badge.style.color = fps < 28 ? '#ff8a7a' : fps < 45 ? '#ffd27a' : '#9df0b0';
      // A tab that was in the background measures nothing
      if (now - from < 5000) send({ fps, worst: Math.round(worst), scroll: Math.round(Math.abs(scrollY - scrolled)), canvas, moved: path !== location.pathname });
      path = location.pathname;
      scrolled = scrollY;
      frames = worst = 0;
      from = now;
    }
    requestAnimationFrame(tick);
  };
  addEventListener('load', () => {
    document.body.append(badge);
    requestAnimationFrame(tick);
    setTimeout(() => {
      const [nav] = performance.getEntriesByType('navigation');
      const [paint] = performance.getEntriesByName('first-contentful-paint');
      const bytes = performance.getEntriesByType('resource').reduce((sum, entry) => sum + (entry.encodedBodySize || 0), 0);
      send({ load: { firstPaint: Math.round(paint?.startTime ?? 0), largestPaint: Math.round(lcp), loaded: Math.round(nav.loadEventEnd), shift: +shift.toFixed(3), kb: Math.round(bytes / 1024) }, screen: `${innerWidth}x${innerHeight}@${devicePixelRatio}` });
    }, 6000);
  });
}
const METER = `<script>(${meter})()</script></head>`;

const device = (agent = '') => (/iPhone/.test(agent) ? 'iPhone' : (agent.match(/Android [^;]+; ([^;)]+)/)?.[1] ?? (/Android/.test(agent) ? 'Android' : 'computer')));

createServer((request, response) => {
  const { pathname } = new URL(request.url, 'http://phone');
  if (request.method === 'POST' && pathname === '/__meter') {
    let body = '';
    request.on('data', (part) => (body.length < 10_000 ? (body += part) : request.destroy()));
    request.on('end', () => {
      try {
        console.log(JSON.stringify({ at: new Date().toTimeString().slice(0, 8), device: device(request.headers['user-agent']), ...JSON.parse(body) }));
      } catch {
        // Not from the meter
      }
      response.writeHead(204).end();
    });
    return;
  }

  let file;
  try {
    file = resolve(join(ROOT, decodeURIComponent(pathname)));
  } catch {
    return response.writeHead(400).end();
  }
  if (file !== ROOT && !file.startsWith(ROOT + sep)) return response.writeHead(403).end();
  if (existsSync(file) && statSync(file).isDirectory()) file = join(file, 'index.html');
  const found = existsSync(file);
  if (!found) file = join(ROOT, '404.html');
  const type = extname(file);
  const headers = { 'content-type': TYPES[type] ?? 'application/octet-stream', 'cache-control': 'max-age=600' };
  if (!SMALLER.has(type)) {
    response.writeHead(found ? 200 : 404, headers);
    return createReadStream(file).pipe(response);
  }
  let content = readFileSync(file);
  if (type === '.html') content = Buffer.from(content.toString().replace('</head>', () => METER));
  response.writeHead(found ? 200 : 404, { ...headers, 'content-encoding': 'gzip' }).end(gzipSync(content));
}).listen(PORT, '0.0.0.0', () => {
  for (const { address, family, internal } of Object.values(networkInterfaces()).flat()) if (family === 'IPv4' && !internal) console.log(`http://${address}:${PORT}`);
});
