import { CloudOff, Search, MapPin } from "lucide-react";
import styles from "./EmptyState.module.css";

type EmptyStateProps = {
  message: string;
  onSearch: () => void;
  onLocate: () => void;
};

// Shown when there is no weather to display at all (e.g. the first load failed)
export default function EmptyState({ message, onSearch, onLocate }: EmptyStateProps) {
  return (
    <section className={styles.card} role="alert" aria-labelledby="empty-title">
      <span className={styles.icon} aria-hidden="true">
        <CloudOff size={28} />
      </span>
      <h1 id="empty-title" className={styles.title}>
        No pudimos mostrar el clima
      </h1>
      <p className={styles.message}>{message}</p>
      <div className={styles.actions}>
        <button className={styles.primary} onClick={onSearch}>
          <Search size={16} aria-hidden="true" />
          Buscar una ciudad
        </button>
        <button className={styles.secondary} onClick={onLocate}>
          <MapPin size={16} aria-hidden="true" />
          Usar mi ubicación
        </button>
      </div>
    </section>
  );
}
