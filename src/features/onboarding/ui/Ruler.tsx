import { RULER_WIDTH, rulerMarks } from '../config/scale';
import styles from './Ruler.module.css';

/* features/onboarding — a body measure set by dragging a scale.
   A real range input lies over the drawing, so keyboard and screen readers work. */

export interface RulerProps {
  label: string;
  unit: string;
  min: number;
  max: number;
  value: number;
  onChange: (value: number) => void;
}

export function Ruler({ label, unit, min, max, value, onChange }: RulerProps) {
  return (
    <div className={styles.card}>
      <div className={styles.head}>
        <span>{label}</span>
        <span className={styles.reading}>
          <span className="text-number-hero text-holo">{value}</span>
          <span className={styles.unit}>{unit}</span>
        </span>
      </div>
      <div className={styles.track}>
        <svg className={styles.scale} width={RULER_WIDTH} height={84} aria-hidden="true">
          {rulerMarks(value, min, max).map((mark) => (
            <g key={mark.value} className={mark.major ? styles.major : styles.minor}>
              <line x1={mark.x} x2={mark.x} y1={0} y2={mark.major ? 34 : 20} />
              {mark.major && (
                <text x={mark.x} y={60} textAnchor="middle">
                  {mark.value}
                </text>
              )}
            </g>
          ))}
        </svg>
        <span className={styles.needle} aria-hidden="true" />
        <input
          type="range"
          className={styles.input}
          min={min}
          max={max}
          value={value}
          aria-label={label}
          aria-valuetext={`${value} ${unit}`}
          onChange={(event) => onChange(Number(event.target.value))}
        />
      </div>
    </div>
  );
}
