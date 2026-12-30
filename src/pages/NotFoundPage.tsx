import { Link } from 'react-router-dom';
import styles from './NotFoundPage.module.css';

/* pages/NotFoundPage — an unknown address. Short, one way back to the Today screen. */

export function NotFoundPage() {
  return (
    <main className={styles.page}>
      <h1 className="text-title">Такой страницы нет</h1>
      <Link to="/" className={styles.link}>
        Сегодня
      </Link>
    </main>
  );
}
