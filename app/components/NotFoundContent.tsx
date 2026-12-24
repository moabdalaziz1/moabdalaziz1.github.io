import { FiArrowLeft } from 'react-icons/fi';
import { ButtonLink } from './ButtonLink';
import { Corner } from './Corner';
import { PageHeading } from './PageHeading';

export function NotFoundContent() {
  return (
    <section className="container-page min-h-[60vh]">
      <PageHeading title="No signal">
        I may have unplugged something. This page doesn’t exist, but everything else is one click away.
      </PageHeading>
      <div className="mt-8 flex flex-wrap gap-3">
        <ButtonLink to="/">
          <FiArrowLeft aria-hidden /> Back home
        </ButtonLink>
        <ButtonLink to="/work" variant="secondary">
          See my work
        </ButtonLink>
      </div>
      <Corner page="lost" className="mt-44 border-b border-line sm:mt-52 lg:mt-24" />
    </section>
  );
}
