import { Link } from 'react-router';
import { FiLock } from 'react-icons/fi';
import { getDrawer } from '../data/drawers';
import type { Project } from '../data/projects';

const kindLabel = { company: 'Company', freelance: 'Freelance' } as const;

 
 /** Projects as the drawers of one cabinet. Each drawer is a link to its case study. */
export function Drawers({ projects, heading: Heading = 'h2' }: { projects: Project[]; heading?: 'h2' | 'h3' }) {
  return (
    <ul className="grid gap-1.5 rounded-lg bg-inside p-1.5">
      {projects.map((project) => (
        <li key={project.slug} className="drawer relative rounded-md bg-inside">
          <p className="absolute inset-x-0 top-0 flex h-10 items-center px-6 font-medium text-paper sm:px-8" aria-hidden>
            {getDrawer(project.slug)?.line}
          </p>
          <Link
            to={`/work/${project.slug}`}
            prefetch="intent"
            className="drawer-front relative grid gap-x-10 gap-y-4 rounded-md p-4 sm:p-6 lg:grid-cols-[21rem_1fr_auto] lg:items-center"
          >
            <div className="paper mr-14 px-4 py-3 lg:mr-0">
              <Heading className="text-2xl leading-tight sm:text-3xl">{project.title}</Heading>
              <span className="mt-0.5 block text-sm">
                {project.platform === 'mobile' ? 'Mobile' : 'Web'}, {kindLabel[project.kind].toLowerCase()}
                {project.domain ? `, ${project.domain.toLowerCase()}` : ''}
              </span>
            </div>
            <div>
              <p className="leading-relaxed">{project.summary}</p>
              {/* Without a mouse the drawer can't be pointed at, so its line is always there */}
              <p className="mt-2 font-medium [@media(hover:hover)]:sr-only">“{getDrawer(project.slug)?.line}”</p>
              <p className="mt-2 text-sm text-muted">
                {project.stack.slice(0, 4).join(', ')}
                {project.confidential && (
                  <span className="ml-3 inline-flex items-center gap-1.5 whitespace-nowrap">
                    <FiLock aria-hidden /> Under NDA
                  </span>
                )}
              </p>
            </div>
            <span className="drawer-knob absolute top-9 right-5 h-8 w-8 rounded-full lg:static lg:mr-3 lg:h-10 lg:w-10" aria-hidden>
              {getDrawer(project.slug)?.locked && <span className="drawer-keyhole" />}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
