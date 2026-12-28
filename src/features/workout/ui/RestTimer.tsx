import { useEffect, useRef, useState } from 'react';
import { formatClock } from '@shared/libs/format';
import { REST_EXTRA_SECONDS, secondsLeft } from '../config/rest';
import styles from './RestTimer.module.css';

/* features/workout — rest between sets. The parent keeps endsAt (ms) and the total length;
   the timer only reads the clock, so a locked phone does not break it. */

const RING = 2 * Math.PI * 18;

export interface RestTimerProps {
  endsAt: number;
  totalSeconds: number;
  onExtend: (seconds: number) => void;
  /** Called on "Дальше" and once when the time is up. */
  onFinish: () => void;
}

export function RestTimer({ endsAt, totalSeconds, onExtend, onFinish }: RestTimerProps) {
  const [now, setNow] = useState(() => Date.now());
  const finish = useRef(onFinish);
  useEffect(() => {
    finish.current = onFinish;
  });

  useEffect(() => {
    const tick = () => {
      const time = Date.now();
      setNow(time);
      if (time >= endsAt) {
        clearInterval(id);
        finish.current();
      }
    };
    const id = setInterval(tick, 250);
    return () => clearInterval(id);
  }, [endsAt]);

  const left = secondsLeft(endsAt, now);
  return (
    <div className={styles.timer}>
      <svg width="44" height="44" viewBox="0 0 44 44" fill="none" aria-hidden="true">
        <circle className={styles.ring} cx="22" cy="22" r="18" />
        <circle
          className={styles.left}
          cx="22"
          cy="22"
          r="18"
          strokeDasharray={RING}
          strokeDashoffset={RING * (1 - Math.min(1, left / totalSeconds))}
          transform="rotate(-90 22 22)"
        />
      </svg>
      <div className={styles.text} role="timer">
        <span className={styles.clock}>{formatClock(left)}</span>
        отдых
      </div>
      <button
        type="button"
        className={styles.extend}
        aria-label={`Добавить ${REST_EXTRA_SECONDS} секунд`}
        onClick={() => onExtend(REST_EXTRA_SECONDS)}
      >
        +{REST_EXTRA_SECONDS} с
      </button>
      <button type="button" className={styles.next} onClick={onFinish}>
        Дальше
      </button>
    </div>
  );
}
