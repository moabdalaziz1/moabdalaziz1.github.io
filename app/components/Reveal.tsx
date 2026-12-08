import { useEffect, useRef, useState } from 'react';
import type { CSSProperties, ReactNode } from 'react';

interface RevealProps {
  children: ReactNode;
  /** Seconds to wait before animating in. */
  delay?: number;
  className?: string;
}

/**
 * Fades and lifts its content in once it scrolls into view.
 * Content is only hidden while JS runs and motion is allowed (see `.reveal` in
 * app.css), so prerendered HTML, no-JS visitors and reduced-motion users see it.
 */
export function Reveal({ children, delay = 0, className = '' }: RevealProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin: '0px 0px -60px 0px' },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const style = delay ? ({ transitionDelay: `${delay}s` } as CSSProperties) : undefined;

  return (
    <div ref={ref} className={`reveal ${visible ? 'is-visible' : ''} ${className}`} style={style}>
      {children}
    </div>
  );
}
