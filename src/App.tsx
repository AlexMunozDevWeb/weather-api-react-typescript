import { useEffect } from "react";
import { Compass, Flame, MapPin, Search } from "lucide-react";
import { useShallow } from "zustand/react/shallow";
import { useWeatherStore } from "./store/useWeatherStore";
import { isSamePlace } from "./utils";
import styles from "./App.module.css";
import Header from "./components/Header/Header";
import Form from "./components/Form/Form";
import Dashboard from "./components/Dashboard/Dashboard";
import Spinner from "./components/Spinner/Spinner";
import Alert from "./components/Alert/Alert";

function App() {
  const {
    weather,
    loading,
    notFound,
    error,
    isSearchOpen,
    theme,
    toggleTheme,
    unit,
    toggleUnit,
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
      toggleTheme: s.toggleTheme,
      unit: s.unit,
      toggleUnit: s.toggleUnit,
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

  useEffect(() => {
    const bodyClass = theme === "crimson" ? "theme-crimson" : "theme-elite";
    document.body.className = bodyClass;
  }, [theme]);

  useEffect(() => {
    loadInitialWeather();
  }, [loadInitialWeather]);

  const isFavorite =
    currentPlace !== null && favorites.some((f) => isSamePlace(f, currentPlace));

  const errorMessage = error || (notFound ? "Ciudad no encontrada. Intenta de nuevo." : null);

  // Short status for screen readers; errors are announced separately by <Alert role="alert">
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
        activeTheme={theme}
        onToggleTheme={toggleTheme}
        unit={unit}
        onToggleUnit={toggleUnit}
      />

      <Form
        isOpen={isSearchOpen}
        onClose={() => setSearchOpen(false)}
        fetchWeather={fetchWeather}
      />

      <p className={styles.srOnly} role="status">
        {statusMessage}
      </p>

      <main id="main-content" className={styles.main} aria-busy={loading}>
        {loading && <Spinner />}

        {!loading && errorMessage && (
          <div className={styles.centerMsg}>
            <Alert>{errorMessage}</Alert>
            <button
              className={styles.retryBtn}
              onClick={() => setSearchOpen(true)}
            >
              Buscar de nuevo
            </button>
          </div>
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
      </main>

      <nav className={styles.bottomNav} aria-label="Navegación principal">
        <a href="#forecast" className={styles.bottomNavBtn}>
          <Compass size={20} />
          <span className={`font-label-caps ${styles.bottomNavLabel}`}>
            Pronóstico
          </span>
        </a>
        <a href="#radar" className={styles.bottomNavBtn}>
          <Flame size={20} />
          <span className={`font-label-caps ${styles.bottomNavLabel}`}>
            Radar
          </span>
        </a>
        <button
          onClick={() => setSearchOpen(true)}
          className={styles.bottomNavBtn}
        >
          <Search size={20} />
          <span className={`font-label-caps ${styles.bottomNavLabel}`}>
            Buscar
          </span>
        </button>
      </nav>

      <div className={styles.fabContainer}>
        <button
          className={styles.fab}
          onClick={fetchWeatherByLocation}
          title="Usar mi ubicación actual"
          aria-label="Usar mi ubicación actual"
        >
          <MapPin size={24} />
        </button>
      </div>
    </>
  );
}

export default App;
