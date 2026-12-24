import type { ReactNode } from 'react';

interface RowProps {
  label: ReactNode;
  children: ReactNode;
  as?: 'li' | 'div';
}

/** One line of a ruled list: what it is on the left, the details on the right. */
export function Row({ label, children, as: Tag = 'li' }: RowProps) {
  return (
    <Tag className="grid gap-x-12 gap-y-2 border-t border-line py-6 md:grid-cols-[16rem_1fr]">
      {label}
      <div>{children}</div>
    </Tag>
  );
}
