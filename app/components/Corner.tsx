import { useCallback } from 'react';
import type { DoorId } from '../scene/doors';
import { useScene } from './useScene';

/** Where he is on a page, on the desk of its RoomHeader. He arrives when somebody can see him arrive. */
export function Corner({ page }: { page: DoorId }) {
  const container = useScene(
    useCallback(
      async (container, still) => {
        const { Corner } = await import('../scene/corner');
        return () => {
          const scene = new Corner({ container, page, still });
          if (import.meta.env.DEV) Object.assign(window, { corner: scene });
          return scene;
        };
      },
      [page],
    ),
  );

  // Wide screens: next to the words. Phones: below them. Either way his feet are on the desk that comes next
  return <div ref={container} className={`room-corner ${page === 'case' ? 'room-corner-tall' : ''}`} />;
}
