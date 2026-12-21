import type { ReactNode } from "react";
import {
  Thermometer,
  Droplets,
  Wind,
  Leaf,
  Gauge,
  Eye,
  Cloud,
  Sunrise,
  Sunset,
  Navigation2,
} from "lucide-react";
import type { ProcessedWeather, TemperatureUnit } from "../../types";
import { formatTemperature, getWindDirection } from "../../utils";
import styles from "./Conditions.module.css";

type ConditionsProps = {
  weather: ProcessedWeather;
  unit: TemperatureUnit;
};

type TileProps = {
  icon: ReactNode;
  label: string;
  children: ReactNode;
  hint?: ReactNode;
};

const Tile = ({ icon, label, children, hint }: TileProps) => (
  <div className={styles.tile}>
    <dt className={styles.label}>
      {icon}
      {label}
    </dt>
    <dd className={styles.value}>{children}</dd>
    {hint && <dd className={styles.hint}>{hint}</dd>}
  </div>
);

// Short readings that turn raw numbers into something meaningful
const feelsHint = (temp: number, feels: number) => {
  const diff = feels - temp;
  if (diff <= -2) return "Se siente más frío";
  if (diff >= 2) return "Se siente más cálido";
  return "Similar a la real";
};

const pressureHint = (hPa: number) => (hPa < 1009 ? "Baja" : hPa > 1022 ? "Alta" : "Normal");

const visibilityHint = (km: number) =>
  km >= 10 ? "Excelente" : km >= 4 ? "Buena" : km >= 1 ? "Reducida" : "Muy reducida";

const cloudsHint = (pct: number) =>
  pct <= 10 ? "Despejado" : pct <= 50 ? "Parcial" : pct <= 85 ? "Mayormente nublado" : "Cubierto";

export default function Conditions({ weather, unit }: ConditionsProps) {
  const { details, airQuality } = weather;
  const wind = weather.windDeg !== null ? getWindDirection(weather.windDeg) : null;
  const iconProps = { size: 15, "aria-hidden": true } as const;

  return (
    <section className={styles.section} aria-labelledby="conditions-title">
      <h2 id="conditions-title" className={styles.title}>
        Condiciones actuales
      </h2>

      <dl className={styles.grid}>
        <Tile icon={<Thermometer {...iconProps} />} label="Sensación térmica" hint={feelsHint(weather.temp, weather.feels_like)}>
          {formatTemperature(weather.feels_like, unit)}°
        </Tile>

        <Tile
          icon={<Droplets {...iconProps} />}
          label="Humedad"
          hint={
            <span className={styles.meter} aria-hidden="true">
              <span style={{ width: `${weather.humidity}%` }} />
            </span>
          }
        >
          {weather.humidity}%
        </Tile>

        <Tile
          icon={<Wind {...iconProps} />}
          label="Viento"
          hint={wind ? `Del ${wind.name}` : undefined}
        >
          {weather.windSpeed}
          <span className={styles.unit}>km/h</span>
          {wind && (
            <span className={styles.compass} aria-hidden="true">
              <Navigation2
                size={14}
                fill="currentColor"
                style={{ transform: `rotate(${(weather.windDeg ?? 0) + 180}deg)` }}
              />
              {wind.short}
            </span>
          )}
        </Tile>

        <Tile
          icon={<Leaf {...iconProps} />}
          label="Calidad del aire"
          hint={
            <span className={styles.aqiScale} aria-hidden="true">
              {[1, 2, 3, 4, 5].map((level) => (
                <span
                  key={level}
                  data-level={level}
                  className={level === airQuality.aqi ? styles.aqiActive : undefined}
                />
              ))}
            </span>
          }
        >
          {airQuality.label}
          <span className={styles.unit}>{airQuality.aqi}/5</span>
        </Tile>

        <Tile icon={<Gauge {...iconProps} />} label="Presión" hint={pressureHint(weather.pressure)}>
          {weather.pressure}
          <span className={styles.unit}>hPa</span>
        </Tile>

        <Tile
          icon={<Eye {...iconProps} />}
          label="Visibilidad"
          hint={details.visibilityKm !== null ? visibilityHint(details.visibilityKm) : undefined}
        >
          {details.visibilityKm !== null ? (
            <>
              {details.visibilityKm}
              <span className={styles.unit}>km</span>
            </>
          ) : (
            "Sin datos"
          )}
        </Tile>

        <Tile icon={<Cloud {...iconProps} />} label="Nubosidad" hint={cloudsHint(weather.clouds)}>
          {weather.clouds}%
        </Tile>

        <Tile icon={<Sunrise {...iconProps} />} label="Sol" hint={<><Sunset {...iconProps} /> Atardecer {details.sunset}</>}>
          <span className={styles.small}>Amanecer</span> {details.sunrise}
        </Tile>
      </dl>
    </section>
  );
}
