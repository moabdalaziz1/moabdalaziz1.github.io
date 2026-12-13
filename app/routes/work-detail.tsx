import { Link } from 'react-router';
import { FiArrowLeft, FiArrowRight, FiChevronDown, FiExternalLink, FiGithub, FiGlobe } from 'react-icons/fi';
import { SiAppstore, SiGoogleplay } from 'react-icons/si';
import type { Route } from './+types/work-detail';
import { ButtonLink } from '../components/ButtonLink';
import { Copy, TodoNote } from '../components/Copy';
import { NotFoundContent } from '../components/NotFoundContent';
import { ProjectVisual } from '../components/ProjectVisual';
import { Tag } from '../components/Tag';
import { getProject, projects, type CaseStudy, type Project } from '../data/projects';
import { pageMeta } from '../lib/meta';
import { isTodo } from '../lib/todo';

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

      {/* Confidential work has no screenshot: a compact placeholder sits beside the
          title so the case study text stays above the fold. */}
      <div className={project.image ? '' : 'mt-8 grid items-center gap-8 lg:grid-cols-[1fr_340px] lg:gap-12'}>
        <header className={`max-w-3xl ${project.image ? 'mt-8' : ''}`}>
          <p className="eyebrow">
            {project.platform === 'mobile' ? 'Mobile app' : 'Web app'}
            {project.domain ? ` · ${project.domain}` : ''}
          </p>
          <h1 className="mt-3 text-4xl font-semibold sm:text-6xl">{project.title}</h1>
          <p className="mt-5 text-lg leading-relaxed text-muted sm:text-xl">{project.summary}</p>
          {project.note && (
            <div className="mt-4">
              <Copy text={project.note} className="text-sm leading-relaxed text-muted" />
            </div>
          )}
          {(project.demoUrl || project.repoUrl || project.links) && (
            <div className="mt-8 flex flex-wrap gap-3">
              {project.links?.map((link, i) => {
                const Icon = linkIcons[link.kind];
                return (
                  <ButtonLink key={link.href} to={link.href} variant={i === 0 ? 'primary' : 'secondary'} external>
                    <Icon aria-hidden /> {link.label}
                  </ButtonLink>
                );
              })}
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

        <div
          className={`animate-rise card overflow-hidden ${project.image ? 'mt-12' : ''}`}
          style={{ animationDelay: '80ms' }}
        >
          <ProjectVisual project={project} variant={project.image ? 'large' : 'compact'} />
        </div>
      </div>

      <div className="mt-14 grid gap-12 lg:grid-cols-[1fr_300px]">
        <div>
          {project.caseStudy ? (
            <CaseStudySections project={project} caseStudy={project.caseStudy} />
          ) : (
            <>
              <section>
                <h2 className="text-2xl font-semibold">Overview</h2>
                <p className="mt-4 text-lg leading-relaxed text-muted">{project.overview}</p>
              </section>
              <WhatIBuilt project={project} />
            </>
          )}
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
              {project.stackNote && (
                <dd className="mt-4">
                  <Copy text={project.stackNote} />
                </dd>
              )}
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

const linkIcons = { 'app-store': SiAppstore, 'google-play': SiGoogleplay, web: FiGlobe } as const;

function SectionTitle({ children }: { children: string }) {
  return <h2 className="text-2xl font-semibold">{children}</h2>;
}

function BulletList({ items }: { items: string[] }) {
  return (
    <ul className="grid gap-3">
      {items.map((item) =>
        isTodo(item) ? (
          <li key={item}>
            <TodoNote text={item} />
          </li>
        ) : (
          <li key={item} className="flex gap-3 leading-relaxed text-muted">
            <span className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-accent" aria-hidden />
            {item}
          </li>
        ),
      )}
    </ul>
  );
}

function WhatIBuilt({ project }: { project: Project }) {
  return (
    <section className="mt-14">
      <SectionTitle>What I built</SectionTitle>
      <ol className="mt-6 grid gap-4">
        {(project.highlights ?? []).map((item, i) => (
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
  );
}

/**
 * Short enough to skim in under a minute: Problem or goal → My role and what I
 * built → Challenge → Outcome. The deep dive stays collapsed for readers who want it.
 */
function CaseStudySections({ project, caseStudy }: { project: Project; caseStudy: CaseStudy }) {
  const { problem, role, owned, deepDive, challenge, outcome } = caseStudy;
  return (
    <>
      <section>
        <SectionTitle>Problem or goal</SectionTitle>
        <div className="mt-4 grid gap-4">
          <p className="text-lg leading-relaxed text-muted">{project.overview}</p>
          {problem.map((text) => (
            <Copy key={text} text={text} />
          ))}
        </div>
      </section>

      <section className="mt-14">
        <SectionTitle>My role and what I built</SectionTitle>
        <p className="mt-4 leading-relaxed text-muted">{role}</p>
        <div className="mt-5">
          <BulletList items={owned} />
        </div>
      </section>

      <section className="mt-14">
        <SectionTitle>One technical challenge</SectionTitle>
        <div className="card mt-6 grid gap-6 p-6 sm:p-8">
          {isTodo(challenge.title) ? (
            <TodoNote text={challenge.title} />
          ) : (
            <h3 className="text-lg font-semibold">{challenge.title}</h3>
          )}
          <div className="grid gap-3">
            <p className="text-xs font-medium tracking-wide text-muted uppercase">The problem</p>
            {challenge.context.map((text) => (
              <Copy key={text} text={text} />
            ))}
          </div>
          <div className="grid gap-3">
            <p className="text-xs font-medium tracking-wide text-muted uppercase">How I solved it</p>
            <BulletList items={challenge.solution} />
          </div>
        </div>
      </section>

      <section className="mt-14">
        <SectionTitle>Outcome</SectionTitle>
        <div className="mt-4 grid gap-4">
          {outcome.map((text) => (
            <Copy key={text} text={text} />
          ))}
        </div>
      </section>

      {deepDive && (
        <details id={deepDive.id} className="disclosure group card mt-14 scroll-mt-24 overflow-hidden">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-4 p-6 transition hover:bg-surface-2 sm:p-8 [&::-webkit-details-marker]:hidden">
            <span>
              <span className="eyebrow block">{deepDive.eyebrow}</span>
              <span className="mt-2 block font-display text-xl font-semibold">{deepDive.title}</span>
            </span>
            <span className="inline-flex shrink-0 items-center gap-2 text-sm font-medium text-accent">
              <span className="group-open:hidden">Read more</span>
              <span className="hidden group-open:inline">Show less</span>
              <FiChevronDown className="transition group-open:rotate-180" aria-hidden />
            </span>
          </summary>
          <div className="border-t border-line p-6 sm:p-8">
            <p className="leading-relaxed text-muted">{deepDive.intro}</p>
            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              {deepDive.groups.map((group) => (
                <div key={group.title} className="rounded-xl border border-line bg-bg/60 p-5">
                  <h3 className="font-semibold">{group.title}</h3>
                  <div className="mt-3 grid gap-3">
                    {group.points.map((point) => (
                      <Copy key={point} text={point} className="text-sm leading-relaxed text-muted" />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </details>
      )}
    </>
  );
}
