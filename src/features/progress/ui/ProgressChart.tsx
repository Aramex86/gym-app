import { useState } from 'react';
import { cx } from '@shared/libs/cx';
import { formatDecimal } from '@shared/libs/format';
import { CHART, chartScale, type ChartPoint } from '../config/chartScale';
import styles from './ProgressChart.module.css';

/* features/progress — one measure over time: one axis, no legend, a tap shows the value.
   Pass at most 8 points: with more the columns get narrower than a finger. */

export interface ProgressChartProps {
  title: string;
  unit: string;
  points: readonly ChartPoint[];
  /** What one point is, for example "Неделя". */
  pointName: string;
  kind?: 'line' | 'bars';
}

export function ProgressChart({ title, unit, points, pointName, kind = 'line' }: ProgressChartProps) {
  const [picked, setPicked] = useState<number | null>(null);

  if (points.length < 2) {
    return (
      <section className={styles.card}>
        <h3 className="text-label">{title}</h3>
        <p className={styles.empty}>График появится, когда будут хотя бы две записи.</p>
      </section>
    );
  }

  const active = Math.min(picked ?? points.length - 1, points.length - 1);
  const current = points[active]!;
  const { ticks, x, y } = chartScale(points, kind === 'bars');
  const column = x(1) - x(0);
  const bar = Math.min(22, column * 0.64);

  return (
    <section className={styles.card}>
      <div className={styles.head}>
        <h3 className="text-label">{title}</h3>
        <span className={styles.when}>
          {pointName} {current.label}
        </span>
      </div>
      <div>
        <span className="text-number-lg">{formatDecimal(current.value)}</span> <span className={styles.unit}>{unit}</span>
      </div>
      <div className={styles.plot}>
        <svg viewBox={`0 0 ${CHART.width} ${CHART.height}`} aria-hidden="true">
          {ticks.map((tick) => (
            <g key={tick}>
              <line className={styles.grid} x1={34} x2={CHART.width} y1={y(tick)} y2={y(tick)} />
              <text className={styles.axis} x={0} y={y(tick) + 5}>
                {formatDecimal(tick)}
              </text>
            </g>
          ))}
          <line className={styles.cursor} x1={x(active)} x2={x(active)} y1={8} y2={CHART.bottom} />
          {kind === 'line' && (
            <polyline className={styles.line} points={points.map((p, i) => `${x(i)},${y(p.value)}`).join(' ')} />
          )}
          {points.map((point, i) =>
            kind === 'line' ? (
              <circle
                key={point.label}
                className={cx(styles.dot, i === active && styles.on)}
                cx={x(i)}
                cy={y(point.value)}
                r={i === active ? 8 : 5}
              />
            ) : (
              <rect
                key={point.label}
                className={cx(styles.bar, i === active && styles.on)}
                x={x(i) - bar / 2}
                y={y(point.value)}
                width={bar}
                height={CHART.bottom - y(point.value)}
                rx={4}
              />
            ),
          )}
          {points.map((point, i) => (
            <text key={point.label} className={cx(styles.axis, i === active && styles.on)} x={x(i)} y={200} textAnchor="middle">
              {point.label}
            </text>
          ))}
        </svg>
        {points.map((point, i) => (
          <button
            key={point.label}
            type="button"
            className={styles.column}
            style={{ left: `${((x(i) - column / 2) / CHART.width) * 100}%`, width: `${(column / CHART.width) * 100}%` }}
            aria-pressed={i === active}
            aria-label={`${pointName} ${point.label}: ${formatDecimal(point.value)} ${unit}`}
            onClick={() => setPicked(i)}
          />
        ))}
      </div>
    </section>
  );
}
