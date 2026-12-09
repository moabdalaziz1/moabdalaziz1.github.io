import { FiLock } from 'react-icons/fi';
import type { Project } from '../data/projects';

interface ProjectVisualProps {
  project: Project;
  /** Larger variant used at the top of a case study. */
  large?: boolean;
}

const initials = (title: string) =>
  title
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word[0])
    .join('')
    .toUpperCase();

/**
 * Screenshot when the project has one; otherwise (confidential company work)
 * a branded placeholder: gradient, monogram, and a phone or browser outline.
 */
export function ProjectVisual({ project, large }: ProjectVisualProps) {
  const aspect = large ? 'aspect-[16/9]' : 'aspect-[16/10]';

  if (project.image) {
    return (
      <div className={`${aspect} overflow-hidden bg-surface-2`}>
        <img
          src={project.image}
          alt={`${project.title} screenshot`}
          loading="lazy"
          className="h-full w-full object-cover object-top transition duration-500 group-hover:scale-[1.03]"
        />
      </div>
    );
  }

  const [from, to] = project.palette ?? ['#7C83FF', '#22D3EE'];
  const isMobile = project.platform === 'mobile';

  return (
    <div
      className={`${aspect} relative flex items-center justify-center overflow-hidden`}
      style={{
        background: `radial-gradient(120% 120% at 0% 0%, ${from}55, transparent 55%), radial-gradient(120% 120% at 100% 100%, ${to}44, transparent 55%), var(--surface-2)`,
      }}
      role="img"
      aria-label={`${project.title} (confidential client work)`}
    >
      <div className="bg-grid absolute inset-0 opacity-60" aria-hidden />
      <div
        className={`relative flex items-center justify-center border border-white/15 bg-white/5 shadow-2xl backdrop-blur-sm transition duration-500 group-hover:-translate-y-1 ${
          isMobile ? 'h-[72%] aspect-[9/19] rounded-[1.6rem]' : 'h-[62%] aspect-[16/10] rounded-xl'
        }`}
        aria-hidden
      >
        {isMobile ? (
          <span className="absolute top-2 h-1.5 w-10 rounded-full bg-white/25" />
        ) : (
          <span className="absolute top-2 left-3 flex gap-1">
            <i className="h-1.5 w-1.5 rounded-full bg-white/30" />
            <i className="h-1.5 w-1.5 rounded-full bg-white/30" />
            <i className="h-1.5 w-1.5 rounded-full bg-white/30" />
          </span>
        )}
        <span
          className={`font-display font-bold text-white ${large ? 'text-4xl' : 'text-2xl'}`}
          style={{ textShadow: `0 0 30px ${from}` }}
        >
          {initials(project.title)}
        </span>
      </div>
      <span className="absolute right-3 bottom-3 inline-flex items-center gap-1.5 rounded-full bg-black/40 px-2.5 py-1 text-[11px] font-medium text-white/85 backdrop-blur">
        <FiLock aria-hidden /> Client work · NDA
      </span>
    </div>
  );
}
