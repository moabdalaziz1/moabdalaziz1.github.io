import { useSyncExternalStore } from 'react';
import { FiMoon, FiSun } from 'react-icons/fi';
import { happen } from '../lib/moments';

type Theme = 'dark' | 'light';

// The theme lives on <html class="dark">; watch that class as the source of truth.
function subscribe(onChange: () => void) {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
  return () => observer.disconnect();
}
const getTheme = (): Theme => (document.documentElement.classList.contains('dark') ? 'dark' : 'light');
// Prerendered HTML can't know the visitor's choice.
const getServerTheme = (): Theme | null => null;

/** Switches the `dark` class on <html>; the choice persists in localStorage. */
export function ThemeToggle() {
  const theme = useSyncExternalStore<Theme | null>(subscribe, getTheme, getServerTheme);

  const toggle = () => {
    const next: Theme = theme === 'dark' ? 'light' : 'dark';
    document.documentElement.classList.toggle('dark', next === 'dark');
    try {
      localStorage.setItem('theme', next);
    } catch {
      // Storage can be unavailable (private mode); the toggle still works for this visit.
    }
    happen(next === 'light' ? 'morning' : 'night');
  };

  const label = theme === 'light' ? 'Switch to dark theme' : 'Switch to light theme';

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={label}
      title={label}
      className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-lg text-fg transition-colors hover:text-accent"
    >
      {theme === 'light' ? <FiMoon aria-hidden /> : <FiSun aria-hidden />}
    </button>
  );
}
