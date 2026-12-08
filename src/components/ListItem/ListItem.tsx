import './ListItem.scss';
import type { NavClickHandler, NavItem } from '../../types';

interface ListItemProps {
  item: NavItem;
  isActive: boolean;
  onNavigate: NavClickHandler;
}

const ListItem = ({ item, isActive, onNavigate }: ListItemProps) => (
  <li className="nav-item">
    <a
      className={`nav-link ${isActive ? 'active' : ''}`}
      href={`#${item.sectionId}`}
      onClick={(e) => {
        e.preventDefault();
        onNavigate(item.sectionId);
      }}
    >
      {item.label}
    </a>
  </li>
);

export default ListItem;
