# Integración API — SkyCast Weather Dashboard

## Proveedor

**OpenWeatherMap** — https://openweathermap.org/api

Todas las llamadas se realizan desde el cliente (browser) usando `axios`. No hay backend propio.

## Autenticación

La API key se resuelve en `getAppId()` (`src/store/useWeatherStore.ts:73`):

```typescript
const id = import.meta.env.VITE_API_KEY_WEATHER_APP;
```

- La variable **debe** tener el prefijo `VITE_` para que Vite la exponga al bundle del cliente.
- Si falta, `getAppId()` lanza un error descriptivo.
- Se pasa como query parameter `appid=` en cada request (estándar de OpenWeatherMap).

> **Nota:** `.env` no está commiteado. Ver `.env.example` para la plantilla.

## Endpoints

### 1. Geocoding — Ciudad a coordenadas

```
GET /geo/1.0/direct?q={city}[,{country}]&limit={1|5}&appid={appId}
```

| Parámetro | Tipo | Descripción |
|-----------|------|-------------|
| `q` | string | Ciudad, opcionalmente con código de país separado por coma |
| `limit` | number | `1` al buscar el clima, `5` para las sugerencias del buscador |

**Respuesta:**
```json
[{ "name": "Madrid", "lat": 40.4165, "lon": -3.70256, "country": "ES" }]
```

**Validado con:** `GeoSchema` (Zod). Se usa `local_names.es` como nombre si existe.

**Manejo:** Array vacío o HTTP 404 → `notFound: true`. Otros errores → mensaje en español vía `resolveError()` (sin conexión, 401 API key inválida, 429 límite de consultas, 5xx servicio caído).

---

### 2. Clima Actual

```
GET /data/2.5/weather?lat={lat}&lon={lon}&appid={appId}&units=metric&lang=es
```

**Validado con:** `WeatherSchema` (Zod)

```json
{
  "name": "Madrid",
  "dt": 1700000000,
  "timezone": 3600,
  "main": { "temp": 10.0, "feels_like": 7.35, "humidity": 65, "pressure": 1013 },
  "wind": { "speed": 3.5, "deg": 315 },
  "clouds": { "all": 20 },
  "sys": { "country": "ES", "sunrise": 1700000000, "sunset": 1700040000 },
  "weather": [{ "main": "Clear", "description": "cielo despejado", "icon": "01d" }]
}
```

---

### 3. Pronóstico 5 días / 3 horas

```
GET /data/2.5/forecast?lat={lat}&lon={lon}&appid={appId}&units=metric&lang=es
```

**Validado con:** `ForecastSchema` (Zod)

```json
{
  "list": [{
    "dt": 1700000000,
    "dt_txt": "2024-01-15 12:00:00",
    "pop": 0.4,
    "main": { "temp": 10.0, "temp_min": 6.85, "temp_max": 12.85 },
    "weather": [{ "main": "Clouds", "description": "nubes dispersas", "icon": "03d" }]
  }]
}
```

---

### 4. Calidad del Aire

```
GET /data/2.5/air_pollution?lat={lat}&lon={lon}&appid={appId}
```

**Validado con:** `AirPollutionSchema` (Zod)

```json
{ "list": [{ "main": { "aqi": 2 } }] }
```

| AQI | Label |
|-----|-------|
| 1 | Excelente |
| 2 | Buena |
| 3 | Moderada |
| 4 | Mala |
| 5 | Muy mala |

## Transformación de Datos

Las respuestas crudas se transforman en `ProcessedWeather` dentro de `fetchWeatherDetails()`:

| Transformación | Fórmula | Utils |
|---------------|---------|-------|
| Temperatura °C → unidad elegida | El store guarda °C sin redondear; al mostrar: `Math.round(c)` o `Math.round(c × 9/5 + 32)` | `formatTemperature(celsius, unit)` |
| Viento m/s→km/h | `Math.round(speed * 3.6)` | inline |
| Dirección del viento (grados)→`NO`, "noroeste" | sector de 45° más cercano | `getWindDirection()` |
| Probabilidad de lluvia 0–1→% | `Math.round((pop ?? 0) * 100)` | `toPercent()` (store) |
| Icono→escena del fondo | `"10n"` → `{ scene: "rain", isDay: false }` | `getWeatherScene()` |
| Hora Unix→`HH:MM` (hora local de la ciudad) | `new Date((ts + timezone) * 1000)` + getters UTC | `formatTime()` |
| Día Unix→`LUN` (hora local de la ciudad) | `days[date.getUTCDay()]` | `getDayName()` |
| AQI num→label | switch 1-5 | `getAqiLabel()` |

