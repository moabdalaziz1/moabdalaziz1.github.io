import { Link } from 'react-router';
import { FiArrowUpRight } from 'react-icons/fi';
import type { Project } from '../data/projects';
import { ProjectVisual } from './ProjectVisual';
import { Tag } from './Tag';

const kindLabel = { company: 'Company', freelance: 'Freelance', personal: 'Personal' } as const;

export function ProjectCard({ project }: { project: Project }) {
  return (
    <Link
      to={`/work/${project.slug}`}
      prefetch="intent"
      className="card group flex h-full flex-col overflow-hidden transition duration-300 hover:-translate-y-1 hover:border-accent/50 hover:shadow-[0_20px_50px_-20px_var(--glow)]"
    >
      <ProjectVisual project={project} />
      <div className="flex flex-1 flex-col gap-3 p-6">
        <div className="flex items-center justify-between gap-3 text-xs font-medium text-muted">
          <span>
            {project.platform === 'mobile' ? 'Mobile' : 'Web'} · {kindLabel[project.kind]}
            {project.domain ? ` · ${project.domain}` : ''}
          </span>
          <FiArrowUpRight
            className="text-lg transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-accent"
            aria-hidden
          />
        </div>
        <h3 className="text-xl font-semibold">{project.title}</h3>
        <p className="text-sm leading-relaxed text-muted">{project.summary}</p>
        <div className="mt-auto flex flex-wrap gap-2 pt-2">
          {project.stack.slice(0, 4).map((tech) => (
            <Tag key={tech}>{tech}</Tag>
          ))}
        </div>
      </div>
    </Link>
  );
}
