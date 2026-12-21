# Arquitectura Técnica — SkyCast Weather Dashboard

## Visión General

SkyCast es una SPA (Single Page Application) construida con React 18 + TypeScript que consume la API de OpenWeatherMap para mostrar datos meteorológicos en tiempo real. Utiliza un store centralizado con Zustand, validación de respuestas con Zod y temas claro/oscuro (o los del sistema) definidos con CSS Custom Properties y `light-dark()`.

## Diagrama de Componentes

```
index.html
  └─ main.tsx
       └─ ErrorBoundary
            └─ App.tsx
                 ├─ <a> SkipNav          (accesibilidad, oculto visualmente)
                 ├─ Header               (buscador, ubicación, °C/°F y tema)
                 ├─ Form                 (buscador con focus trap, sugerencias y ubicación)
                 ├─ <p role="status">    (anuncios para lectores de pantalla)
                 ├─ <main>               (aria-busy durante la carga)
                 │    ├─ Skeleton        (estado de carga)
                 │    ├─ Alert / EmptyState (errores)
                 │    └─ Dashboard       (rejilla responsive)
                 │         ├─ CurrentWeather  (fondo según el clima)
                 │         ├─ Conditions      (8 indicadores)
                 │         ├─ HourlyStrip     (24h)
                 │         ├─ DailyOutlook    (próximos días)
                 │         └─ Radar           (teselas OSM + OpenWeatherMap)
                 └─ BottomNav            (móvil, solo < 768px)
```

## Flujo de Datos

```
┌──────────────┐     ┌────────────────────┐     ┌──────────────────┐
│  User Input  │────▶│  useWeatherStore   │────▶│  OpenWeatherMap  │
│ (Form/Header)│     │  (Zustand)         │     │  API (REST)      │
└──────────────┘     └────────────────────┘     └──────────────────┘
                             │                         │
                     AbortController            3 requests en paralelo
                     cancela anteriores               │
                             │                         ▼
                             │               Zod safeParse()
                             │                         │
                             ▼                         ▼
                     ┌────────────────────┐
                     │  ProcessedWeather  │
                     └────────────────────┘
                             │
                             ▼
                     ┌────────────────────┐
                     │  Dashboard UI      │
                     │  (rejilla)         │
                     └────────────────────┘
```

### Búsqueda por ciudad

1. Usuario abre el modal `Form`.
2. Escribe la ciudad (país opcional). El store sugiere hasta 5 ciudades (`fetchSuggestions`).
3. Si elige una sugerencia, `Form` llama `fetchWeatherForPlace(place)` (sin geocoding, salta al paso 6). Si envía el formulario, llama `fetchWeather(search)`.
4. Store cancela request anterior si existe (`AbortController`).
5. Geocoding (`/geo/1.0/direct`) → lat/lon.
6. 3 requests en paralelo con `Promise.all`:
   - `/data/2.5/weather` → clima actual
   - `/data/2.5/forecast` → pronóstico 5 días/3h
   - `/data/2.5/air_pollution` → calidad del aire
7. Cada respuesta se valida con Zod (`safeParse`).
8. Datos crudos se transforman en `ProcessedWeather`.
9. Store actualiza estado → Dashboard re-renderiza.
10. La acción resuelve `null` si tuvo éxito (el modal se cierra) o el mensaje de error (el modal lo muestra y sigue abierto).

### Geolocalización

1. Usuario pulsa "Usar mi ubicación" (buscador, header o estado vacío).
2. `navigator.geolocation.getCurrentPosition()` solicita permiso.
3. **Solo después del permiso** se activa `loading: true`.
4. Con coordenadas, `fetchWeatherDetails(lat, lon)` ejecuta el mismo pipeline.

## Estructura de Directorios

