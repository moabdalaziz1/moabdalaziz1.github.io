import { Link } from 'react-router';
import { navLinks, site } from '../data/site';
import { socialLinks } from '../lib/social';

export function Footer() {
  return (
    <footer className="mt-24 border-t border-line">
      <div className="container-page grid gap-8 py-10 md:grid-cols-[1fr_auto_auto] md:gap-14">
        <div>
          <p className="font-display text-3xl leading-tight">{site.name}</p>
          <p className="mt-1 text-muted">
            {site.title}, {site.location}
          </p>
          <p className="mt-4 text-sm text-muted">© {new Date().getFullYear()}</p>
        </div>
        <nav aria-label="Footer" className="grid grid-cols-2 content-start gap-x-8 md:grid-cols-1">
          {navLinks.map((link) => (
            <Link key={link.to} to={link.to} className="py-1.5 hover:text-accent hover:underline">
              {link.label}
            </Link>
          ))}
        </nav>
        <ul className="grid content-start">
          {socialLinks.map(({ href, label, icon: Icon }) => (
            <li key={label}>
              <a
                href={href}
                {...(href.startsWith('http') ? { target: '_blank', rel: 'noreferrer' } : {})}
                className="inline-flex items-center gap-2.5 py-1.5 hover:text-accent hover:underline"
              >
                <Icon aria-hidden /> {label}
              </a>
            </li>
          ))}
        </ul>
      </div>
    </footer>
  );
}
