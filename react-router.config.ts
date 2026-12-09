import { copyFile, writeFile } from 'node:fs/promises';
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

    const urls = pages
      .map((page) => `  <url><loc>${site.url}${page === '/' ? '/' : `${page}/`}</loc></url>`)
      .join('\n');
    await writeFile(
      path.join(client, 'sitemap.xml'),
      `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`,
    );
  },
} satisfies Config;
