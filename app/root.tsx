import { Links, Meta, Outlet, Scripts, ScrollRestoration, isRouteErrorResponse } from 'react-router';
import type { ReactNode } from 'react';
import type { Route } from './+types/root';
import { Header } from './components/Header';
import { Footer } from './components/Footer';
import { CvLinks } from './components/CvLinks';
import { NotFoundContent } from './components/NotFoundContent';
import { site } from './data/site';
import lalezar from '@fontsource/lalezar/files/lalezar-latin-400-normal.woff2?url';
import rubik from '@fontsource-variable/rubik/files/rubik-latin-wght-normal.woff2?url';
import './app.css';

export const links: Route.LinksFunction = () => [
  { rel: 'preload', href: lalezar, as: 'font', type: 'font/woff2', crossOrigin: 'anonymous' },
  { rel: 'preload', href: rubik, as: 'font', type: 'font/woff2', crossOrigin: 'anonymous' },
  { rel: 'icon', type: 'image/svg+xml', href: '/favicon.svg' },
  { rel: 'icon', type: 'image/png', sizes: '32x32', href: '/favicon-32.png' },
  { rel: 'apple-touch-icon', href: '/apple-touch-icon.png' },
];

// Runs before first paint and applies the saved theme. Dark is the default; switch to light if the visitor chose it.
const themeScript = `try{if(localStorage.getItem('theme')==='light')document.documentElement.classList.remove('dark')}catch(e){}`;

const personJsonLd = JSON.stringify({
  '@context': 'https://schema.org',
  '@type': 'Person',
  name: site.name,
  alternateName: site.alias,
  url: `${site.url}/`,
  jobTitle: site.title,
  address: { '@type': 'PostalAddress', addressLocality: 'Cairo', addressCountry: 'EG' },
  knowsAbout: ['React Native', 'Expo', 'TypeScript', 'React', 'Next.js', 'Vue.js'],
  sameAs: [site.github, site.linkedin],
});

export function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className="dark" suppressHydrationWarning>
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="theme-color" content="#0f2527" />
        <meta name="author" content={site.name} />
        <meta name="google-site-verification" content="4oSE9mxxkXHGYjy9SAALNQSvxLxqot8zvRt9lIhTUOY" />
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: personJsonLd }} />
        <Meta />
        <Links />
      </head>
      <body className="min-h-dvh">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[100] focus:rounded-lg focus:bg-accent focus:px-4 focus:py-2 focus:text-on-accent"
        >
          Skip to content
        </a>
        <Header />
        <main id="main">{children}</main>
        <Footer />
        <CvLinks />
        <ScrollRestoration />
        <Scripts />
      </body>
    </html>
  );
}

export default function App() {
  return <Outlet />;
}

export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
  if (isRouteErrorResponse(error) && error.status === 404) return <NotFoundContent />;

  return (
    <section className="container-page py-32 text-center">
      <h1 className="text-5xl">Something went wrong</h1>
      <p className="mt-4 text-muted">Please refresh the page or go back home.</p>
      {import.meta.env.DEV && error instanceof Error && (
        <pre className="mx-auto mt-8 max-w-2xl overflow-auto rounded-md bg-surface p-4 text-left text-xs">
          {error.stack}
        </pre>
      )}
    </section>
  );
}