```
weather-api-react-typescript/
├── public/
│   └── favicon.svg
├── src/
│   ├── components/
│   │   ├── Alert/
│   │   │   ├── Alert.tsx
│   │   │   └── Alert.module.css
│   │   ├── Dashboard/
│   │   │   ├── Dashboard.tsx
│   │   │   └── Dashboard.module.css
│   │   ├── ErrorBoundary/
│   │   │   ├── ErrorBoundary.tsx
│   │   │   └── ErrorBoundary.module.css
│   │   ├── Form/
│   │   │   ├── Form.tsx
│   │   │   └── Form.module.css
│   │   ├── Header/
│   │   │   ├── Header.tsx
│   │   │   └── Header.module.css
│   │   ├── Radar/
│   │   │   ├── Radar.tsx
│   │   │   └── Radar.module.css
│   │   ├── Conditions/, CurrentWeather/, DailyOutlook/, EmptyState/,
│   │   │   HourlyStrip/, Skeleton/, WeatherIcon/   (mismo patrón: .tsx + .module.css)
│   ├── data/
│   │   └── countries.ts
│   ├── store/
│   │   └── useWeatherStore.ts
│   ├── types/
│   │   └── index.ts
│   ├── utils/
│   │   └── index.ts
│   ├── App.tsx
│   ├── App.module.css
│   ├── index.css
│   ├── main.tsx
│   └── vite-env.d.ts
├── docs/
├── scripts/
├── .env                  (no commiteado — ver .gitignore)
├── .env.example
├── eslint.config.js
├── index.html
├── package.json
├── tsconfig.json
├── tsconfig.app.json
├── tsconfig.node.json
└── vite.config.ts
```

## Sistema de Temas

Tokens en `src/index.css`; cada color define su valor claro y oscuro con `light-dark()` (ver `docs/components.md`).

| Preferencia | Efecto |
|-------------|--------|
| `system` (por defecto) | Sin atributo: `color-scheme: light dark` sigue `prefers-color-scheme` |
| `light` / `dark` | `<html data-theme="…">` fuerza `color-scheme` |

- Lo aplica `App` en `document.documentElement.dataset.theme`.
- Se persiste en `localStorage` key `skycast-theme`; los valores antiguos (`crimson`/`elite`) pasan a `system`.
- La tarjeta `CurrentWeather` tiene su propia paleta (cielos según el clima), igual en ambos temas.

## Persistencia (localStorage)

| Clave | Contenido |
|-------|-----------|
| `skycast-theme` | `"light"`, `"dark"` o `"system"` |
| `skycast-unit` | `"C"` o `"F"` |
| `skycast-last-place` | Última ciudad mostrada (`GeoPlace` en JSON) |
| `skycast-favorites` | Hasta 10 ciudades favoritas (`GeoPlace[]` en JSON) |

Los valores JSON se validan con Zod al leerlos: una entrada corrupta se ignora. Si `localStorage` está deshabilitado, la app funciona igual pero no recuerda nada.
- El toggle está en `Header`, gestionado por `useWeatherStore`.

## Seguridad

| Medida | Implementación |
|--------|---------------|
| API key validation | `getAppId()` lanza error claro si falta `VITE_API_KEY_WEATHER_APP` |
| Security headers | `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy` en `vite.config.ts`; Content-Security-Policy en preview (ver `docs/deployment.md`) |
| .gitignore | `.env` y `.env.*` excluidos (excepto `.env.example`) |
| AbortController | Cancela requests duplicados al buscar consecutivamente |
| Error Boundary | Captura errores de render, muestra UI de fallback |
| Focus trap | Modal Form atrapa foco con Tab y cierra con Escape |
| Skip-nav | Link oculto para usuarios de teclado |
| Región de estado | Región `role="status"` oculta visualmente que anuncia "Cargando el clima…" / "Mostrando el clima de …"; `aria-busy` en `<main>` durante la carga |
| Sin console.error | Eliminados de producción |

## TypeScript Configuration

```json
{
  "strict": true,
  "noUnusedLocals": true,
  "noUnusedParameters": true,
  "noFallthroughCasesInSwitch": true,
  "target": "ES2020",
  "jsx": "react-jsx",
  "moduleResolution": "Bundler"
}
```

## Dependencias

| Paquete | Versión | Uso |
|---------|---------|-----|
| `react` / `react-dom` | 18.3.1 | UI library |
| `zustand` | 5.1.0 | State management |
| `axios` | 1.22.0 | HTTP client |
| `zod` | 3.25.76 | Schema validation |
| `lucide-react` | 1.94.0 | Iconografía |
| `vite` | 6.4.6 | Build tool |
| `typescript` | 5.6.3 | Type checking |
| `@vitejs/plugin-react-swc` | 3.11.0 | SWC compiler |
| `vitest` | 4.1.12 | Tests unitarios (dev) |

## Convenciones

- **UI en español** — todo texto visible en español.
- **PascalCase** para archivos de componentes, **camelCase** para utilities.
- **CSS Modules** para estilos de componentes; utilidades tipográficas globales en `src/index.css`.
- **Sin path aliases** — todas las importaciones son relativas.
- **Zod schemas** con tipos inferidos (`z.infer`) — la fuente de verdad para tipos raw de API.
