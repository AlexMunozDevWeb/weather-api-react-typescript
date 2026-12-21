import { useState } from "react";
import {
  Sun, Moon, Cloud, CloudSun, CloudRain,
  CloudLightning, Snowflake, CloudFog,
  Droplet, Wind, Gauge,
  Sunrise, Sunset, Eye, Thermometer,
} from "lucide-react";
import type { ProcessedWeather } from "../../types";
import Radar from "../Radar/Radar";
import styles from "./Dashboard.module.css";

type DashboardProps = {
  weather: ProcessedWeather;
};

const getWeatherIcon = (iconCode: string, size = 24) => {
  const code = iconCode.slice(0, 2);
  switch (code) {
    case "01":
      return iconCode.endsWith("d") ? <Sun size={size} /> : <Moon size={size} />;
    case "02":
      return <CloudSun size={size} />;
    case "03":
    case "04":
      return <Cloud size={size} />;
    case "09":
    case "10":
      return <CloudRain size={size} />;
    case "11":
      return <CloudLightning size={size} />;
    case "13":
      return <Snowflake size={size} />;
    case "50":
      return <CloudFog size={size} />;
    default:
      return <Sun size={size} />;
  }
};

const getAqiClass = (aqi: number, cssModules: typeof styles) => {
  switch (aqi) {
    case 1: return cssModules.aqiExcellent;
    case 2: return cssModules.aqiGood;
    case 3: return cssModules.aqiModerate;
    case 4: return cssModules.aqiPoor;
    case 5: return cssModules.aqiVeryPoor;
    default: return cssModules.aqiModerate;
  }
};

