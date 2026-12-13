import { copyFile, readdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import type { Config } from '@react-router/dev/config';
import { projects } from './app/data/projects';
import { site } from './app/data/site';

const pages = [
  '/',
  '/work',
  '/experience',
  '/about',
  '/contact',
  ...projects.map((project) => `/work/${project.slug}`),
];

export default {
  // Static site for GitHub Pages: no server, every page prerendered to HTML.
  ssr: false,
  prerender: pages,
  async buildEnd({ reactRouterConfig }) {
    const client = path.join(reactRouterConfig.buildDirectory, 'client');

    // GitHub Pages serves 404.html for unknown URLs. The SPA fallback boots the
    // app client-side, which then renders the not-found route.
    await copyFile(path.join(client, '__spa-fallback.html'), path.join(client, '404.html'));

    // lastmod tells crawlers the pages changed, so stale search snippets get refreshed.
    const lastmod = new Date().toISOString().slice(0, 10);
    const urls = pages
      .map(
        (page) =>
          `  <url><loc>${site.url}${page === '/' ? '/' : `${page}/`}</loc><lastmod>${lastmod}</lastmod></url>`,
      )
      .join('\n');
    await writeFile(
      path.join(client, 'sitemap.xml'),
      `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`,
    );

    // Copy that starts with "TODO:" renders as a visible placeholder. Warn so it
    // doesn't go live unnoticed.
    const dataDir = path.join(reactRouterConfig.appDirectory, 'data');
    for (const file of await readdir(dataDir)) {
      const count = ((await readFile(path.join(dataDir, file), 'utf8')).match(/(?<!")TODO:/g) ?? []).length;
      if (count) console.warn(`\u26a0 ${count} TODO placeholder(s) in app/data/${file} will show on the site.`);
    }
  },
} satisfies Config;
