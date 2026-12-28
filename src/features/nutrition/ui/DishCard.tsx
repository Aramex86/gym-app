import styles from './DishCard.module.css';

/* features/nutrition — a dish idea with its portion and protein.
   Protein is counted by code from the product table, never taken from the model. */

export interface DishCardProps {
  name: string;
  portion: string;
  proteinGrams: number;
}

export function DishCard({ name, portion, proteinGrams }: DishCardProps) {
  return (
    <article className={styles.card}>
      <div>
        <h3 className="text-heading">{name}</h3>
        <p className={styles.portion}>{portion}</p>
      </div>
      <div className={styles.protein}>
        <div className={`text-number-md ${styles.grams}`}>{Math.round(proteinGrams)}</div>
        г белка
      </div>
    </article>
  );
}
