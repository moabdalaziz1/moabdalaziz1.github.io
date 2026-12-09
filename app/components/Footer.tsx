import { Link } from 'react-router';
import { navLinks, site } from '../data/site';
import { socialLinks } from '../lib/social';


export function Footer() {
  return (
    <footer className="mt-24 border-t border-line">
      <div className="container-page flex flex-col gap-8 py-10 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="font-display font-semibold">{site.name}</p>
          <p className="mt-1 text-sm text-muted">
            {site.title} · {site.location}
          </p>
        </div>
        <nav aria-label="Footer" className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-muted">
          {navLinks.map((link) => (
            <Link key={link.to} to={link.to} className="hover:text-fg">
              {link.label}
            </Link>
          ))}
        </nav>
        <div className="flex gap-2">
          {socialLinks.map(({ href, label, icon: Icon }) => (
            <a
              key={label}
              href={href}
              aria-label={label}
              title={label}
              {...(href.startsWith('http') ? { target: '_blank', rel: 'noreferrer' } : {})}
              className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-line text-muted transition hover:border-accent/60 hover:text-fg"
            >
              <Icon aria-hidden />
            </a>
          ))}
        </div>
      </div>
      <p className="container-page pb-8 text-xs text-muted">
        © {new Date().getFullYear()} {site.name}.
      </p>
    </footer>
  );
}
