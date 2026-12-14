import { Link } from 'react-router';
import { FiArrowRight, FiBookOpen } from 'react-icons/fi';
import { TodoNote } from '../components/Copy';
import { Reveal } from '../components/Reveal';
import { SectionHeading } from '../components/SectionHeading';
import { Tag } from '../components/Tag';
import { education, roles } from '../data/experience';
import { site } from '../data/site';
import { pageMeta } from '../lib/meta';
import { isTodo } from '../lib/todo';

export function meta() {
  return pageMeta({
    title: 'Experience',
    path: '/experience',
    description:
      'Front-End Engineer at Uniparticle since July 2024 (React Native, Expo, TypeScript) and freelance front-end engineer on Upwork from 2023 to 2024.',
  });
}

export default function Experience() {
  return (
    <section className="container-page pt-16 sm:pt-24">
      <SectionHeading
        as="h1"
        eyebrow="Experience"
        title="Where I’ve worked"
        description={
          <>
            Mobile and web engineering across fintech, dining, logistics and e-learning. The full history
            is also in my{' '}
            <a href={site.resumeUrl} download className="text-accent hover:underline">
              CV
            </a>
            .
          </>
        }
      />

      <ol className="relative mt-16 border-l border-line pl-8 sm:pl-12">
        {roles.map((role) => (
          <li key={role.company} className="relative pb-16 last:pb-0">
            <span
              className="absolute top-1.5 -left-[calc(2rem+5px)] h-2.5 w-2.5 rounded-full bg-accent ring-4 ring-bg sm:-left-[calc(3rem+5px)]"
              aria-hidden
            />
            <Reveal>
              <p className="text-sm font-medium text-muted">{role.period}</p>
              <h2 className="mt-2 text-2xl font-semibold sm:text-3xl">
                {role.title} <span className="text-muted">·</span>{' '}
                <span className="text-accent">{role.company}</span>
              </h2>
              <p className="mt-3 max-w-3xl leading-relaxed text-muted">{role.summary}</p>

              <div className="mt-8 grid gap-4 md:grid-cols-2">
                {role.groups.map((group) => (
                  <div key={group.label} className="card p-6">
                    <h3 className="text-sm font-semibold">{group.label}</h3>
                    <ul className="mt-3 grid gap-2.5">
                      {group.points.map((point) =>
                        isTodo(point) ? (
                          <li key={point}>
                            <TodoNote text={point} />
                          </li>
                        ) : (
                          <li key={point} className="flex gap-3 text-sm leading-relaxed text-muted">
                            <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-accent" aria-hidden />
                            {point}
                          </li>
                        ),
                      )}
                    </ul>
                    {group.projectSlug && (
                      <Link
                        to={`/work/${group.projectSlug}`}
                        className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-accent hover:underline"
                      >
                        Case study <FiArrowRight aria-hidden />
                      </Link>
                    )}
                  </div>
                ))}
              </div>

              <div className="mt-6 flex flex-wrap gap-2">
                {role.stack.map((tech) => (
                  <Tag key={tech}>{tech}</Tag>
                ))}
              </div>
            </Reveal>
          </li>
        ))}
      </ol>

      <Reveal className="card mt-20 flex flex-wrap items-center gap-5 p-6 sm:p-8">
        <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-accent/15 text-xl text-accent">
          <FiBookOpen aria-hidden />
        </span>
        <div>
          <p className="eyebrow">Education</p>
          <p className="mt-1 font-display text-lg font-semibold">{education.degree}</p>
          <p className="text-sm text-muted">
            {education.school} · {education.year}
          </p>
        </div>
      </Reveal>
    </section>
  );
}
