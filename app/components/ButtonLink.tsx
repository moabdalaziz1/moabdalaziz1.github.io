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
  'inline-flex min-h-11 items-center justify-center gap-2 rounded-lg px-4 py-2 font-medium transition-colors sm:px-5';

const variants: Record<Variant, string> = {
  primary: 'bg-accent text-on-accent hover:bg-fg hover:text-bg',
  secondary: 'bg-fg text-bg hover:bg-accent hover:text-on-accent',
  ghost: 'bg-bg/80 underline decoration-2 underline-offset-4 hover:text-accent',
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
