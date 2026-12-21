import { Star, RefreshCw } from "lucide-react";
import type { ProcessedWeather, TemperatureUnit } from "../../types";
import {
  formatTemperature,
  formatLocalClock,
  formatCityDate,
  getCountryName,
  getWeatherScene,
} from "../../utils";
import WeatherIcon from "../WeatherIcon/WeatherIcon";
import styles from "./CurrentWeather.module.css";

type CurrentWeatherProps = {
  weather: ProcessedWeather;
  unit: TemperatureUnit;
  isFavorite: boolean;
  onToggleFavorite: () => void;
  isRefreshing: boolean;
  onRefresh: () => void;
};

const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

export default function CurrentWeather({
  weather,
  unit,
  isFavorite,
  onToggleFavorite,
  isRefreshing,
  onRefresh,
}: CurrentWeatherProps) {
  const t = (celsius: number) => formatTemperature(celsius, unit);
  const { scene, isDay } = getWeatherScene(weather.icon);
  const country = getCountryName(weather.countryCode);
  const cityLabel = `${weather.name}, ${country}`;

  return (
    <section
      className={styles.hero}
      data-scene={scene}
      data-daytime={isDay ? "day" : "night"}
      aria-labelledby="current-city"
    >
      {/* Decorative sky: gradient, sun/moon glow and precipitation */}
      <div className={styles.sky} aria-hidden="true">
        <span className={styles.glow} />
        <span className={styles.precip} />
      </div>

      <div className={styles.top}>
        <div className={styles.place}>
          <h1 id="current-city" className={styles.city}>
            {weather.name}
          </h1>
          <p className={styles.meta}>
            {country} · {formatCityDate(weather.timezone)}
          </p>
        </div>

        <div className={styles.actions}>
          <button
            className={`${styles.action} ${isFavorite ? styles.favorite : ""}`}
            onClick={onToggleFavorite}
            aria-pressed={isFavorite}
            aria-label={isFavorite ? `Quitar ${cityLabel} de favoritos` : `Añadir ${cityLabel} a favoritos`}
            title={isFavorite ? "Quitar de favoritos" : "Añadir a favoritos"}
          >
            <Star size={18} fill={isFavorite ? "currentColor" : "none"} aria-hidden="true" />
          </button>
          <button
            className={styles.action}
            onClick={onRefresh}
            disabled={isRefreshing}
            aria-label="Actualizar el clima"
            title="Actualizar"
          >
            <RefreshCw size={18} className={isRefreshing ? styles.spinning : undefined} aria-hidden="true" />
          </button>
        </div>
      </div>

      <div className={styles.main}>
        <p className={`${styles.temp} tabular`}>
          {t(weather.temp)}
          <span className={styles.degree}>°{unit}</span>
        </p>
        <WeatherIcon code={weather.icon} size={112} strokeWidth={1.25} className={styles.icon} />
      </div>

      <div className={styles.bottom}>
        <div>
          <p className={styles.condition}>{capitalize(weather.description)}</p>
          <p className={`${styles.range} tabular`}>
            Máx. {t(weather.details.tempMax)}° · Mín. {t(weather.details.tempMin)}°
          </p>
        </div>
        <p className={styles.updated}>
          {isRefreshing ? "Actualizando…" : `Actualizado a las ${formatLocalClock(weather.updatedAt)}`}
        </p>
      </div>
    </section>
  );
}
