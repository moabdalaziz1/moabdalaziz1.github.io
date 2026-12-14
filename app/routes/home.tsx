import { Link } from 'react-router';
import { FiArrowRight, FiArrowUpRight, FiDownload, FiMapPin } from 'react-icons/fi';
import { SiExpo, SiNextdotjs, SiReact, SiRedux, SiTailwindcss, SiTypescript, SiVuedotjs } from 'react-icons/si';
import { ButtonLink } from '../components/ButtonLink';
import { ProjectCard } from '../components/ProjectCard';
import { Reveal } from '../components/Reveal';
import { SectionHeading } from '../components/SectionHeading';
import { Tag } from '../components/Tag';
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

const techStrip = [
  { name: 'React Native', icon: SiReact },
  { name: 'Expo', icon: SiExpo },
  { name: 'TypeScript', icon: SiTypescript },
  { name: 'React', icon: SiReact },
  { name: 'Next.js', icon: SiNextdotjs },
  { name: 'Vue.js', icon: SiVuedotjs },
  { name: 'Redux Toolkit', icon: SiRedux },
  { name: 'Tailwind CSS', icon: SiTailwindcss },
];

export default function Home() {
  const featured = projects.filter((p) => p.featured);
  const companyProducts = projects.filter((p) => p.kind === 'company').length;
  const currentRole = roles[0];

  // Only some company products are featured below, so the count links to the full list.
  const stats: { value: string; label: string; link?: { to: string; label: string } }[] = [
    { value: `${yearsOfExperience()}+`, label: 'Years building products' },
    { value: '1M+', label: 'Users on the SEVEN app' },
    { value: 'iOS + Android', label: 'Store releases shipped' },
    {
      value: String(companyProducts),
      label: 'Company products delivered',
      link: { to: '/work', label: 'See all work' },
    },
  ];

  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="bg-grid pointer-events-none absolute inset-0" aria-hidden />
        <div
          className="glow pointer-events-none absolute -top-40 left-1/2 h-[600px] w-[900px] -translate-x-1/2"
          aria-hidden
        />
        <div className="container-page relative pt-20 pb-24 sm:pt-28 sm:pb-32">
          <div className="animate-rise" style={{ animationDelay: '0ms' }}>
            <p className="inline-flex items-center gap-2 rounded-full border border-line bg-surface/70 px-3 py-1.5 text-xs font-medium text-muted backdrop-blur">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-60 motion-reduce:animate-none" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
              </span>
              {currentRole.title} at {currentRole.company}
            </p>
          </div>
          <div className="animate-rise" style={{ animationDelay: '60ms' }}>
            <h1 className="mt-6 max-w-4xl text-5xl leading-[1.05] font-semibold sm:text-6xl lg:text-7xl">
              Building mobile &amp; web apps{' '}
              <span className="bg-gradient-to-r from-accent to-accent-2 bg-clip-text text-transparent">
                used by 1M+ people.
              </span>
            </h1>
          </div>
          <div className="animate-rise" style={{ animationDelay: '120ms' }}>
            <p className="mt-6 max-w-2xl text-lg leading-relaxed text-muted sm:text-xl">
              I’m {site.name}, a {site.title.toLowerCase()} focused on React Native, Expo and
              TypeScript — shipping payment flows, analytics and secure releases across fintech,
              dining, logistics and e-learning.
            </p>
          </div>
          <div className="animate-rise" style={{ animationDelay: '180ms' }}>
            <div className="mt-10 flex flex-wrap items-center gap-3">
              <ButtonLink to="/work">
                View my work <FiArrowRight aria-hidden />
              </ButtonLink>
              <ButtonLink to={site.resumeUrl} variant="secondary" download>
                <FiDownload aria-hidden /> Download CV
              </ButtonLink>
              <span className="ml-1 inline-flex items-center gap-1.5 text-sm text-muted">
                <FiMapPin aria-hidden /> {site.location}
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Stats */}
      <section aria-label="Highlights" className="container-page">
        <Reveal>
          <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-line bg-line lg:grid-cols-4">
            {stats.map((stat) => (
              <div key={stat.label} className="bg-surface p-6 sm:p-8">
                <dt className="text-sm text-muted">{stat.label}</dt>
                <dd className="mt-2 font-display text-2xl font-semibold sm:text-3xl">{stat.value}</dd>
                {stat.link && (
                  <dd className="mt-2">
                    <Link
                      to={stat.link.to}
                      prefetch="intent"
                      className="inline-flex items-center gap-1 text-sm font-medium text-accent hover:underline"
                    >
                      {stat.link.label} <FiArrowRight aria-hidden />
                    </Link>
                  </dd>
                )}
              </div>
            ))}
          </dl>
        </Reveal>
      </section>

      {/* Featured work */}
      <section className="container-page mt-28">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <SectionHeading
            eyebrow="Selected work"
            title="Products I’ve helped build"
            description="Most company work is under NDA, so these case studies focus on what I built and how."
          />
          <ButtonLink to="/work" variant="ghost">
            All projects <FiArrowRight aria-hidden />
          </ButtonLink>
        </div>
        <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {featured.map((project, i) => (
            <Reveal key={project.slug} delay={i * 0.08} className="h-full">
              <ProjectCard project={project} />
            </Reveal>
          ))}
        </div>
      </section>

      {/* Current role */}
      <section className="container-page mt-28">
        <Reveal>
          <div className="card relative overflow-hidden p-8 sm:p-12">
            <div className="glow pointer-events-none absolute -right-40 -bottom-40 h-[400px] w-[500px]" aria-hidden />
            <div className="relative grid gap-10 lg:grid-cols-[1fr_1.2fr]">
              <div>
                <p className="eyebrow">Now</p>
                <h2 className="mt-3 text-3xl font-semibold sm:text-4xl">
                  {currentRole.title} at {currentRole.company}
                </h2>
                <p className="mt-2 text-sm text-muted">{currentRole.period}</p>
                <p className="mt-5 leading-relaxed text-muted">{currentRole.summary}</p>
                <div className="mt-8">
                  <ButtonLink to="/experience" variant="secondary">
                    Full experience <FiArrowRight aria-hidden />
                  </ButtonLink>
                </div>
              </div>
              <ul className="grid gap-3 self-center">
                {currentRole.groups.slice(0, 4).map((group) => (
                  <li key={group.label} className="rounded-xl border border-line bg-bg/60 p-4">
                    <p className="text-sm font-semibold">{group.label}</p>
                    <p className="mt-1 text-sm leading-relaxed text-muted">{group.points[0]}</p>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </Reveal>
      </section>

      {/* Tech */}
      <section className="container-page mt-28" aria-labelledby="tech-heading">
        <Reveal>
          <h2 id="tech-heading" className="text-center text-sm font-medium tracking-wide text-muted">
            Tools I work with every day
          </h2>
          <ul className="mt-8 flex flex-wrap justify-center gap-3">
            {techStrip.map(({ name, icon: Icon }) => (
              <li key={name}>
                <span className="inline-flex items-center gap-2 rounded-full border border-line bg-surface px-4 py-2 text-sm font-medium">
                  <Icon className="text-accent" aria-hidden /> {name}
                </span>
              </li>
            ))}
          </ul>
          <p className="mt-6 text-center">
            <Link to="/about" className="text-sm font-medium text-accent hover:underline">
              See all skills →
            </Link>
          </p>
        </Reveal>
      </section>

      {/* CTA */}
      <section className="container-page mt-28">
        <Reveal>
          <div className="relative overflow-hidden rounded-3xl border border-line bg-gradient-to-br from-accent/20 via-surface to-accent-2/10 px-8 py-16 text-center sm:px-16">
            <h2 className="mx-auto max-w-2xl text-3xl font-semibold sm:text-5xl">
              Let’s build something people use.
            </h2>
            <p className="mx-auto mt-4 max-w-xl text-muted">
              Have a role or a product in mind? I’d love to hear about it.
            </p>
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <ButtonLink to="/contact">
                Get in touch <FiArrowUpRight aria-hidden />
              </ButtonLink>
              <ButtonLink to={site.linkedin} variant="secondary" external>
                LinkedIn
              </ButtonLink>
            </div>
            <div className="mt-8 flex flex-wrap justify-center gap-2">
              {['React Native', 'Expo', 'TypeScript', 'React.js'].map((t) => (
                <Tag key={t}>{t}</Tag>
              ))}
            </div>
          </div>
        </Reveal>
      </section>
    </>
  );
}
