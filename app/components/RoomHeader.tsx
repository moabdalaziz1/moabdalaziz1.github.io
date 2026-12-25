import type { ReactNode } from 'react';
import { Corner } from './Corner';
import type { DoorId } from '../scene/doors';

/**
 * The top of a page: a wall of his room, with what the page is about written on it, and the edge of a desk.
 * He stands on that desk, and the rest of the page is below it. The wall and the desk are plain CSS, so they
 * are there before he is.
 */
export function RoomHeader({ page, title, before, children }: { page: DoorId; title: ReactNode; before?: ReactNode; children?: ReactNode }) {
  return (
    <header className="room-wall">
      <div className="container-page relative">
        <div className="pt-8 sm:pt-12 lg:min-h-[25rem] lg:w-[56%] lg:pb-14">
          {before}
          <h1 className="text-6xl leading-[0.95] sm:text-7xl lg:text-[5.25rem]">{title}</h1>
          {children}
        </div>
        <Corner page={page} />
      </div>
      <div className="room-desk" aria-hidden />
    </header>
  );
}
