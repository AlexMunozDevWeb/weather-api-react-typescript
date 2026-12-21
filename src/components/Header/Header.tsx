import { Search, Flame, Compass } from "lucide-react";
import type { TemperatureUnit } from "../../types";
import styles from "./Header.module.css";

type HeaderProps = {
  onSearchClick: () => void;
  activeTheme: "crimson" | "elite";
  onToggleTheme: () => void;
  unit: TemperatureUnit;
  onToggleUnit: () => void;
};

export const Header = ({
  onSearchClick,
  activeTheme,
  onToggleTheme,
  unit,
  onToggleUnit,
}: HeaderProps) => {
  return (
    <header className={styles.header}>
      <div className={styles.container}>
        {/* Left Side: Search Trigger and Brand Logo */}
        <div className={styles.left}>
          <button
            className={styles.iconButton}
            onClick={onSearchClick}
            aria-label="Buscar ciudad"
            title="Buscar ciudad"
          >
            <Search size={20} />
          </button>
          <h1 className={`${styles.title} font-headline`}>SKYCAST</h1>
        </div>

        {/* Center: Navigation Links */}
        <nav className={styles.nav}>
          <a
            className={`${styles.navLink} ${styles.activeLink}`}
            href="#forecast"
          >
            PRONÓSTICO
          </a>
          <a className={styles.navLink} href="#radar">
            RADAR
          </a>
        </nav>

        {/* Right Side: Unit and Theme Switchers */}
        <div className={styles.right}>
          <button
            className={styles.unitButton}
            onClick={onToggleUnit}
            title={`Cambiar a grados ${unit === "C" ? "Fahrenheit" : "Celsius"}`}
            aria-label={`Unidad de temperatura: grados ${unit === "C" ? "Celsius" : "Fahrenheit"}. Cambiar a ${unit === "C" ? "Fahrenheit" : "Celsius"}`}
          >
            °{unit}
          </button>
          <button
            className={`${styles.themeButton} ${activeTheme === "crimson" ? styles.crimsonActive : styles.eliteActive}`}
            onClick={onToggleTheme}
            title={`Cambiar a tema ${activeTheme === "crimson" ? "Azul Élite" : "Carmesí"}`}
            aria-label="Cambiar tema"
          >
            {activeTheme === "crimson" ? (
              <>
                <Flame size={16} className={styles.themeIcon} />
                <span className={styles.themeText}>CARMESÍ</span>
              </>
            ) : (
              <>
                <Compass size={16} className={styles.themeIcon} />
                <span className={styles.themeText}>AZUL ÉLITE</span>
              </>
            )}
          </button>
        </div>
      </div>
    </header>
  );
};
export default Header;
