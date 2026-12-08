import type { MetaDescriptor } from 'react-router';
import { site } from '../data/site';

interface PageMeta {
  /** Page title without the site name; omit for the home page. */
  title?: string;
  description: string;
  path: string;
}

export function pageMeta({ title, description, path }: PageMeta): MetaDescriptor[] {
  const fullTitle = title
    ? `${title} — ${site.name}`
    : `${site.name} — ${site.title} (React Native & React)`;
  // GitHub Pages serves folder URLs with a trailing slash (/work/).
  const url = `${site.url}${path === '/' ? '/' : `${path}/`}`;
  const image = `${site.url}/og-image.png`;

  return [
    { title: fullTitle },
    { name: 'description', content: description },
    { tagName: 'link', rel: 'canonical', href: url },
    { property: 'og:type', content: 'website' },
    { property: 'og:site_name', content: site.name },
    { property: 'og:title', content: fullTitle },
    { property: 'og:description', content: description },
    { property: 'og:url', content: url },
    { property: 'og:image', content: image },
    { name: 'twitter:card', content: 'summary_large_image' },
    { name: 'twitter:title', content: fullTitle },
    { name: 'twitter:description', content: description },
    { name: 'twitter:image', content: image },
  ];
}
