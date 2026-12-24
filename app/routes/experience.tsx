import { Link } from 'react-router';
import { FiArrowRight } from 'react-icons/fi';
import { Corner } from '../components/Corner';
import { TodoNote } from '../components/Copy';
import { HidingPlace } from '../components/HidingPlace';
import { PageHeading } from '../components/PageHeading';
import { Row } from '../components/Row';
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
    <section className="container-page">
      <PageHeading title="Where I’ve worked">
        Mobile and web engineering across fintech, dining, logistics and e-learning. The full history is also
        in my{' '}
        <a href={site.resumeUrl} download className="link">
          CV
        </a>
        .
      </PageHeading>

      <Corner page="experience" className="mt-36 border-b border-line sm:mt-28 lg:mt-24" />
      <ol className="-mt-4">
        {roles.map((role) => (
          <li key={role.company} className="mt-16 sm:mt-20">
            <h2 className="text-4xl leading-none sm:text-6xl">{role.company}</h2>
            <p className="mt-3 text-lg font-medium">
              {role.title}
              <span className="block font-normal text-muted sm:ml-4 sm:inline">{role.period}</span>
            </p>
            <p className="mt-3 max-w-3xl text-lg leading-relaxed">{role.summary}</p>

            <ul className="mt-8">
              {role.groups.map((group) => (
                <Row key={group.label} label={<h3 className="text-2xl leading-tight">{group.label}</h3>}>
                  <ul className="grid max-w-3xl gap-3">
                    {group.points.map((point) => (
                      <li key={point} className="leading-relaxed">
                        {isTodo(point) ? <TodoNote text={point} /> : point}
                      </li>
                    ))}
                  </ul>
                  {group.projectSlug && (
                    <Link to={`/work/${group.projectSlug}`} className="link mt-3 inline-flex items-center gap-1.5">
                      Case study <FiArrowRight aria-hidden />
                    </Link>
                  )}
                </Row>
              ))}
              <Row label={<h3 className="text-2xl leading-tight">Stack</h3>}>
                <p className="max-w-3xl leading-relaxed">{role.stack.join(', ')}</p>
              </Row>
            </ul>
          </li>
        ))}
      </ol>

      <h2 className="mt-16 text-4xl leading-none sm:mt-20 sm:text-6xl">Education</h2>
      <p className="mt-3 text-lg font-medium">{education.degree}</p>
      <p className="text-lg text-muted">
        {education.school}, {education.year}
      </p>
      <HidingPlace id="experience" className="mt-12" />
    </section>
  );
}
