import type { ReactNode } from 'react';

/** The big title at the top of a page. */
export function PageHeading({ title, children }: { title: ReactNode; children?: ReactNode }) {
  return (
    <header className="max-w-4xl pt-12 sm:pt-20">
      <h1 className="text-6xl leading-[0.95] sm:text-8xl">{title}</h1>
      {children && <p className="mt-5 max-w-2xl text-lg leading-relaxed sm:text-xl">{children}</p>}
    </header>
  );
}
