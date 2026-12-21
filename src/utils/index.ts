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
