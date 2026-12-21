import { Search, MapPin, Sun, Moon, Monitor, CloudSun } from "lucide-react";
import type { TemperatureUnit, ThemePreference } from "../../types";
import styles from "./Header.module.css";

type HeaderProps = {
  onSearchClick: () => void;
  onLocate: () => void;
  theme: ThemePreference;
  onThemeChange: (theme: ThemePreference) => void;
  unit: TemperatureUnit;
  onUnitChange: (unit: TemperatureUnit) => void;
};

const THEME_OPTIONS = [
  { value: "light", label: "Tema claro", Icon: Sun },
  { value: "dark", label: "Tema oscuro", Icon: Moon },
  { value: "system", label: "Tema del sistema", Icon: Monitor },
] as const;

const UNIT_OPTIONS = [
  { value: "C", label: "Grados Celsius" },
  { value: "F", label: "Grados Fahrenheit" },
] as const;

export const Header = ({
  onSearchClick,
  onLocate,
  theme,
  onThemeChange,
  unit,
  onUnitChange,
}: HeaderProps) => {
  return (
    <header className={styles.header}>
      <div className={styles.container}>
        <a href="#main-content" className={styles.brand} aria-label="SkyCast, ir al inicio">
          <span className={styles.logo} aria-hidden="true">
            <CloudSun size={18} strokeWidth={2} />
          </span>
          <span className={styles.wordmark}>SkyCast</span>
        </a>

        {/* Desktop search: on mobile it lives in the bottom navigation */}
        <div className={styles.search}>
          <button className={styles.searchTrigger} onClick={onSearchClick}>
            <Search size={16} aria-hidden="true" />
            <span>Buscar una ciudad…</span>
            <kbd className={styles.kbd} aria-hidden="true">/</kbd>
          </button>
          <button
            className={styles.iconButton}
            onClick={onLocate}
            aria-label="Usar mi ubicación actual"
            title="Usar mi ubicación actual"
          >
            <MapPin size={18} aria-hidden="true" />
          </button>
        </div>

        <div className={styles.controls}>
          <div className={styles.segmented} role="group" aria-label="Unidad de temperatura">
            {UNIT_OPTIONS.map((option) => (
              <button
                key={option.value}
                className={styles.segment}
                aria-pressed={unit === option.value}
                aria-label={option.label}
                title={option.label}
                onClick={() => onUnitChange(option.value)}
              >
                °{option.value}
              </button>
            ))}
          </div>

          <div className={styles.segmented} role="group" aria-label="Tema">
            {THEME_OPTIONS.map(({ value, label, Icon }) => (
              <button
                key={value}
                className={styles.segment}
                aria-pressed={theme === value}
                aria-label={label}
                title={label}
                onClick={() => onThemeChange(value)}
              >
                <Icon size={15} aria-hidden="true" />
              </button>
            ))}
          </div>
        </div>
      </div>
    </header>
  );
};
export default Header;
