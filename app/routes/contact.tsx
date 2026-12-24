import { FiArrowUpRight, FiMapPin } from 'react-icons/fi';
import { ContactForm } from '../components/ContactForm';
import { Corner } from '../components/Corner';
import { PageHeading } from '../components/PageHeading';
import { socialLinks } from '../lib/social';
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
    <section className="container-page grid gap-x-16 gap-y-12 lg:grid-cols-[0.9fr_1.1fr]">
      <div>
        <PageHeading title="Let’s talk">
          Have a role, a product or a question? Send a message and I’ll get back to you.
        </PageHeading>
        <a href={`mailto:${site.email}`} className="link mt-8 inline-block text-lg break-all sm:text-xl">
          {site.email}
        </a>
        <p className="mt-3 flex items-center gap-2">
          <FiMapPin aria-hidden /> {site.location}
        </p>
        <ul className="mt-8 border-b border-line">
          {socialLinks
            .filter((link) => link.label !== 'Email')
            .map(({ href, label, icon: Icon }) => (
              <li key={label} className="border-t border-line">
                <a
                  href={href}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center gap-3 py-4 font-display text-2xl transition-colors hover:text-accent"
                >
                  <Icon className="text-xl" aria-hidden /> {label}
                  <FiArrowUpRight className="ml-auto" aria-hidden />
                </a>
              </li>
            ))}
        </ul>
      </div>
      <div className="mt-20 sm:mt-36 lg:mt-52">
        <Corner page="contact" />
        <div className="card p-5 sm:p-8">
          <ContactForm />
        </div>
      </div>
    </section>
  );
}
