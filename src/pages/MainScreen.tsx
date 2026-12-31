import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { OnboardingGate } from '@features/onboarding';
import { cx } from '@shared/libs/cx';
import { Icon, type IconName } from '@shared/ui/atoms/Icon';
import { BottomMenu, type BottomMenuItem } from '@shared/ui/molecules/BottomMenu';
import styles from './MainScreen.module.css';

/* pages/MainScreen — the frame of the four main screens: a top row with one round action,
   the title, the content, and the bottom menu. Today, Plan, Progress and Food use it;
   Profile, Onboarding, Workout and Review do not (no menu there, per the task contract). */

export interface MainScreenAction {
  to: string;
  icon: IconName;
  label: string;
}

/** The round profile button of the top row — the same on all four main screens. */
export const PROFILE_ACTION: MainScreenAction = { to: '/profile', icon: 'profile', label: 'Профиль' };

/** The four sections of the bottom menu, in the order of the design system. */
export const MAIN_MENU: readonly BottomMenuItem[] = [
  { to: '/', label: 'Сегодня', icon: 'today' },
  { to: '/plan', label: 'План', icon: 'plan' },
  { to: '/progress', label: 'Прогресс', icon: 'progress' },
  { to: '/food', label: 'Питание', icon: 'food' },
];

export interface MainScreenProps {
  title: string;
  action: MainScreenAction;
  children?: ReactNode;
}

export function MainScreen({ title, action, children }: MainScreenProps) {
  return (
    <OnboardingGate>
      <div className={styles.screen}>
        <div className={styles.top}>
          <Link to={action.to} className={styles.action} aria-label={action.label}>
            <Icon name={action.icon} />
          </Link>
        </div>
        <h1 className={cx('text-title', styles.title)}>{title}</h1>
        <main className={styles.content}>{children}</main>
        <BottomMenu label="Разделы" items={MAIN_MENU} />
      </div>
    </OnboardingGate>
  );
}
