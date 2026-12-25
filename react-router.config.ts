import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { copyFile, readdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import type { Config } from '@react-router/dev/config';
import cv from './app/data/cv.json';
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

const sha256 = async (file: string) => createHash('sha256').update(await readFile(file)).digest('hex');

/** Fails the build if a private photo from character-refs/ was copied or imported into the output. */
async function assertNoPrivatePhotos(outputDir: string) {
  const refsDir = path.resolve('character-refs');
  if (!existsSync(refsDir)) return; // Git-ignored, so it never exists on CI.

  const listFiles = async (dir: string) =>
    (await readdir(dir, { recursive: true, withFileTypes: true }))
      .filter((entry) => entry.isFile())
      .map((entry) => path.join(entry.parentPath, entry.name));

  const privateHashes = new Set(await Promise.all((await listFiles(refsDir)).map(sha256)));
  for (const file of await listFiles(outputDir)) {
    if (file.includes('character-refs') || privateHashes.has(await sha256(file))) {
      throw new Error(`Private photo from character-refs/ found in the build output: ${file}`);
    }
  }
}

/** The curtain shows pictures of the CV, so they have to be of the same CV as the one people download. */
async function assertCvPictures() {
  if ((await sha256(path.join('public', site.resumeUrl))) !== cv.sha256) {
    throw new Error('The CV has changed, but its pictures have not. Run `python scripts/cv.py` (see the top of that file).');
  }
}

export default {
  // Static site for GitHub Pages: no server, every page prerendered to HTML.
  ssr: false,
  prerender: pages,
  async buildEnd({ reactRouterConfig }) {
    const client = path.join(reactRouterConfig.buildDirectory, 'client');

    await assertCvPictures();
    await assertNoPrivatePhotos(reactRouterConfig.buildDirectory);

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
