# Componentes — SkyCast Weather Dashboard

## Árbol

```
App
├─ Header (marca, buscador y ubicación en escritorio, °C/°F, tema)
├─ Form (búsqueda: hoja inferior en móvil, diálogo en escritorio)
├─ <p role="status"> (oculto, anuncios para lectores de pantalla)
├─ <main> (aria-busy durante la carga)
│  ├─ Skeleton (carga)
│  ├─ Alert (error con clima ya visible)
│  ├─ EmptyState (error sin clima que mostrar)
│  └─ Dashboard (solo layout)
│     ├─ CurrentWeather (tarjeta atmosférica)
│     ├─ Conditions (8 indicadores)
│     ├─ HourlyStrip (24 h)
│     ├─ DailyOutlook (próximos días)
│     └─ Radar (teselas OSM + OpenWeatherMap)
└─ BottomNav (inline, solo móvil)
```

`WeatherIcon` lo comparten CurrentWeather, HourlyStrip y DailyOutlook.

---

## ErrorBoundary

**Archivo:** `src/components/ErrorBoundary/ErrorBoundary.tsx`
**Tipo:** Class component (requerido por React para `getDerivedStateFromError`)

Captura errores de render y muestra UI de fallback (`role="alert"`) con opciones "Recargar página" y "Intentar de nuevo". Registra el error y la pila de componentes en consola con `componentDidCatch`. Estilos en `ErrorBoundary.module.css`. Envuelve toda la app en `main.tsx`.

---

## App.tsx

**Archivo:** `src/App.tsx`

Componente raíz. Orquesta el layout y los estados de la página.

**Efectos:**
1. Aplica el tema: `document.documentElement.dataset.theme = "light" | "dark"`, o lo quita con `"system"`.
2. Al montar llama `loadInitialWeather()`: recarga la última ciudad vista o, la primera vez, Madrid.
3. Atajo de teclado `/` para abrir el buscador (salvo si se está escribiendo).

**Estados de `<main>`:** `Skeleton` mientras carga · `Alert` sobre el dashboard si hay error y clima previo · `EmptyState` si hay error sin clima · `Dashboard`.

**Accesibilidad:**
- Skip-nav link (`<a href="#main-content">`).
- Región `role="status"` oculta visualmente que anuncia "Cargando el clima…" / "Mostrando el clima de …"; `aria-busy` en `<main>` durante la carga.
- `role="alert"` en mensajes de error.

**Lógica de error:**
```typescript
const errorMessage = error || (notFound ? "Ciudad no encontrada. Intenta de nuevo." : null);
```
Si una búsqueda falla, se conserva el clima que ya se mostraba; al cerrar el buscador se descarta el error (ya se mostró dentro) siempre que haya clima previo.

---

## Header

**Archivo:** `src/components/Header/Header.tsx`

Barra superior fija y translúcida.

| Prop | Tipo | Descripción |
|------|------|-------------|
| `onSearchClick` | `() => void` | Abre el buscador |
| `onLocate` | `() => void` | Clima de la ubicación actual |
| `theme` | `ThemePreference` | `"light" \| "dark" \| "system"` |
| `onThemeChange` | `(theme) => void` | Cambia el tema |
| `unit` | `"C" \| "F"` | Unidad activa |
| `onUnitChange` | `(unit) => void` | Cambia la unidad |

**Elementos:** marca SkyCast (enlace al contenido) · en escritorio, campo "Buscar una ciudad…" con la pista `/` y botón de ubicación · controles segmentados °C | °F y Claro | Oscuro | Sistema (`role="group"` con botones `aria-pressed`).

---

## Form

**Archivo:** `src/components/Form/Form.tsx`

Buscador: hoja inferior en móvil y diálogo centrado desde 640 px.

**Props:**

| Prop | Tipo | Descripción |
|------|------|-------------|
| `isOpen` | `boolean` | Visibilidad |
| `onClose` | `() => void` | Cierra modal |
| `fetchWeather` | `(search: SearchType) => Promise<string \| null>` | Función del store; resuelve `null` si tuvo éxito o el mensaje de error |
| `onLocate` | `() => void` | Cierra el buscador y pide el clima de la ubicación actual |

**Estado local:**

| Campo | Tipo | Descripción |
|-------|------|-------------|
| `search` | `SearchType` | `{ city, country }` |
| `alert` | `string` | Mensaje de validación |
| `isSubmitting` | `boolean` | Búsqueda en curso (botón "Buscando…") |
| `activeIndex` | `number` | Sugerencia resaltada con el teclado (-1 = ninguna) |

