import { Link } from 'react-router';
import { FiArrowLeft, FiArrowRight, FiChevronDown, FiExternalLink, FiGithub, FiGlobe, FiLock } from 'react-icons/fi';
import { SiAppstore, SiGoogleplay } from 'react-icons/si';
import type { Route } from './+types/work-detail';
import { ButtonLink } from '../components/ButtonLink';
import { Copy, TodoNote } from '../components/Copy';
import { Corner } from '../components/Corner';
import { InsideDrawer } from '../components/InsideDrawer';
import { NotFoundContent } from '../components/NotFoundContent';
import { getDrawer } from '../data/drawers';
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

  const drawer = project.image ? undefined : getDrawer(project.slug);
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
    <article className="container-page pt-8 sm:pt-12">
      <Link to="/work" className="link inline-flex items-center gap-2">
        <FiArrowLeft aria-hidden /> All work
      </Link>

      <header className={`mt-6 ${drawer ? 'grid items-start gap-x-12 lg:grid-cols-[minmax(0,1fr)_24rem]' : ''}`}>
        <div className="max-w-4xl">
          <h1 className="text-6xl leading-[0.95] sm:text-8xl">{project.title}</h1>
          <p className="mt-3 text-lg text-muted">
            {project.platform === 'mobile' ? 'Mobile app' : 'Web app'}
            {project.domain ? `, ${project.domain.toLowerCase()}` : ''}
          </p>
          <p className="mt-5 max-w-3xl text-xl leading-relaxed">{project.summary}</p>
          {project.note && (
            <div className="mt-4">
              <Copy text={project.note} className="leading-relaxed text-muted" />
            </div>
          )}
          {project.confidential && (
            <p className="paper mt-6 inline-flex items-center gap-2.5 px-4 py-2.5">
              <FiLock className="shrink-0" aria-hidden /> Client work under NDA, so there are no screenshots here.
            </p>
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
        </div>
        {drawer && <InsideDrawer drawer={drawer} className="hidden pt-40 lg:block" />}
        {project.image && (
          <div className="mt-40 sm:mt-52 lg:mt-14">
            <Corner page="case" />
            <img
              src={project.image}
              alt={`${project.title} screenshot`}
              className="aspect-[16/9] w-full rounded-sm border-8 border-paper object-cover object-top shadow-lg sm:border-[14px]"
            />
          </div>
        )}
      </header>

      <div className="mt-14 grid grid-cols-1 gap-12 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div>
          {project.caseStudy ? (
            <CaseStudySections project={project} caseStudy={project.caseStudy} />
          ) : (
            <>
              <section>
                <SectionTitle>Overview</SectionTitle>
                <p className="mt-4 text-lg leading-relaxed">{project.overview}</p>
              </section>
              <WhatIBuilt project={project} />
            </>
          )}
        </div>

        <aside className="lg:sticky lg:top-24 lg:self-start">
          <dl className="border-t border-line">
            {facts.map((fact) => (
              <div key={fact.label} className="border-b border-line py-4">
                <dt className="text-sm text-muted">{fact.label}</dt>
                <dd className="mt-0.5 font-medium">{fact.value}</dd>
              </div>
            ))}
            <div className="border-b border-line py-4">
              <dt className="text-sm text-muted">Tech stack</dt>
              <dd className="mt-0.5 leading-relaxed font-medium">{project.stack.join(', ')}</dd>
              {project.stackNote && (
                <dd className="mt-4">
                  <Copy text={project.stackNote} />
                </dd>
              )}
            </div>
          </dl>
        </aside>
      </div>

      {/* On phones the case study comes first */}
      {drawer && <InsideDrawer drawer={drawer} className="mx-auto mt-48 max-w-md lg:hidden" />}

      <nav aria-label="More projects" className="mt-20 grid gap-x-12 gap-y-8 border-t border-line pt-8 sm:grid-cols-2">
        <Link to={`/work/${prev.slug}`} prefetch="intent" className="hover:text-accent">
          <span className="inline-flex items-center gap-2 text-muted">
            <FiArrowLeft aria-hidden /> Previous
          </span>
          <span className="block font-display text-3xl leading-tight sm:text-4xl">{prev.title}</span>
        </Link>
        <Link to={`/work/${next.slug}`} prefetch="intent" className="text-right hover:text-accent">
          <span className="inline-flex items-center gap-2 text-muted">
            Next <FiArrowRight aria-hidden />
          </span>
          <span className="block font-display text-3xl leading-tight sm:text-4xl">{next.title}</span>
        </Link>
      </nav>
    </article>
  );
}

const linkIcons = { 'app-store': SiAppstore, 'google-play': SiGoogleplay, web: FiGlobe } as const;

function SectionTitle({ children }: { children: string }) {
  return <h2 className="text-4xl leading-tight">{children}</h2>;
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
          <li key={item} className="flex gap-3 leading-relaxed">
            <span className="mt-2.5 h-1.5 w-1.5 shrink-0 bg-accent" aria-hidden />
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
      <ol className="mt-6 grid gap-6">
        {(project.highlights ?? []).map((item) => (
          <li key={item.title}>
            <h3 className="text-2xl leading-tight">{item.title}</h3>
            <p className="mt-1 leading-relaxed">{item.body}</p>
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
          <p className="text-lg leading-relaxed">{project.overview}</p>
          {problem.map((text) => (
            <Copy key={text} text={text} className="leading-relaxed" />
          ))}
        </div>
      </section>

      <section className="mt-14">
        <SectionTitle>My role and what I built</SectionTitle>
        <p className="mt-4 leading-relaxed">{role}</p>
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
            <h3 className="text-2xl leading-tight">{challenge.title}</h3>
          )}
          <div className="grid gap-3">
            <p className="font-medium text-accent">The problem</p>
            {challenge.context.map((text) => (
              <Copy key={text} text={text} className="leading-relaxed" />
            ))}
          </div>
          <div className="grid gap-3">
            <p className="font-medium text-accent">How I solved it</p>
            <BulletList items={challenge.solution} />
          </div>
        </div>
      </section>

      <section className="mt-14">
        <SectionTitle>Outcome</SectionTitle>
        <div className="mt-4 grid gap-4">
          {outcome.map((text) => (
            <Copy key={text} text={text} className="leading-relaxed" />
          ))}
        </div>
      </section>

      {deepDive && (
        <details id={deepDive.id} className="disclosure group card mt-14 scroll-mt-24 overflow-hidden">
          <summary className="flex cursor-pointer list-none flex-wrap items-center justify-between gap-4 p-6 transition hover:bg-surface-2 sm:p-8 [&::-webkit-details-marker]:hidden">
            <span>
              <span className="block text-muted">{deepDive.eyebrow}</span>
              <span className="block font-display text-3xl leading-tight">{deepDive.title}</span>
            </span>
            <span className="inline-flex shrink-0 items-center gap-2 font-medium text-accent">
              <span className="group-open:hidden">Read more</span>
              <span className="hidden group-open:inline">Show less</span>
              <FiChevronDown className="transition group-open:rotate-180" aria-hidden />
            </span>
          </summary>
          <div className="border-t border-line p-6 sm:p-8">
            <p className="leading-relaxed">{deepDive.intro}</p>
            <div className="mt-8 grid gap-x-10 gap-y-8 sm:grid-cols-2">
              {deepDive.groups.map((group) => (
                <div key={group.title}>
                  <h3 className="text-2xl leading-tight">{group.title}</h3>
                  <div className="mt-3 grid gap-3">
                    {group.points.map((point) => (
                      <Copy key={point} text={point} className="leading-relaxed" />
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
