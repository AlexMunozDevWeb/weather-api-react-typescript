import type { GeoPlace, TemperatureUnit } from "../types";

// La API se consulta con `units=metric`: el store guarda °C sin redondear y
// aquí se convierte a la unidad elegida y se redondea solo al mostrar.
export const formatTemperature = (celsius: number, unit: TemperatureUnit = "C"): number => {
  return Math.round(unit === "F" ? (celsius * 9) / 5 + 32 : celsius);
};

// Two places are the same if their coordinates match to ~1 km
export const isSamePlace = (a: GeoPlace, b: GeoPlace): boolean => {
  return Math.abs(a.lat - b.lat) < 0.01 && Math.abs(a.lon - b.lon) < 0.01;
};

// Hora local del usuario (no de la ciudad), p. ej. para "Actualizado 10:42"
export const formatLocalClock = (timestampMs: number): string => {
  return new Date(timestampMs).toLocaleTimeString("es", { hour: "2-digit", minute: "2-digit" });
};

// Desplaza un timestamp Unix (segundos) a la hora local de la ciudad consultada.
// `tzOffset` es el desplazamiento respecto a UTC en segundos (campo `timezone` de la API).
// El resultado debe leerse SIEMPRE con los getters UTC (getUTCHours, getUTCDay...).
const toCityDate = (timestamp: number, tzOffset: number): Date => {
  return new Date((timestamp + tzOffset) * 1000);
};

export const formatTime = (timestamp: number, tzOffset = 0): string => {
  const date = toCityDate(timestamp, tzOffset);
  const hours = date.getUTCHours().toString().padStart(2, "0");
  const minutes = date.getUTCMinutes().toString().padStart(2, "0");
  return `${hours}:${minutes}`;
};

export const getDayName = (timestamp: number, tzOffset = 0): string => {
  const date = toCityDate(timestamp, tzOffset);
  const days = ["DOM", "LUN", "MAR", "MIÉ", "JUE", "VIE", "SÁB"];
  return days[date.getUTCDay()];
};

// Fecha "YYYY-MM-DD" en la hora local de la ciudad consultada.
export const getCityDateKey = (timestamp: number, tzOffset = 0): string => {
  return toCityDate(timestamp, tzOffset).toISOString().slice(0, 10);
};

export const getAqiLabel = (aqi: number): string => {
  switch (aqi) {
    case 1:
      return "Excelente";
    case 2:
      return "Buena";
    case 3:
      return "Moderada";
    case 4:
      return "Mala";
    case 5:
      return "Muy mala";
    default:
      return "Desconocida";
  }
};

const WIND_DIRECTIONS = [
  { short: "N", name: "norte" },
  { short: "NE", name: "noreste" },
  { short: "E", name: "este" },
  { short: "SE", name: "sureste" },
  { short: "S", name: "sur" },
  { short: "SO", name: "suroeste" },
  { short: "O", name: "oeste" },
  { short: "NO", name: "noroeste" },
] as const;

// Grados meteorológicos (de dónde sopla el viento) → punto cardinal en español
export const getWindDirection = (deg: number): { short: string; name: string } => {
  const normalized = ((deg % 360) + 360) % 360;
  return WIND_DIRECTIONS[Math.round(normalized / 45) % 8];
};

const cityDateFormatter = new Intl.DateTimeFormat("es", {
  weekday: "long",
  day: "numeric",
  month: "long",
  timeZone: "UTC",
});

// Fecha actual en la ciudad, p. ej. "lunes, 21 de diciembre"
export const formatCityDate = (tzOffset: number, nowMs: number = Date.now()): string => {
  return cityDateFormatter.format(new Date(nowMs + tzOffset * 1000));
};

export type WeatherScene = "clear" | "partly" | "clouds" | "rain" | "storm" | "snow" | "mist";

// Código de icono de OpenWeatherMap ("01d", "10n"…) → escena visual del fondo
export const getWeatherScene = (iconCode: string): { scene: WeatherScene; isDay: boolean } => {
  const scenes: Record<string, WeatherScene> = {
    "01": "clear",
    "02": "partly",
    "03": "clouds",
    "04": "clouds",
    "09": "rain",
    "10": "rain",
    "11": "storm",
    "13": "snow",
    "50": "mist",
  };
  return { scene: scenes[iconCode.slice(0, 2)] ?? "clear", isDay: !iconCode.endsWith("n") };
};

const regionNames = new Intl.DisplayNames(["es"], { type: "region" });

// Código ISO 3166 ("ES") → nombre del país en español ("España")
export const getCountryName = (code: string): string => {
  try {
    return regionNames.of(code) ?? code;
  } catch {
    return code;
  }
};
