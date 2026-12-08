import { FiArrowUpRight, FiMapPin } from 'react-icons/fi';
import { ContactForm } from '../components/ContactForm';
import { socialLinks } from '../lib/social';
import { SectionHeading } from '../components/SectionHeading';
import { site } from '../data/site';
import { pageMeta } from '../lib/meta';

export function meta() {
  return pageMeta({
    title: 'Contact',
    path: '/contact',
    description: 'Get in touch with Mohamed Abdulaziz about front-end or React Native roles and projects.',
  });
}

export default function Contact() {
  return (
    <section className="container-page grid gap-12 pt-16 sm:pt-24 lg:grid-cols-[0.9fr_1.1fr]">
      <div>
        <SectionHeading
          as="h1"
          eyebrow="Contact"
          title="Let’s talk"
          description="Have a role, a product or a question? Send a message and I’ll get back to you."
        />
        <a
          href={`mailto:${site.email}`}
          className="mt-8 inline-flex items-center gap-2 font-display text-lg font-semibold break-all text-accent hover:underline sm:text-xl"
        >
          {site.email} <FiArrowUpRight aria-hidden />
        </a>
        <p className="mt-3 inline-flex items-center gap-2 text-sm text-muted">
          <FiMapPin aria-hidden /> {site.location}
        </p>
        <ul className="mt-10 grid gap-3">
          {socialLinks
            .filter((link) => link.label !== 'Email')
            .map(({ href, label, icon: Icon }) => (
              <li key={label}>
                <a
                  href={href}
                  target="_blank"
                  rel="noreferrer"
                  className="card flex items-center justify-between p-5 transition hover:border-accent/50"
                >
                  <span className="inline-flex items-center gap-3 font-medium">
                    <Icon className="text-lg text-accent" aria-hidden /> {label}
                  </span>
                  <FiArrowUpRight className="text-muted" aria-hidden />
                </a>
              </li>
            ))}
        </ul>
      </div>
      <div className="card p-6 sm:p-10">
        <ContactForm />
      </div>
    </section>
  );
}
