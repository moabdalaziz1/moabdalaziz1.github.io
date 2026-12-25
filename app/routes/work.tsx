import { useState } from 'react';
import { FiGithub } from 'react-icons/fi';
import { Drawers } from '../components/Drawers';
import { RoomHeader } from '../components/RoomHeader';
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
    <>
      <RoomHeader page="work" title="Projects & case studies">
        <p className="mt-5 text-lg leading-relaxed sm:text-xl">
          Mobile and web products I’ve built at work and for clients. Most company work is under NDA, so it’s described in
          words rather than screenshots.
        </p>
        <div role="group" aria-label="Filter projects" className="mt-8 flex flex-wrap gap-x-1 gap-y-2">
          {filters.map((f) => (
            <button
              key={f.id}
              type="button"
              aria-pressed={f.id === filter}
              onClick={() => setFilter(f.id)}
              className="min-h-11 rounded-lg px-4 font-medium transition-colors hover:text-accent aria-pressed:bg-fg aria-pressed:text-bg"
            >
              {f.label} {projects.filter(f.match).length}
            </button>
          ))}
        </div>
      </RoomHeader>

      <section className="container-page">
        <Drawers projects={visible} />
        <p className="mt-14 max-w-2xl leading-relaxed">
          Outside work I build small practice projects to try out new tools. They’re on{' '}
          <a href={site.github} target="_blank" rel="noreferrer" className="link inline-flex items-center gap-1">
            <FiGithub aria-hidden /> GitHub
          </a>
          .
        </p>
      </section>
    </>
  );
}
