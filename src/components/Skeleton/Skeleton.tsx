import styles from "./Skeleton.module.css";

// Placeholder with the dashboard's shape while the weather loads.
// Hidden from screen readers: App announces "Cargando el clima…" instead.
export default function Skeleton() {
  return (
    <div className={styles.grid} aria-hidden="true">
      <div className={`${styles.block} ${styles.hero}`} />
      <div className={styles.conditions}>
        {Array.from({ length: 8 }, (_, i) => (
          <div key={i} className={`${styles.block} ${styles.tile}`} />
        ))}
      </div>
      <div className={`${styles.block} ${styles.hourly}`} />
      <div className={`${styles.block} ${styles.daily}`} />
      <div className={`${styles.block} ${styles.radar}`} />
    </div>
  );
}
