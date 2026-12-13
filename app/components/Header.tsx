import { useEffect, useState } from 'react';
import { Link, NavLink } from 'react-router';
import { FiDownload, FiMenu, FiX } from 'react-icons/fi';
import { Logo } from './Logo';
import { navLinks, site } from '../data/site';
import { ThemeToggle } from './ThemeToggle';

const linkClass = ({ isActive }: { isActive: boolean }) =>
  `relative rounded-full px-4 py-2 text-sm font-medium transition ${
    isActive ? 'bg-surface-2 text-fg' : 'text-muted hover:text-fg'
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

  // The menu panel is rendered outside <header> on purpose: the header's
  // backdrop-filter would become the containing block of a `fixed` child, which
  // squashed the panel to the header's height and let the links spill over the page.
  return (
    <>
      <header
        className={`sticky top-0 z-50 transition duration-300 ${
          menuOpen
            ? 'border-b border-line bg-bg'
            : scrolled
              ? 'border-b border-line bg-bg/80 backdrop-blur-xl'
              : 'border-b border-transparent'
        }`}
      >
        <div className="container-page flex h-16 items-center justify-between gap-4">
          <Link to="/" className="group flex items-center gap-3" aria-label={`${site.name} — home`}>
            <Logo className="h-9 w-9 shrink-0 rounded-[0.5rem] shadow-[0_6px_20px_-6px_var(--accent)] transition group-hover:rotate-[-6deg]" />
            <span className="hidden font-display font-semibold sm:block">{site.name}</span>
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
              className="hidden items-center gap-2 rounded-full bg-accent px-4 py-2 text-sm font-semibold text-white transition hover:brightness-110 sm:inline-flex"
            >
              <FiDownload aria-hidden /> CV
            </a>
            <button
              type="button"
              className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-line md:hidden"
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
                `rounded-2xl px-4 py-4 font-display text-2xl font-semibold ${
                  isActive ? 'bg-surface text-accent' : 'text-fg'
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
            className="mt-auto inline-flex items-center justify-center gap-2 rounded-full bg-accent px-5 py-3.5 font-semibold text-white"
          >
            <FiDownload aria-hidden /> Download CV
          </a>
        </nav>
      )}
    </>
  );
}
