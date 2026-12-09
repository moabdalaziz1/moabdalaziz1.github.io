import type { ReactNode } from 'react';
import { Link } from 'react-router';

type Variant = 'primary' | 'secondary' | 'ghost';

interface ButtonLinkProps {
  to: string;
  children: ReactNode;
  variant?: Variant;
  /** Open in a new tab (external links). */
  external?: boolean;
  download?: boolean;
  className?: string;
}

const base =
  'inline-flex items-center justify-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold transition duration-200 active:scale-[0.98]';

const variants: Record<Variant, string> = {
  primary:
    'bg-accent text-white shadow-[0_8px_30px_-8px_var(--accent)] hover:-translate-y-0.5 hover:brightness-110',
  secondary: 'border border-line bg-surface text-fg hover:-translate-y-0.5 hover:border-accent/60',
  ghost: 'text-muted hover:text-fg',
};

export function ButtonLink({
  to,
  children,
  variant = 'primary',
  external,
  download,
  className = '',
}: ButtonLinkProps) {
  const classes = `${base} ${variants[variant]} ${className}`;

  if (external || download || /^(https?:|mailto:)/.test(to) || to.endsWith('.pdf')) {
    return (
      <a
        href={to}
        className={classes}
        {...(download ? { download: '' } : {})}
        {...(external ? { target: '_blank', rel: 'noreferrer' } : {})}
      >
        {children}
      </a>
    );
  }

  return (
    <Link to={to} className={classes} prefetch="intent">
      {children}
    </Link>
  );
}
