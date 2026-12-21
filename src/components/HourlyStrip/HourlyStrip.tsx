import { Droplets } from "lucide-react";
import type { HourlyForecast, TemperatureUnit } from "../../types";
import { formatTemperature } from "../../utils";
import WeatherIcon from "../WeatherIcon/WeatherIcon";
import styles from "./HourlyStrip.module.css";

type HourlyStripProps = {
  hours: HourlyForecast[];
  unit: TemperatureUnit;
};

// Below this, a rain chance is noise and is not shown
const MIN_VISIBLE_POP = 10;
const RAIN_LIKELY_POP = 30;

// One-line answer to "do I need an umbrella?"
const getRainSummary = (hours: HourlyForecast[]): string => {
  const wettest = hours.reduce((max, h) => (h.pop > max.pop ? h : max), hours[0]);
  if (!wettest || wettest.pop < RAIN_LIKELY_POP) {
    return "No se espera lluvia en las próximas 24 horas.";
  }
  const when = wettest === hours[0] ? "ahora" : `hacia las ${wettest.time}`;
  return `Probabilidad de lluvia del ${wettest.pop} % ${when}.`;
};

export default function HourlyStrip({ hours, unit }: HourlyStripProps) {
  return (
    <section className={styles.card} aria-labelledby="hourly-title">
      <div className={styles.header}>
        <h2 id="hourly-title" className={styles.title}>
          Próximas 24 horas
        </h2>
        <p className={styles.summary}>{getRainSummary(hours)}</p>
      </div>

      <ol className={styles.strip}>
        {hours.map((hour, idx) => (
          <li key={hour.time} className={`${styles.hour} ${idx === 0 ? styles.now : ""}`}>
            <span className={`${styles.time} tabular`}>{idx === 0 ? "Ahora" : hour.time}</span>
            <WeatherIcon code={hour.icon} size={28} className={styles.icon} />
            <span className="srOnly">{hour.description}</span>
            <span className={`${styles.temp} tabular`}>{formatTemperature(hour.temp, unit)}°</span>
            <span className={styles.pop} data-visible={hour.pop >= MIN_VISIBLE_POP}>
              <Droplets size={12} aria-hidden="true" />
              {hour.pop}%<span className="srOnly"> de probabilidad de lluvia</span>
            </span>
          </li>
        ))}
      </ol>
    </section>
  );
}