**Del store (selectores):** `suggestions`, `fetchSuggestions`, `clearSuggestions`, `fetchWeatherForPlace`, `favorites`, `removeFavorite`.

**Orden:** campo de ciudad (con sugerencias debajo, dentro del flujo para que la hoja no las recorte) → "Usar mi ubicación actual" → favoritos → país (opcional) → "Ver el clima".

**Favoritos:** si hay ciudades guardadas, aparecen como chips. Un clic carga esa ciudad; la × la quita de favoritos.

**Sugerencias de ciudad:**
- Mientras se escribe (mín. 2 caracteres, debounce de 350 ms) se consultan hasta 5 ciudades al geocoding.
- Se muestran con estado/región y nombre del país en español (`Intl.DisplayNames`).
- Teclado: ↑/↓ para moverse, Enter para elegir. Ratón: clic.
- Elegir una sugerencia carga el clima directamente por coordenadas (`fetchWeatherForPlace`).
- Patrón combobox ARIA: `role="combobox"`, `aria-expanded`, `aria-controls`, `aria-activedescendant` y lista `role="listbox"`.

**Accesibilidad (WCAG 2.1):**
- `role="dialog"` + `aria-modal="true"` + `aria-labelledby` en el contenedor del modal.
- **Focus trap:** Tab cicla entre primer/último elemento focusable.
- **Escape** cierra el modal.
- **Restaura foco** al elemento que abrió el modal.
- Bloquea scroll del body (`overflow: hidden`).
- Al abrir, foco en el campo de ciudad con la búsqueda anterior seleccionada (escribir la reemplaza).

**Validación:**
- Solo la ciudad es obligatoria; el país es un filtro opcional ("Cualquier país").
- `maxLength={100}` en input de ciudad.
- Botón deshabilitado durante submitting.
- **No cierra el modal si la búsqueda falla** (ciudad no encontrada, red, API key…): muestra el mensaje dentro del modal y permite reintentar.

**Datos de países:** `src/data/countries.ts` (filtro opcional; ~30 países ordenados por nombre en español). Cualquier ciudad del mundo se puede buscar sin elegir país.

---

## Dashboard

**Archivo:** `src/components/Dashboard/Dashboard.tsx`

Solo coloca los paneles en una rejilla con `grid-template-areas`; cada panel tiene su propio componente y CSS Module.

| Ancho | Distribución |
|-------|--------------|
| `< 768px` | Una columna: actual → condiciones → horas → días → radar |
| `768–1099px` | Actual y condiciones a ancho completo (indicadores en 4 columnas); días y radar lado a lado |
| `≥ 1100px` | Actual (1,75 fr) + condiciones (1 fr); horas a ancho completo; radar + días |

**Props:** `weather`, `unit`, `isFavorite`, `onToggleFavorite`, `isRefreshing`, `onRefresh` (las reenvía a los paneles).

---

## CurrentWeather

**Archivo:** `src/components/CurrentWeather/CurrentWeather.tsx`

Tarjeta principal. Su fondo (`data-scene` + `data-daytime`) cambia según el icono de OpenWeatherMap (`getWeatherScene`): despejado, parcial, nubes, lluvia, tormenta, nieve o niebla, de día o de noche. Lluvia y nieve añaden una capa animada; el sol/luna es un halo suave. Todas las animaciones se desactivan con `prefers-reduced-motion`.

- Ciudad (`<h1>`), país en español y fecha local de la ciudad (`formatCityDate`).
- Temperatura grande, icono, descripción, máx./mín. de hoy y "Actualizado a las HH:MM".
- Botones de favorito (`aria-pressed`) y actualizar (el icono gira; el dashboard no se oculta).
- El texto es siempre blanco: cada cielo y un degradado inferior mantienen el contraste.

## Conditions

**Archivo:** `src/components/Conditions/Conditions.tsx`

Ocho indicadores en una lista de definiciones (`<dl>`), cada uno con una lectura breve:

| Indicador | Lectura |
|-----------|---------|
| Sensación térmica | "Se siente más frío / más cálido / Similar a la real" (±2 °C) |
| Humedad | Barra de 0–100 % |
| Viento | km/h, flecha y punto cardinal (`getWindDirection`), "Del noroeste" |
| Calidad del aire | Etiqueta, "n/5" y escala de 5 colores |
| Presión | Baja (< 1009) / Normal / Alta (> 1022 hPa) |
| Visibilidad | Excelente / Buena / Reducida / Muy reducida |
| Nubosidad | Despejado / Parcial / Mayormente nublado / Cubierto |
| Sol | Amanecer y atardecer en hora local de la ciudad |

