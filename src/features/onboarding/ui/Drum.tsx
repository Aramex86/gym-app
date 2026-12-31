import { useRef, type KeyboardEvent, type PointerEvent } from 'react';
import { cx } from '@shared/libs/cx';
import { clamp, drumRows } from '../config/scale';
import styles from './Drum.module.css';

/* features/onboarding — one whole number from a short range: tap a neighbour,
   swipe up or down, or use the arrow keys. For assistive tech it is a spinbutton. */

const SWIPE_STEP = 44;
const ROW_CLASS = ['far', 'near', 'now', 'near', 'far'] as const;

export interface DrumProps {
  label: string;
  /** Spoken value, for example "6 месяцев". */
  valueText: string;
  min: number;
  max: number;
  value: number;
  onChange: (value: number) => void;
  /** Optional accessible name of each non-empty row, for example "6 мес.". */
  rowLabel?: (value: number) => string;
}

export function Drum({ label, valueText, min, max, value, onChange, rowLabel }: DrumProps) {
  const drag = useRef<{ y: number; from: number; moved: boolean } | null>(null);
  const set = (next: number) => {
    const safe = clamp(next, min, max);
    if (safe !== value) onChange(safe);
  };

  const onPointerDown = (event: PointerEvent) => {
    drag.current = { y: event.clientY, from: value, moved: false };
  };
  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (!drag.current || event.buttons === 0) return;
    const steps = Math.round((drag.current.y - event.clientY) / SWIPE_STEP);
    if (steps !== 0 && !drag.current.moved) {
      drag.current.moved = true;
      event.currentTarget.setPointerCapture(event.pointerId);
    }
    if (drag.current.moved) set(drag.current.from + steps);
  };
  const onRowClick = (row: number) => {
    if (!drag.current?.moved) set(row);
  };

  const onKeyDown = (event: KeyboardEvent) => {
    const step = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1 }[event.key];
    if (step === undefined) return;
    event.preventDefault();
    set(value + step);
  };

  return (
    <div
      className={styles.drum}
      role="spinbutton"
      tabIndex={0}
      aria-label={label}
      aria-valuemin={min}
      aria-valuemax={max}
      aria-valuenow={value}
      aria-valuetext={valueText}
      onKeyDown={onKeyDown}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
    >
      {drumRows(value, min, max).map((row, index) => (
        <div
          key={index}
          className={cx(styles.row, styles[ROW_CLASS[index]!])}
          aria-label={row === null || !rowLabel ? undefined : rowLabel(row)}
          onClick={row === null ? undefined : () => onRowClick(row)}
        >
          <span className={index === 2 ? 'text-holo' : undefined}>{row}</span>
        </div>
      ))}
    </div>
  );
}
