import './Sidebar.scss';
import { useState } from 'react';
import { AiOutlineClose } from 'react-icons/ai';
import { BiMenuAltRight } from 'react-icons/bi';

import { ListItem } from '../index';
import listItemData from '../../data/listItemData';
import type { NavClickHandler } from '../../types';

interface SidebarProps {
  activeId: string;
  onNavigate: NavClickHandler;
}

const Sidebar = ({ activeId, onNavigate }: SidebarProps) => {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div className="sidebar-hero">
      <button
        className="navbar-toggler"
        type="button"
        aria-label={isOpen ? 'Close menu' : 'Open menu'}
        aria-expanded={isOpen}
        onClick={() => setIsOpen((open) => !open)}
      >
        <span className="collapse-icon">
          {isOpen ? <AiOutlineClose /> : <BiMenuAltRight />}
        </span>
      </button>
      <div className={`sidebar ${isOpen ? 'show' : 'hide'}`}>
        <ul className="navbar-nav">
          {listItemData.map((item) => (
            <ListItem
              key={item.id}
              item={item}
              isActive={item.sectionId === activeId}
              onNavigate={onNavigate}
            />
          ))}
        </ul>
      </div>
    </div>
  );
};

export default Sidebar;
