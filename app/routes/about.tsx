import { FiArrowUpRight, FiDownload } from 'react-icons/fi';
import profile from '../assets/images/profile.jpg';
import { ButtonLink } from '../components/ButtonLink';
import { Reveal } from '../components/Reveal';
import { SectionHeading } from '../components/SectionHeading';
import { Tag } from '../components/Tag';
import { certificates } from '../data/certificates';
import { education, languages } from '../data/experience';
import { skillGroups } from '../data/skills';
import { site, yearsOfExperience } from '../data/site';
import { pageMeta } from '../lib/meta';

export function meta() {
  return pageMeta({
    title: 'About',
    path: '/about',
    description:
      'About Mohamed Abdulaziz: front-end engineer in Cairo focused on React Native, Expo and TypeScript. Skills, certifications and languages.',
  });
}

export default function About() {
  return (
    <>
      <section className="container-page grid items-center gap-12 pt-16 sm:pt-24 lg:grid-cols-[1.1fr_0.9fr]">
        <div>
          <SectionHeading as="h1" eyebrow="About" title={<>Hi, I’m {site.name}.</>} />
          <div className="mt-6 grid gap-5 text-lg leading-relaxed text-muted">
            <p>
              I’m a front-end engineer with {yearsOfExperience()}+ years of experience building
              mobile and web applications across fintech, dining, logistics and e-learning.
            </p>
            <p>
              My focus is <span className="text-fg">React Native, Expo and TypeScript</span>. I’ve
              delivered iOS and Android releases, payment flows, analytics and production fixes —
              including features for a fintech app serving more than a million users. On the web I
              work with <span className="text-fg">React.js, Next.js and Vue.js</span>.
            </p>
            <p>
              I hold a degree in {education.degree.replace('B.Sc. ', '')} from {education.school} and
              I’m based in {site.location}.
            </p>
          </div>
          <div className="mt-8 flex flex-wrap gap-3">
            <ButtonLink to={site.resumeUrl} download>
              <FiDownload aria-hidden /> Download CV
            </ButtonLink>
            <ButtonLink to="/contact" variant="secondary">
              Get in touch
            </ButtonLink>
          </div>
        </div>
        <div className="animate-rise relative mx-auto w-full max-w-sm" style={{ animationDelay: '120ms' }}>
          {/* Narrower glow on phones so it stays inside the page padding (no sideways scroll). */}
          <div className="glow absolute -inset-x-5 -inset-y-10 sm:-inset-10" aria-hidden />
          <img
            src={profile}
            alt={`Portrait of ${site.name}`}
            width={1200}
            height={1600}
            className="relative aspect-[4/5] w-full rounded-3xl border border-line object-cover object-top shadow-2xl"
          />
        </div>
      </section>

      <section className="container-page mt-28">
        <SectionHeading eyebrow="Skills" title="What I work with" />
        <div className="mt-10 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {skillGroups.map((group, i) => (
            <Reveal key={group.label} delay={i * 0.05} className="card p-6">
              <h3 className="font-semibold">{group.label}</h3>
              <div className="mt-4 flex flex-wrap gap-2">
                {group.items.map((item) => (
                  <Tag key={item}>{item}</Tag>
                ))}
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      <section className="container-page mt-28">
        <SectionHeading eyebrow="Certifications" title="Courses & credentials" />
        <div className="mt-10 grid gap-6 sm:grid-cols-2">
          {certificates.map((cert, i) => (
            <Reveal key={cert.credentialId} delay={i * 0.05} className="h-full">
              <a
                href={cert.url}
                target="_blank"
                rel="noreferrer"
                className="card group flex h-full flex-col overflow-hidden transition hover:-translate-y-1 hover:border-accent/50"
              >
                <div className="aspect-[16/10] overflow-hidden border-b border-line bg-white">
                  <img
                    src={cert.image}
                    alt={`${cert.title} certificate`}
                    loading="lazy"
                    className="h-full w-full object-contain transition duration-500 group-hover:scale-[1.03]"
                  />
                </div>
                <div className="flex items-start gap-4 p-5">
                  <img src={cert.logo} alt="" className="h-10 w-10 rounded-lg bg-white object-contain p-1" />
                  <div className="flex-1">
                    <h3 className="font-semibold">{cert.title}</h3>
                    <p className="text-sm text-muted">
                      {cert.provider} · {cert.issued}
                    </p>
                  </div>
                  <FiArrowUpRight className="text-lg text-muted transition group-hover:text-accent" aria-hidden />
                </div>
              </a>
            </Reveal>
          ))}
        </div>
      </section>

      <section className="container-page mt-28">
        <SectionHeading eyebrow="Languages" title="How I communicate" />
        <div className="mt-10 grid gap-4 sm:grid-cols-2">
          {languages.map((lang) => (
            <div key={lang.name} className="card flex items-center justify-between p-6">
              <span className="font-display text-lg font-semibold">{lang.name}</span>
              <span className="text-sm text-muted">{lang.level}</span>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
