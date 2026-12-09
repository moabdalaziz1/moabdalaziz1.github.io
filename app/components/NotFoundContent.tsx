import { FiArrowLeft } from 'react-icons/fi';
import { ButtonLink } from './ButtonLink';

export function NotFoundContent() {
  return (
    <section className="container-page flex min-h-[60vh] flex-col items-center justify-center py-24 text-center">
      <p className="eyebrow">404</p>
      <h1 className="mt-3 text-4xl font-semibold sm:text-5xl">This page doesn’t exist</h1>
      <p className="mt-4 max-w-md text-muted">
        The link may be old or mistyped. Everything else is just a click away.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <ButtonLink to="/">
          <FiArrowLeft aria-hidden /> Back home
        </ButtonLink>
        <ButtonLink to="/work" variant="secondary">
          See my work
        </ButtonLink>
      </div>
    </section>
  );
}
