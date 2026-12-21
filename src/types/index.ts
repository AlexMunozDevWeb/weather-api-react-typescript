export type SearchType = {
  city: string;
  country: string;
};

export type TemperatureUnit = "C" | "F";

export type Country = {
  code: string;
  name: string;
};

// Raw API response shapes are not duplicated here: they are inferred from the
// Zod schemas in src/store/useWeatherStore.ts (z.infer), the single source of truth.

// Application Processed Types
export type HourlyForecast = {
  time: string; // e.g. "14:00"
  temp: number; // Celsius
  icon: string;
  description: string;
};

export type DailyForecast = {
  dayName: string; // e.g. "LUN"
  temp_min: number; // Celsius
  temp_max: number; // Celsius
  icon: string;
  description: string;
  dateStr: string;
};

export type AirQuality = {
  aqi: number;
  label: string;
};

// Extra data shown in the "Métricas detalladas" panel
export type WeatherDetails = {
  sunrise: string; // "HH:MM" in the city's local time
  sunset: string; // "HH:MM" in the city's local time
  visibilityKm: number | null; // null when the API omits it
  tempMin: number; // Celsius, current observation range
  tempMax: number; // Celsius, current observation range
};

// A geocoding result, used for search suggestions
export type GeoPlace = {
  name: string; // Spanish name when the API provides one
  lat: number;
  lon: number;
  country: string; // ISO 3166 alpha-2 code
  state?: string;
};

export type ProcessedWeather = {
  name: string;
  countryCode: string;
  lat: number;
  lon: number;
  details: WeatherDetails;
  temp: number;
  feels_like: number;
  description: string;
  icon: string; // Current conditions icon code, e.g. "01d"
  humidity: number;
  windSpeed: number;
  clouds: number;
  pressure: number;
  airQuality: AirQuality;
  hourly: HourlyForecast[];
  daily: DailyForecast[];
  updatedAt: number; // ms timestamp of when this data was fetched
};