### Pronóstico horario

- Primeros 8 items del array (24h en intervalos de 3h).
- Cada item → `HourlyForecast` con hora, temp, ícono, descripción y `pop` (probabilidad de lluvia, %).

### Pronóstico diario

- Items agrupados por fecha local de la ciudad (`getCityDateKey(dt, timezone)`).
- Se excluye el día actual de la ciudad (no del navegador).
- Se toman los primeros 5 días.
- Para cada día: `temp_min` (mínimo de los `temp_min` del grupo), `temp_max` (máximo de los `temp_max`), `pop` (máxima del día), ícono del item del medio.

### Rango de hoy

`details.tempMin` / `details.tempMax` combinan la observación actual con los tramos del pronóstico que quedan hoy (fecha local de la ciudad), así que reflejan el rango del día y no solo el de la observación.

## Estructura `ProcessedWeather`

```typescript
type ProcessedWeather = {
  name: string;           // Ciudad
  countryCode: string;    // País (ISO)
  lat: number;
  lon: number;
  timezone: number;       // desplazamiento UTC de la ciudad, en segundos
  details: WeatherDetails; // amanecer, atardecer, visibilidad, mín./máx. de hoy
  temp: number;           // °C actual, sin redondear
  feels_like: number;     // °C sensación, sin redondear
  description: string;    // "cielo despejado"
  humidity: number;       // %
  windSpeed: number;      // km/h
  windDeg: number | null; // de dónde sopla, en grados (null si la API no lo da)
  clouds: number;         // %
  pressure: number;       // hPa
  airQuality: AirQuality; // { aqi, label }
  hourly: HourlyForecast[]; // 8 items (24h)
  daily: DailyForecast[];   // hasta 5 días completos
  updatedAt: number;        // ms, momento de la descarga
};
```

## AbortController

Las búsquedas rápidas sucesivas cancelan el request anterior:

```typescript
let activeController: AbortController | null = null;

// En fetchWeather:
if (activeController) activeController.abort();
const controller = new AbortController();
activeController = controller;
```

Si el usuario busca "Madrid" y luego "Tokio" rápidamente, el request de "Madrid" se cancela y solo se muestra "Tokio".

## Errores

| Error | Causa | Mensaje UI |
|-------|-------|------------|
| Ciudad no encontrada | Geocoding: array vacío o HTTP 404 | "Ciudad no encontrada. Intenta de nuevo." |
| API key faltante | `getAppId()` falla | Error throw: "Falta la variable de entorno..." |
| Formato inválido | Zod parse falla | "La respuesta del servidor no tiene un formato válido" |
| Sin conexión | Axios error sin respuesta | "No se pudo conectar con el servicio del clima. Revisa tu conexión a internet." |
| API key inválida | HTTP 401 | "La API key de OpenWeatherMap no es válida o aún no está activa." |
| Límite de consultas | HTTP 429 | "Se alcanzó el límite de consultas a la API. Intenta de nuevo en unos minutos." |
| Servicio caído | HTTP 5xx | "El servicio del clima no está disponible en este momento. Intenta más tarde." |
| Geolocalización denegada | Permiso rechazado | "Permiso de ubicación denegado. Actívalo en tu navegador para usar esta función." |
| Ubicación no disponible | Timeout (10 s) o posición no disponible | "No se pudo determinar tu ubicación. Intenta de nuevo." |
| Geolocalización no soportada | `navigator.geolocation` undefined | "La geolocalización no es soportada por tu navegador." |
| Request cancelado | `AbortController` | Silencioso (no muestra error) |

## Rate Limits (Plan Gratuito)

- **60 llamadas/minuto**.
- Cada búsqueda consume 4 requests (1 geocoding + 3 datos).
- No hay caché implementada — cada búsqueda es fresca.