export default function Dashboard({ weather }: DashboardProps) {
  const [showDetails, setShowDetails] = useState(false);
  const { details } = weather;

  const detailItems = [
    { label: "AMANECER", value: details.sunrise, icon: <Sunrise size={20} /> },
    { label: "ATARDECER", value: details.sunset, icon: <Sunset size={20} /> },
    {
      label: "VISIBILIDAD",
      value: details.visibilityKm !== null ? `${details.visibilityKm} km` : "Sin datos",
      icon: <Eye size={20} />,
    },
    { label: "NUBOSIDAD", value: `${weather.clouds}%`, icon: <Cloud size={20} /> },
    {
      label: "MÍN. / MÁX. ACTUAL",
      value: `${details.tempMin}° / ${details.tempMax}°`,
      icon: <Thermometer size={20} />,
    },
  ];

  return (
    <div className={styles.bentoGrid}>
      {/* 1. Hero Card: Current City Conditions */}
      <div className={`${styles.card} ${styles.heroCard}`}>
        <div className={styles.topAccent}></div>
        <div className={styles.heroHeader}>
          <div>
            <p className="font-label-caps var-label">EN VIVO | {weather.name.toUpperCase()}, {weather.countryCode.toUpperCase()}</p>
            <h2 className={`${styles.heroDescription} font-display`}>{weather.description}</h2>
          </div>
          <div className={styles.heroIcon}>
            {getWeatherIcon(weather.icon, 72)}
          </div>
        </div>
        <div className={styles.heroFooter}>
          <div className={styles.tempGroup}>
            <span className={styles.tempVal}>{weather.temp}</span>
            <span className={styles.tempUnit}>°C</span>
          </div>
          <div className={styles.feelsGroup}>
            <p className="font-label-caps var-label">SENSACIÓN TÉRMICA</p>
            <p className={`${styles.feelsVal} font-headline`}>{weather.feels_like}°C</p>
          </div>
        </div>
      </div>

      {/* 2. Environmental Metrics Bento Card */}
      <div className={`${styles.card} ${styles.metricsCard}`}>
        <div className={styles.metricsList}>
          <div className={styles.metricItem}>
            <div>
              <p className="font-label-caps var-label">CALIDAD DEL AIRE</p>
              <h3 className={`${styles.metricVal} font-headline`}>{weather.airQuality.label}</h3>
            </div>
            <span className={`${styles.aqiPulse} ${getAqiClass(weather.airQuality.aqi, styles)}`}></span>
          </div>

          <div className={styles.metricItem}>
            <div>
              <p className="font-label-caps var-label">HUMEDAD</p>
              <h3 className={`${styles.metricVal} font-headline`}>{weather.humidity}%</h3>
            </div>
            <Droplet className={styles.metricIcon} size={20} />
          </div>

          <div className={styles.metricItem}>
            <div>
              <p className="font-label-caps var-label">VIENTO</p>
              <h3 className={`${styles.metricVal} font-headline`}>{weather.windSpeed} km/h</h3>
            </div>
            <Wind className={styles.metricIcon} size={20} />
          </div>

          <div className={styles.metricItem} style={{ borderBottom: "none", paddingBottom: 0 }}>
            <div>
              <p className="font-label-caps var-label">PRESIÓN</p>
              <h3 className={`${styles.metricVal} font-headline`}>{weather.pressure} hPa</h3>
            </div>
            <Gauge className={styles.metricIcon} size={20} />
          </div>
        </div>
        <div className={styles.metricsFooter}>
          <button
            className={styles.analyticsBtn}
            onClick={() => setShowDetails((v) => !v)}
            aria-expanded={showDetails}
            aria-controls="detailed-metrics"
          >
            {showDetails ? "OCULTAR DETALLES" : "MÉTRICAS DETALLADAS"}
          </button>
        </div>
      </div>

      {/* 2b. Detailed metrics, toggled from the metrics card */}
      {showDetails && (
        <section
          id="detailed-metrics"
          className={`${styles.card} ${styles.detailsCard}`}
          aria-label="Métricas detalladas"
        >
          <p className="font-label-caps var-label">MÉTRICAS DETALLADAS</p>
          <dl className={styles.detailsGrid}>
            {detailItems.map((item) => (
              <div key={item.label} className={styles.detailItem}>
                <span className={styles.metricIcon}>{item.icon}</span>
                <div>
                  <dt className="font-label-caps var-label">{item.label}</dt>
                  <dd className={`${styles.metricVal} font-headline`}>{item.value}</dd>
                </div>
              </div>
            ))}
          </dl>
        </section>
      )}

      {/* 3. 24-Hour Precision Forecast Ribbon */}
      <div className={`${styles.card} ${styles.hourlyCard}`}>
        <div className={styles.hourlyHeader}>
          <p className="font-label-caps var-label">PRONÓSTICO 24 HORAS</p>
        </div>
        <div className={styles.hourlyTimeline}>
          {weather.hourly.map((hour, idx) => (
            <div key={hour.time} className={styles.timelineItem}>
              <p className="font-label-caps var-label">{idx === 0 ? "AHORA" : hour.time}</p>
              <span className={styles.timelineIcon}>
                {getWeatherIcon(hour.icon, 28)}
              </span>
              <p className={`${styles.timelineTemp} font-headline`}>{hour.temp}°</p>
            </div>
          ))}
        </div>
      </div>

      {/* 4. Precipitation / clouds map from OpenWeatherMap tiles */}
      <div className={`${styles.card} ${styles.radarCard}`} id="radar">
        <Radar lat={weather.lat} lon={weather.lon} cityName={weather.name} />
      </div>

      {/* 5. Daily Outlook List */}
      <div className={`${styles.card} ${styles.outlookCard}`} id="forecast">
        <p className="font-label-caps var-label mb-6">{`PRÓXIMOS ${weather.daily.length} DÍAS`}</p>
        <div className={styles.outlookList}>
          {weather.daily.map((day) => (
            <div key={day.dateStr} className={styles.outlookRow}>
              <span className={`${styles.outlookDay} font-label-caps`}>{day.dayName}</span>
              <span className={styles.outlookIcon}>
                {getWeatherIcon(day.icon, 20)}
              </span>
              <div className={styles.outlookTempRange}>
                <span className={`${styles.outlookTempMax} font-headline`}>{day.temp_max}°</span>
                <span className={`${styles.outlookTempMin} font-headline`}>{day.temp_min}°</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
