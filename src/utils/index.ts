// La API se consulta con `units=metric`, así que las temperaturas ya llegan en °C.
export const formatTemperature = (celsius: number): number => {
  return Math.round(celsius);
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
