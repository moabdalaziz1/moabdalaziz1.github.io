import { useEffect, useState } from 'react';
import { Link, NavLink } from 'react-router';
import { FiDownload, FiMenu, FiX } from 'react-icons/fi';
import { Logo } from './Logo';
import { navLinks, site } from '../data/site';
import { ThemeToggle } from './ThemeToggle';

const linkClass = ({ isActive }: { isActive: boolean }) =>
  `px-3 py-2 font-medium underline-offset-8 transition-colors hover:text-accent ${
    isActive ? 'underline decoration-accent decoration-[3px]' : ''
  }`;

export function Header() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const closeMenu = () => setMenuOpen(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Esc closes the menu, and the page behind it shouldn't scroll. Lock <html>
  // only: also locking <body> turns it into a scroll container, and the sticky
  // header then scrolls out of view with the page.
  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && closeMenu();
    const root = document.documentElement;
    document.addEventListener('keydown', onKey);
    root.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      root.style.overflow = '';
    };
  }, [menuOpen]);

  return (
    <>
      <header
        className={`sticky top-0 z-50 border-b bg-bg [view-transition-name:site-header] transition-colors ${
          menuOpen || scrolled ? 'border-line' : 'border-transparent'
        }`}
      >
        <div className="container-page flex h-16 items-center justify-between gap-4">
          <Link to="/" className="flex items-center gap-3 min-h-11" aria-label={`${site.name} — home`}>
            <Logo className="h-9 w-9 shrink-0" />
            <span className="hidden font-display text-xl whitespace-nowrap sm:block">{site.name}</span>
          </Link>

          <nav aria-label="Main" className="hidden items-center gap-1 md:flex">
            {navLinks.map((link) => (
              <NavLink key={link.to} to={link.to} className={linkClass} prefetch="intent">
                {link.label}
              </NavLink>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <ThemeToggle />
            <a
              href={site.resumeUrl}
              download
              className="hidden min-h-10 items-center gap-2 rounded-lg bg-accent px-4 font-medium text-on-accent transition-colors hover:bg-fg hover:text-bg sm:inline-flex"
            >
              <FiDownload aria-hidden /> CV
            </a>
            <button
              type="button"
              className="inline-flex h-11 w-11 items-center justify-center rounded-lg text-xl md:hidden"
              aria-label={menuOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={menuOpen}
              aria-controls="mobile-menu"
              onClick={() => setMenuOpen((open) => !open)}
            >
              {menuOpen ? <FiX aria-hidden /> : <FiMenu aria-hidden />}
            </button>
          </div>
        </div>
      </header>

      {menuOpen && (
        <nav
          id="mobile-menu"
          aria-label="Main"
          className="fixed inset-x-0 top-16 bottom-0 z-40 flex flex-col gap-2 overflow-y-auto overscroll-contain bg-bg px-5 pt-6 pb-10 md:hidden"
        >
          {navLinks.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              onClick={closeMenu}
              className={({ isActive }) =>
                `border-b border-line py-4 font-display text-4xl ${
                  isActive ? 'text-accent' : ''
                }`
              }
            >
              {link.label}
            </NavLink>
          ))}
          <a
            href={site.resumeUrl}
            download
            onClick={closeMenu}
            className="mt-auto inline-flex items-center justify-center gap-2 rounded-lg bg-accent px-5 py-3.5 font-medium text-on-accent"
          >
            <FiDownload aria-hidden /> Download CV
          </a>
        </nav>
      )}
    </>
  );
}
