import { useState } from 'react';
import { FiGithub } from 'react-icons/fi';
import { ProjectCard } from '../components/ProjectCard';
import { Reveal } from '../components/Reveal';
import { SectionHeading } from '../components/SectionHeading';
import { projects, type Project } from '../data/projects';
import { site } from '../data/site';
import { pageMeta } from '../lib/meta';

export function meta() {
  return pageMeta({
    title: 'Work',
    path: '/work',
    description:
      'Case studies of mobile and web products — the SEVEN fintech app, Bing, TEU Logistics, OPD e-learning — plus freelance client work.',
  });
}

const filters = [
  { id: 'all', label: 'All', match: () => true },
  { id: 'mobile', label: 'Mobile', match: (p: Project) => p.platform === 'mobile' },
  { id: 'web', label: 'Web', match: (p: Project) => p.platform === 'web' },
  { id: 'company', label: 'Company', match: (p: Project) => p.kind === 'company' },
  { id: 'freelance', label: 'Freelance', match: (p: Project) => p.kind === 'freelance' },
] as const;

type FilterId = (typeof filters)[number]['id'];

export default function Work() {
  const [filter, setFilter] = useState<FilterId>('all');
  const active = filters.find((f) => f.id === filter)!;
  const visible = projects.filter(active.match);

  return (
    <section className="container-page pt-16 sm:pt-24">
      <SectionHeading
        as="h1"
        eyebrow="Work"
        title="Projects & case studies"
        description="Mobile and web products I’ve built at work and for clients. Most company work is under NDA, so it’s described in words rather than screenshots."
      />

      <div role="group" aria-label="Filter projects" className="mt-10 flex flex-wrap gap-2">
        {filters.map((f) => {
          const count = projects.filter(f.match).length;
          const isActive = f.id === filter;
          return (
            <button
              key={f.id}
              type="button"
              aria-pressed={isActive}
              onClick={() => setFilter(f.id)}
              className={`rounded-full border px-4 py-2 text-sm font-medium transition ${
                isActive
                  ? 'border-accent bg-accent text-white'
                  : 'border-line bg-surface text-muted hover:border-accent/50 hover:text-fg'
              }`}
            >
              {f.label} <span className={isActive ? 'text-white/70' : 'text-muted/70'}>{count}</span>
            </button>
          );
        })}
      </div>

      <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {visible.map((project, i) => (
          <Reveal key={project.slug} delay={Math.min(i, 5) * 0.05} className="h-full">
            <ProjectCard project={project} />
          </Reveal>
        ))}
      </div>

      <p className="mt-12 text-sm text-muted">
        Outside work I build small practice projects to try out new tools. They’re on{' '}
        <a
          href={site.github}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1 font-medium text-fg hover:text-accent"
        >
          <FiGithub aria-hidden /> GitHub
        </a>
        .
      </p>
    </section>
  );
}
