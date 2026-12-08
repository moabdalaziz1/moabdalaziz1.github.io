import { Link } from 'react-router';
import { FiArrowLeft, FiArrowRight, FiExternalLink, FiGithub } from 'react-icons/fi';
import type { Route } from './+types/work-detail';
import { ButtonLink } from '../components/ButtonLink';
import { NotFoundContent } from '../components/NotFoundContent';
import { ProjectVisual } from '../components/ProjectVisual';
import { Tag } from '../components/Tag';
import { getProject, projects } from '../data/projects';
import { pageMeta } from '../lib/meta';

export function meta({ params }: Route.MetaArgs) {
  const project = getProject(params.slug);
  if (!project) return [{ title: 'Project not found — Mohamed Abdulaziz' }];
  return pageMeta({ title: project.title, path: `/work/${project.slug}`, description: project.summary });
}

export default function WorkDetail({ params }: Route.ComponentProps) {
  const project = getProject(params.slug);
  if (!project) return <NotFoundContent />;

  const index = projects.indexOf(project);
  const prev = projects[(index - 1 + projects.length) % projects.length];
  const next = projects[(index + 1) % projects.length];

  const facts = [
    { label: 'Company', value: project.company },
    { label: 'Role', value: project.role },
    { label: 'Platform', value: project.platform === 'mobile' ? 'iOS & Android' : 'Web' },
    { label: 'Period', value: project.period },
  ].filter((fact): fact is { label: string; value: string } => Boolean(fact.value));

  return (
    <article className="container-page pt-12 sm:pt-16">
      <Link to="/work" className="inline-flex items-center gap-2 text-sm text-muted hover:text-fg">
        <FiArrowLeft aria-hidden /> All work
      </Link>

      <header className="mt-8 max-w-3xl">
        <p className="eyebrow">
          {project.platform === 'mobile' ? 'Mobile app' : 'Web app'}
          {project.domain ? ` · ${project.domain}` : ''}
        </p>
        <h1 className="mt-3 text-4xl font-semibold sm:text-6xl">{project.title}</h1>
        <p className="mt-5 text-lg leading-relaxed text-muted sm:text-xl">{project.summary}</p>
        {(project.demoUrl || project.repoUrl) && (
          <div className="mt-8 flex flex-wrap gap-3">
            {project.demoUrl && (
              <ButtonLink to={project.demoUrl} external>
                Live demo <FiExternalLink aria-hidden />
              </ButtonLink>
            )}
            {project.repoUrl && (
              <ButtonLink to={project.repoUrl} variant="secondary" external>
                <FiGithub aria-hidden /> Source code
              </ButtonLink>
            )}
          </div>
        )}
      </header>

      <div className="animate-rise card mt-12 overflow-hidden" style={{ animationDelay: '80ms' }}>
        <ProjectVisual project={project} large />
      </div>

      <div className="mt-14 grid gap-12 lg:grid-cols-[1fr_300px]">
        <div>
          <section>
            <h2 className="text-2xl font-semibold">Overview</h2>
            <p className="mt-4 text-lg leading-relaxed text-muted">{project.overview}</p>
          </section>

          <section className="mt-14">
            <h2 className="text-2xl font-semibold">What I built</h2>
            <ol className="mt-6 grid gap-4">
              {project.highlights.map((item, i) => (
                <li key={item.title} className="card flex gap-5 p-6">
                    <span className="font-display text-sm font-semibold text-accent">
                      {String(i + 1).padStart(2, '0')}
                    </span>
                    <div>
                      <h3 className="font-semibold">{item.title}</h3>
                      <p className="mt-2 leading-relaxed text-muted">{item.body}</p>
                    </div>
                </li>
              ))}
            </ol>
          </section>
        </div>

        <aside className="lg:sticky lg:top-24 lg:self-start">
          <dl className="card divide-y divide-line">
            {facts.map((fact) => (
              <div key={fact.label} className="p-5">
                <dt className="text-xs font-medium tracking-wide text-muted uppercase">{fact.label}</dt>
                <dd className="mt-1 font-medium">{fact.value}</dd>
              </div>
            ))}
            <div className="p-5">
              <dt className="text-xs font-medium tracking-wide text-muted uppercase">Tech stack</dt>
              <dd className="mt-3 flex flex-wrap gap-2">
                {project.stack.map((tech) => (
                  <Tag key={tech}>{tech}</Tag>
                ))}
              </dd>
            </div>
          </dl>
        </aside>
      </div>

      <nav aria-label="More projects" className="mt-20 grid gap-4 border-t border-line pt-10 sm:grid-cols-2">
        <Link to={`/work/${prev.slug}`} prefetch="intent" className="card group p-6 transition hover:border-accent/50">
          <span className="inline-flex items-center gap-2 text-sm text-muted">
            <FiArrowLeft className="transition group-hover:-translate-x-0.5" aria-hidden /> Previous
          </span>
          <span className="mt-2 block font-display text-lg font-semibold">{prev.title}</span>
        </Link>
        <Link to={`/work/${next.slug}`} prefetch="intent" className="card group p-6 text-right transition hover:border-accent/50">
          <span className="inline-flex items-center gap-2 text-sm text-muted">
            Next <FiArrowRight className="transition group-hover:translate-x-0.5" aria-hidden />
          </span>
          <span className="mt-2 block font-display text-lg font-semibold">{next.title}</span>
        </Link>
      </nav>
    </article>
  );
}
