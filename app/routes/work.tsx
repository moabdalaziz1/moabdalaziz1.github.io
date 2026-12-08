import { useState } from 'react';
import { FiChevronDown, FiExternalLink, FiGithub } from 'react-icons/fi';
import { ProjectCard } from '../components/ProjectCard';
import { Reveal } from '../components/Reveal';
import { SectionHeading } from '../components/SectionHeading';
import { earlyWork, projects, type Project } from '../data/projects';
import { pageMeta } from '../lib/meta';

export function meta() {
  return pageMeta({
    title: 'Work',
    path: '/work',
    description:
      'Case studies of mobile and web products — the SEVEN fintech app, Bing, TEU Logistics, OPD e-learning — plus freelance and personal projects.',
  });
}

const filters = [
  { id: 'all', label: 'All', match: () => true },
  { id: 'mobile', label: 'Mobile', match: (p: Project) => p.platform === 'mobile' },
  { id: 'web', label: 'Web', match: (p: Project) => p.platform === 'web' },
  { id: 'company', label: 'Company', match: (p: Project) => p.kind === 'company' },
  { id: 'freelance', label: 'Freelance', match: (p: Project) => p.kind === 'freelance' },
  { id: 'personal', label: 'Personal', match: (p: Project) => p.kind === 'personal' },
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
        description="Mobile and web products I’ve built at work, for clients, and on my own. Company work is under NDA, so it’s described in words rather than screenshots."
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

      <details className="group card mt-16 p-6 sm:p-8">
        <summary className="flex cursor-pointer list-none items-center justify-between gap-4 [&::-webkit-details-marker]:hidden">
          <span>
            <span className="font-display text-lg font-semibold">Early work (2021)</span>
            <span className="mt-1 block text-sm text-muted">
              Practice projects from the Hsoub front-end course.
            </span>
          </span>
          <FiChevronDown className="shrink-0 text-xl text-muted transition group-open:rotate-180" aria-hidden />
        </summary>
        <ul className="mt-6 divide-y divide-line">
          {earlyWork.map((item) => (
            <li key={item.title} className="flex flex-wrap items-center justify-between gap-3 py-4">
              <div>
                <p className="font-medium">{item.title}</p>
                <p className="text-sm text-muted">{item.stack}</p>
              </div>
              <div className="flex gap-4 text-sm">
                <a href={item.demoUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 text-muted hover:text-accent">
                  <FiExternalLink aria-hidden /> Demo
                </a>
                <a href={item.repoUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 text-muted hover:text-accent">
                  <FiGithub aria-hidden /> Code
                </a>
              </div>
            </li>
          ))}
        </ul>
      </details>
    </section>
  );
}