## HourlyStrip

**Archivo:** `src/components/HourlyStrip/HourlyStrip.tsx`

8 tramos de 3 h. "Ahora" resaltado; probabilidad de lluvia bajo cada hora (solo si ≥ 10 %). Un resumen responde a "¿lloverá?": la hora con más probabilidad si llega al 30 %, o "No se espera lluvia…". En pantallas estrechas se desplaza en horizontal con scroll-snap.

## DailyOutlook

**Archivo:** `src/components/DailyOutlook/DailyOutlook.tsx` · `id="forecast"`

Una fila por día ("Mañana", "Mié"…): icono, probabilidad de lluvia (si ≥ 20 %), mínima, barra de rango y máxima. Todas las barras comparten la escala de la semana para compararlas de un vistazo. Solo incluye días con al menos 4 tramos de 3 h.

## Radar

**Archivo:** `src/components/Radar/Radar.tsx` · `id="radar"` · props `lat`, `lon`, `cityName`

- Cuadrícula de 5×3 teselas de 256 px en Web Mercator, sin librerías de mapas.
- Base de OpenStreetMap: desaturada en tema claro, invertida en oscuro.
- Capa de OpenWeatherMap (`precipitation_new` o `clouds_new`) elegida con un control segmentado "Lluvia | Nubes".
- Zoom 3–10 y atribución obligatoria visible.

## WeatherIcon

**Archivo:** `src/components/WeatherIcon/WeatherIcon.tsx` · props `code`, `size`, `className`, `strokeWidth`

Código de OpenWeatherMap → icono Lucide (sol/luna, nubes, lluvia, tormenta, nieve, niebla). Es decorativo (`aria-hidden`): el texto de la condición siempre está al lado.

---

## Skeleton

**Archivo:** `src/components/Skeleton/Skeleton.tsx`

Bloques con la forma del dashboard (mismas áreas de rejilla) y un brillo que los recorre. Se muestra durante la carga y antes de la primera petición. `aria-hidden`: el anuncio lo hace la región `role="status"`.

## EmptyState

**Archivo:** `src/components/EmptyState/EmptyState.tsx` · props `message`, `onSearch`, `onLocate`

Cuando no hay ningún clima que mostrar (p. ej. falla la primera carga): mensaje y acciones "Buscar una ciudad" y "Usar mi ubicación".

## Alert

**Archivo:** `src/components/Alert/Alert.tsx` · props `children`

Mensaje de error con `role="alert"` y color de error propio (distinto del color de acento).

---

## BottomNav (inline en App.tsx)

Solo en `< 768px`: **Ahora** (`#main-content`), **Pronóstico** (`#forecast`), **Radar** (`#radar`) y **Buscar** (abre el buscador). La geolocalización está en el buscador y, en escritorio, en el header.

---

## Estilos

### Tokens (`src/index.css`)

Cada token define su valor claro y oscuro con `light-dark()`. La página sigue la preferencia del sistema; `<html data-theme="light|dark">` fuerza uno.

| Grupo | Tokens |
|-------|--------|
| Superficies | `--bg`, `--surface` (translúcida), `--surface-solid`, `--surface-muted`, `--surface-hover`, `--border`, `--border-strong` |
| Texto | `--text`, `--text-muted`, `--text-subtle` (todos AA sobre `--surface-solid`) |
| Estado | `--accent`, `--accent-soft`, `--on-accent`, `--danger`, `--danger-soft`, `--rain`, `--star` |
| Datos | `--temp-cold/mild/warm`, `--aqi-1` … `--aqi-5` |
| Forma | `--radius-xl/lg/md/sm/pill`, `--shadow-card`, `--shadow-pop`, `--ease`, `--header-height` |

### Tipografía

- `--font-display`: Hanken Grotesk (títulos, temperaturas y valores).
- `--font-sans`: Geist (interfaz).
- `.tabular`: números de ancho fijo para que horas y temperaturas no "bailen".
- `.srOnly`: texto solo para lectores de pantalla.

### Breakpoints

| Rango | Comportamiento |
|-------|----------------|
| `< 768px` | Una columna, barra inferior, buscador como hoja inferior |
| `≥ 640px` | Buscador como diálogo centrado |
| `≥ 768px` | Header con buscador y botón de ubicación; sin barra inferior |
| `≥ 1100px` | Rejilla de escritorio |
