import { Droplets } from "lucide-react";
import type { DailyForecast, TemperatureUnit } from "../../types";
import { formatTemperature } from "../../utils";
import WeatherIcon from "../WeatherIcon/WeatherIcon";
import styles from "./DailyOutlook.module.css";

type DailyOutlookProps = {
  days: DailyForecast[];
  unit: TemperatureUnit;
};

const MIN_VISIBLE_POP = 20;

// "MIÉ" → "Mié"
const formatDay = (dayName: string) => dayName.charAt(0) + dayName.slice(1).toLowerCase();

export default function DailyOutlook({ days, unit }: DailyOutlookProps) {
  const t = (celsius: number) => formatTemperature(celsius, unit);

  // One scale for every row, so the bars can be compared at a glance
  const weekMin = Math.min(...days.map((d) => d.temp_min));
  const weekMax = Math.max(...days.map((d) => d.temp_max));
  const span = Math.max(weekMax - weekMin, 1);
  const position = (celsius: number) => ((celsius - weekMin) / span) * 100;

  return (
    <section className={styles.card} id="forecast" aria-labelledby="daily-title">
      <h2 id="daily-title" className={styles.title}>
        Próximos {days.length} días
      </h2>

      <ul className={styles.list}>
        {days.map((day, idx) => (
          <li key={day.dateStr} className={styles.row}>
            <span className={styles.day}>{idx === 0 ? "Mañana" : formatDay(day.dayName)}</span>

            <span className={styles.condition}>
              <WeatherIcon code={day.icon} size={22} className={styles.icon} />
              <span className="srOnly">{day.description}</span>
              {day.pop >= MIN_VISIBLE_POP && (
                <span className={styles.pop}>
                  <Droplets size={11} aria-hidden="true" />
                  {day.pop}%<span className="srOnly"> de probabilidad de lluvia</span>
                </span>
              )}
            </span>

            <span className={`${styles.min} tabular`}>
              <span className="srOnly">Mínima </span>
              {t(day.temp_min)}°
            </span>
            <span className={styles.track} aria-hidden="true">
              <span
                className={styles.bar}
                style={{
                  left: `${position(day.temp_min)}%`,
                  right: `${100 - position(day.temp_max)}%`,
                }}
              />
            </span>
            <span className={`${styles.max} tabular`}>
              <span className="srOnly">, máxima </span>
              {t(day.temp_max)}°
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
