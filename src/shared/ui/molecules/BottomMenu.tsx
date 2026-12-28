import { NavLink } from 'react-router-dom';
import { Icon, type IconName } from '@shared/ui/atoms/Icon';
import styles from './BottomMenu.module.css';

/* shared/ui/molecules/BottomMenu — moves between the main screens.
   Knows no routes: the items come from the page that renders it. */

export interface BottomMenuItem {
  to: string;
  label: string;
  icon: IconName;
}

export interface BottomMenuProps {
  label: string;
  items: readonly BottomMenuItem[];
}

export function BottomMenu({ label, items }: BottomMenuProps) {
  return (
    <nav className={styles.menu} aria-label={label}>
      {items.map((item) => (
        <NavLink key={item.to} to={item.to} end className={styles.item}>
          <Icon name={item.icon} />
          <span>{item.label}</span>
        </NavLink>
      ))}
    </nav>
  );
}
