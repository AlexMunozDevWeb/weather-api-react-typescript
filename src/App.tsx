import { useEffect } from "react";
import { CalendarDays, CloudSun, Map, Search } from "lucide-react";
import { useShallow } from "zustand/react/shallow";
import { useWeatherStore } from "./store/useWeatherStore";
import { isSamePlace } from "./utils";
import styles from "./App.module.css";
import Header from "./components/Header/Header";
import Form from "./components/Form/Form";
import Dashboard from "./components/Dashboard/Dashboard";
import Skeleton from "./components/Skeleton/Skeleton";
import EmptyState from "./components/EmptyState/EmptyState";
import Alert from "./components/Alert/Alert";

function App() {
  const {
    weather,
    loading,
    notFound,
    error,
    isSearchOpen,
    theme,
    setTheme,
    unit,
    setUnit,
    currentPlace,
    favorites,
    toggleFavorite,
    refreshing,
    refreshWeather,
    setSearchOpen,
    fetchWeather,
    fetchWeatherByLocation,
    loadInitialWeather,
  } = useWeatherStore(
    // Select only what App renders, so search suggestions don't re-render the whole page
    useShallow((s) => ({
      weather: s.weather,
      loading: s.loading,
      notFound: s.notFound,
      error: s.error,
      isSearchOpen: s.isSearchOpen,
      theme: s.theme,
      setTheme: s.setTheme,
      unit: s.unit,
      setUnit: s.setUnit,
      currentPlace: s.currentPlace,
      favorites: s.favorites,
      toggleFavorite: s.toggleFavorite,
      refreshing: s.refreshing,
      refreshWeather: s.refreshWeather,
      setSearchOpen: s.setSearchOpen,
      fetchWeather: s.fetchWeather,
      fetchWeatherByLocation: s.fetchWeatherByLocation,
      loadInitialWeather: s.loadInitialWeather,
    }))
  );

  // "system" removes the attribute so the CSS follows prefers-color-scheme
  useEffect(() => {
    const root = document.documentElement;
    if (theme === "system") {
      delete root.dataset.theme;
    } else {
      root.dataset.theme = theme;
    }
  }, [theme]);

  useEffect(() => {
    loadInitialWeather();
  }, [loadInitialWeather]);

  // "/" opens the search from anywhere, unless the user is typing
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "/" || e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (target?.closest("input, textarea, select, [contenteditable='true']")) return;
      e.preventDefault();
      setSearchOpen(true);
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [setSearchOpen]);

  const locate = () => {
    setSearchOpen(false);
    fetchWeatherByLocation();
  };

  const isFavorite =
    currentPlace !== null && favorites.some((f) => isSamePlace(f, currentPlace));

  const errorMessage = error || (notFound ? "Ciudad no encontrada. Intenta de nuevo." : null);
  // Also covers the first instant before loadInitialWeather starts
  const showSkeleton = loading || (!weather && !errorMessage);

  // Short status for screen readers; errors are announced separately by role="alert"
  const statusMessage = loading
    ? "Cargando el clima…"
    : weather
      ? `Mostrando el clima de ${weather.name}, ${weather.countryCode}.`
      : "";

  return (
    <>
      <a href="#main-content" className={styles.skipNav}>
        Saltar al contenido principal
      </a>

      <Header
        onSearchClick={() => setSearchOpen(true)}
        onLocate={locate}
        theme={theme}
        onThemeChange={setTheme}
        unit={unit}
        onUnitChange={setUnit}
      />

      <Form
        isOpen={isSearchOpen}
        onClose={() => setSearchOpen(false)}
        fetchWeather={fetchWeather}
        onLocate={locate}
      />

      <p className="srOnly" role="status">
        {statusMessage}
      </p>

      <main id="main-content" className={styles.main} aria-busy={loading} tabIndex={-1}>
        {showSkeleton && <Skeleton />}

        {!loading && errorMessage && weather && (
          <div className={styles.banner}>
            <Alert>{errorMessage}</Alert>
          </div>
        )}

        {!loading && errorMessage && !weather && (
          <EmptyState message={errorMessage} onSearch={() => setSearchOpen(true)} onLocate={locate} />
        )}

        {!loading && weather !== null && (
          <Dashboard
            weather={weather}
            unit={unit}
            isFavorite={isFavorite}
            onToggleFavorite={() => currentPlace && toggleFavorite(currentPlace)}
            isRefreshing={refreshing}
            onRefresh={refreshWeather}
          />
        )}

        <footer className={styles.footer}>
          Datos meteorológicos de{" "}
          <a href="https://openweathermap.org/" target="_blank" rel="noopener noreferrer">
            OpenWeather
          </a>
        </footer>
      </main>

      {/* Mobile navigation: on desktop these live in the header */}
      <nav className={styles.bottomNav} aria-label="Navegación principal">
        <a href="#main-content" className={styles.navItem}>
          <CloudSun size={20} aria-hidden="true" />
          Ahora
        </a>
        <a href="#forecast" className={styles.navItem}>
          <CalendarDays size={20} aria-hidden="true" />
          Pronóstico
        </a>
        <a href="#radar" className={styles.navItem}>
          <Map size={20} aria-hidden="true" />
          Radar
        </a>
        <button onClick={() => setSearchOpen(true)} className={`${styles.navItem} ${styles.navSearch}`}>
          <span className={styles.navSearchIcon}>
            <Search size={18} aria-hidden="true" />
          </span>
          Buscar
        </button>
      </nav>
    </>
  );
}

export default App;
