import { FiEdit3 } from 'react-icons/fi';

/** Placeholder the owner still has to fill in. Clearly marked so it can't pass for real copy. */
export function TodoNote({ text, className = '' }: { text: string; className?: string }) {
  return (
    <span
      className={`flex gap-2 rounded-xl border border-dashed border-accent/60 bg-accent/5 px-4 py-3 text-sm leading-relaxed text-fg ${className}`}
    >
      <FiEdit3 className="mt-1 shrink-0 text-accent" aria-hidden />
      <span>
        <strong className="font-semibold text-accent">TODO</strong> {text.replace(/^TODO:\s*/, '')}
      </span>
    </span>
  );
}

/**
 * A paragraph of copy. Text from "TODO:" onwards renders as a TODO callout,
 * so a string can hold real copy followed by a placeholder.
 */
export function Copy({ text, className = 'leading-relaxed text-muted' }: { text: string; className?: string }) {
  const at = text.indexOf('TODO:');
  if (at === -1) return <p className={className}>{text}</p>;
  if (at === 0) return <TodoNote text={text} />;
  return (
    <div className="grid gap-3">
      <p className={className}>{text.slice(0, at).trim()}</p>
      <TodoNote text={text.slice(at)} />
    </div>
  );
}
