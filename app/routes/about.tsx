import { FiArrowUpRight, FiDownload } from 'react-icons/fi';
import profile from '../assets/images/profile.jpg';
import { ButtonLink } from '../components/ButtonLink';
import { Corner } from '../components/Corner';
import { HidingPlace } from '../components/HidingPlace';
import { PageHeading } from '../components/PageHeading';
import { Row } from '../components/Row';
import { certificates } from '../data/certificates';
import { education, languages } from '../data/experience';
import { underPressure } from '../data/lines';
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
    <div className="container-page">
      <section className="grid gap-x-16 gap-y-12 lg:grid-cols-[1fr_22rem]">
        <div>
          <PageHeading title={<>Hi, I’m {site.name}.</>} />
          <div className="mt-6 grid max-w-2xl gap-5 text-lg leading-relaxed">
            <p>
              I’m a front-end engineer with {yearsOfExperience()}+ years of experience building
              mobile and web applications across fintech, dining, logistics and e-learning.
            </p>
            <p>
              My focus is <strong className="font-semibold">React Native, Expo and TypeScript</strong>. I’ve
              delivered iOS and Android releases, payment flows, analytics and production fixes —
              including features for a fintech app serving more than a million users. On the web I
              work with <strong className="font-semibold">React.js, Next.js and Vue.js</strong>.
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
        {/* A printed photo: white border, slightly crooked. */}
        <div className="mx-auto mt-24 w-full max-w-xs self-start sm:mt-40 lg:mt-52 lg:max-w-none">
          <Corner page="about" />
          <img
            src={profile}
            alt={`Portrait of ${site.name}`}
            width={1200}
            height={1600}
            className="aspect-[4/5] w-full rotate-2 rounded-sm border-[12px] border-b-[3rem] border-paper object-cover object-top shadow-lg"
          />
        </div>
      </section>

      <section className="mt-24">
        <h2 className="text-5xl leading-none sm:text-7xl">What I work with</h2>
        <ul className="mt-8 border-b border-line">
          {skillGroups.map((group) => (
            <Row key={group.label} label={<h3 className="text-2xl leading-tight">{group.label}</h3>}>
              <p className="max-w-3xl text-lg leading-relaxed">{group.items.join(', ')}</p>
            </Row>
          ))}
        </ul>
      </section>

      <section className="mt-24">
        <h2 className="text-5xl leading-none sm:text-7xl">Courses &amp; credentials</h2>
        <ul className="mt-8 border-b border-line">
          {certificates.map((cert) => (
            <li key={cert.credentialId} className="border-t border-line">
              <a
                href={cert.url}
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-4 py-5 transition-colors hover:text-accent sm:gap-8"
              >
                <img
                  src={cert.image}
                  alt={`${cert.title} certificate`}
                  loading="lazy"
                  className="aspect-[4/3] w-24 shrink-0 rounded-sm bg-paper object-contain p-1 sm:w-40"
                />
                <div className="min-w-0 flex-1">
                  <h3 className="text-2xl leading-tight sm:text-3xl">{cert.title}</h3>
                  <p className="mt-1 flex items-center gap-2 text-muted">
                    <img src={cert.logo} alt="" className="h-6 w-6 rounded-sm bg-paper object-contain p-0.5" />
                    {cert.provider}, {cert.issued}
                  </p>
                </div>
                <FiArrowUpRight className="shrink-0 text-2xl" aria-hidden />
              </a>
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-24">
        <h2 className="text-5xl leading-none sm:text-7xl">How I communicate</h2>
        <ul className="mt-8 border-b border-line">
          {languages.map((lang) => (
            <Row key={lang.name} label={<h3 className="text-2xl leading-tight">{lang.name}</h3>}>
              <p className="text-lg">{lang.level}</p>
            </Row>
          ))}
        </ul>
        <p className="mt-5 text-lg text-muted">{underPressure}</p>
      </section>
      <HidingPlace id="about" className="mt-12" />
    </div>
  );
}
