import styles from './CardScreen.module.css';

interface CardProps {
  /** Null for the spy, who must not know it. */
  location: string | null;
}

/** Put this in the page only while the card may be seen. Both cards must look alike from afar. */
export function Card({ location }: CardProps) {
  const isSpy = location === null;

  return (
    <div className={styles.card}>
      <p className={styles.intro}>{isSpy ? 'You are the' : 'You are at the'}</p>
      <h1 className={styles.location}>{isSpy ? 'Spy' : location}</h1>
      <p className={styles.hint}>
        {isSpy
          ? 'Everyone else knows the location. Blend in and work it out.'
          : 'One player does not know this. Prove you belong without naming it.'}
      </p>
    </div>
  );
}
