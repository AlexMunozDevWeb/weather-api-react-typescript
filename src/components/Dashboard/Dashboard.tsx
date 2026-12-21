import type { ProcessedWeather, TemperatureUnit } from "../../types";
import CurrentWeather from "../CurrentWeather/CurrentWeather";
import Conditions from "../Conditions/Conditions";
import HourlyStrip from "../HourlyStrip/HourlyStrip";
import DailyOutlook from "../DailyOutlook/DailyOutlook";
import Radar from "../Radar/Radar";
import styles from "./Dashboard.module.css";

type DashboardProps = {
  weather: ProcessedWeather;
  unit: TemperatureUnit;
  isFavorite: boolean;
  onToggleFavorite: () => void;
  isRefreshing: boolean;
  onRefresh: () => void;
};

// Page layout only: each panel owns its own content and styles
export default function Dashboard({
  weather,
  unit,
  isFavorite,
  onToggleFavorite,
  isRefreshing,
  onRefresh,
}: DashboardProps) {
  return (
    <div className={styles.grid}>
      <div className={styles.hero}>
        <CurrentWeather
          weather={weather}
          unit={unit}
          isFavorite={isFavorite}
          onToggleFavorite={onToggleFavorite}
          isRefreshing={isRefreshing}
          onRefresh={onRefresh}
        />
      </div>
      <div className={styles.conditions}>
        <Conditions weather={weather} unit={unit} />
      </div>
      <div className={styles.hourly}>
        <HourlyStrip hours={weather.hourly} unit={unit} />
      </div>
      <div className={styles.daily}>
        <DailyOutlook days={weather.daily} unit={unit} />
      </div>
      <div className={styles.radar}>
        <Radar lat={weather.lat} lon={weather.lon} cityName={weather.name} />
      </div>
    </div>
  );
}
