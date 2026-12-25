import { Link } from 'react-router';
import { FiArrowRight } from 'react-icons/fi';
import { ButtonLink } from '../components/ButtonLink';
import { Drawers } from '../components/Drawers';
import { HomeHero } from '../components/HomeHero';
import { Ride } from '../components/Ride';
import { Row } from '../components/Row';
import { roles } from '../data/experience';
import { projects } from '../data/projects';
import { site, yearsOfExperience } from '../data/site';
import { pageMeta } from '../lib/meta';

export function meta() {
  return pageMeta({
    path: '/',
    description:
      'Front-End Engineer building mobile and web apps with React Native, Expo, React and TypeScript — including a fintech app serving 1M+ users.',
  });
}

const tools = ['Claude Code', 'React Native', 'Expo', 'TypeScript', 'React', 'Next.js', 'Vue.js', 'Redux Toolkit', 'Tailwind CSS'];

export default function Home() {
  const featured = projects.filter((p) => p.featured);
  const companyProducts = projects.filter((p) => p.kind === 'company').length;
  const currentRole = roles[0];

  const stats = [
    { value: '1M+', label: 'users on the SEVEN app' },
    { value: `${yearsOfExperience()}+`, label: 'years building products' },
    { value: String(companyProducts), label: 'company products delivered' },
    { value: 'iOS + Android', label: 'store releases shipped' },
  ];

  return (
    <>
      <HomeHero />

      <section aria-label="Highlights" className="border-b border-line bg-surface">
        <dl className="container-page grid grid-cols-2 gap-x-6 gap-y-6 py-8 lg:grid-cols-[auto_auto_auto_auto] lg:justify-between lg:py-10">
          {stats.map((stat) => (
            <div key={stat.label} className="flex flex-col-reverse justify-end">
              <dt className="text-muted">{stat.label}</dt>
              <dd className="font-display text-4xl leading-none sm:text-5xl">{stat.value}</dd>
            </div>
          ))}
        </dl>
      </section>

      <Ride>
        <section className="container-page mt-20 sm:mt-28">
          <h2 className="text-5xl leading-none sm:text-7xl">Selected work</h2>
          <p className="mt-4 max-w-2xl text-lg leading-relaxed">
            Most company work is under NDA, so these case studies focus on what I built and how.
          </p>
          <div className="mt-8">
            <Drawers projects={featured} heading="h3" />
          </div>
          <Link to="/work" prefetch="intent" className="link mt-6 inline-flex items-center gap-2 text-lg">
            Open the whole cabinet: all {projects.length} projects <FiArrowRight aria-hidden />
          </Link>
        </section>

        <section className="container-page mt-20 sm:mt-28">
          <h2 className="text-5xl leading-none sm:text-7xl">Right now</h2>
          <p className="mt-4 max-w-2xl text-lg leading-relaxed">
            {currentRole.title} at {currentRole.company}, {currentRole.period}. {currentRole.summary}
          </p>
          <ul className="mt-8 border-b border-line">
            {currentRole.groups.slice(0, 4).map((group) => (
              <Row key={group.label} label={<h3 className="text-2xl leading-tight">{group.label}</h3>}>
                <p className="max-w-3xl leading-relaxed">{group.points[0]}</p>
              </Row>
            ))}
          </ul>
          <Link to="/experience" prefetch="intent" className="link mt-6 inline-flex items-center gap-2 text-lg">
            Full experience <FiArrowRight aria-hidden />
          </Link>
        </section>

        <section className="container-page mt-20 sm:mt-28" aria-labelledby="tools-heading">
          <h2 id="tools-heading" className="text-lg font-medium" style={{ fontFamily: 'var(--font-sans)' }}>
            Tools I work with every day
          </h2>
          <ul className="mt-3 flex flex-wrap gap-x-6 font-display text-3xl leading-tight sm:text-5xl">
            {tools.map((tool) => (
              <li key={tool}>{tool}</li>
            ))}
          </ul>
          <Link to="/about" prefetch="intent" className="link mt-5 inline-flex items-center gap-2 text-lg">
            See all skills <FiArrowRight aria-hidden />
          </Link>
        </section>

        <section className="container-page mt-20 sm:mt-28">
          <h2 className="max-w-4xl text-5xl leading-[0.95] sm:text-8xl">Let’s build something people use.</h2>
          <p className="mt-5 text-lg">Have a role or a product in mind? I’d love to hear about it.</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <ButtonLink to="/contact">Get in touch</ButtonLink>
            <ButtonLink to={site.linkedin} variant="secondary" external>
              LinkedIn
            </ButtonLink>
          </div>
        </section>
      </Ride>
    </>
  );
}
