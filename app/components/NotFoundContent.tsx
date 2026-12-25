import { FiArrowLeft } from 'react-icons/fi';
import { ButtonLink } from './ButtonLink';
import { RoomHeader } from './RoomHeader';

export function NotFoundContent() {
  return (
    <RoomHeader page="lost" title="No signal">
      <p className="mt-5 text-lg leading-relaxed sm:text-xl">
        I may have unplugged something. This page doesn’t exist, but everything else is one click away.
      </p>
      <div className="mt-8 flex flex-wrap gap-3">
        <ButtonLink to="/">
          <FiArrowLeft aria-hidden /> Back home
        </ButtonLink>
        <ButtonLink to="/work" variant="secondary">
          See my work
        </ButtonLink>
      </div>
    </RoomHeader>
  );
}
