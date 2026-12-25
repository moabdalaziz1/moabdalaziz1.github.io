import { FiArrowUpRight, FiMapPin } from 'react-icons/fi';
import { ContactForm } from '../components/ContactForm';
import { RoomHeader } from '../components/RoomHeader';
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
    <>
      <RoomHeader page="contact" title="Let’s talk">
        <p className="mt-5 text-lg leading-relaxed sm:text-xl">
          Have a role, a product or a question? Send a message and I’ll get back to you.
        </p>
        <a href={`mailto:${site.email}`} className="link mt-7 inline-block text-lg break-all sm:text-xl">
          {site.email}
        </a>
        <p className="mt-3 flex items-center gap-2">
          <FiMapPin aria-hidden /> {site.location}
        </p>
      </RoomHeader>

      <section className="container-page mt-10 grid gap-x-16 gap-y-12 sm:mt-14 lg:grid-cols-[1.4fr_1fr]">
        <div className="card p-5 sm:p-8">
          <ContactForm />
        </div>
        <ul className="border-b border-line">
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
      </section>
    </>
  );
}
