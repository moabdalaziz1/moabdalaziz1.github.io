import './NavItems.scss';
import { ListItem } from '../index';
import listItemData from '../../data/listItemData';
import type { NavClickHandler } from '../../types';

interface NavItemsProps {
  activeId: string;
  onNavigate: NavClickHandler;
}

const NavItems = ({ activeId, onNavigate }: NavItemsProps) => (
  <div className="nav-items">
    <ul className="navbar-nav ms-auto me-auto mt-md-0">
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
);

export default NavItems;
