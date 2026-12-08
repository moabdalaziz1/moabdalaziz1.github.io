import './Buttons.scss';
import type { ReactNode } from 'react';
import { MdExpandMore } from 'react-icons/md';

const MainButton = ({ btnLink, children }: { btnLink: string; children: ReactNode }) => (
  <a href={btnLink} target="_blank" rel="noreferrer" className="btn">
    {children}
  </a>
);

export const LoadButton = ({ handleClick }: { handleClick: () => void }) => (
  <button className="seeMore" onClick={handleClick}>
    explore more <MdExpandMore size={30} />
  </button>
);

export const Submit = ({ children, disabled }: { children: ReactNode; disabled?: boolean }) => (
  <button type="submit" className="btn btn-submit" disabled={disabled}>
    {children}
  </button>
);

export default MainButton;
