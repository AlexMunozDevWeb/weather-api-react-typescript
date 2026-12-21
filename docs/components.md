# Componentes — SkyCast Weather Dashboard

## Árbol

```
App
├─ Header
├─ Form (modal overlay, focus trap, sugerencias de ciudad)
├─ <p role="status"> (oculto, anuncios para lectores de pantalla)
├─ <main> (aria-busy durante la carga)
│  ├─ Spinner
│  ├─ Alert
│  └─ Dashboard (bento grid)
│     ├─ Hero Card (inline)
│     ├─ Metrics Card (inline)
│     ├─ Detailed Metrics (inline, se despliega desde Metrics Card)
│     ├─ Hourly Forecast (inline)
│     ├─ Radar (componente, teselas OSM + OpenWeatherMap)
│     └─ Daily Outlook (inline)
├─ BottomNav (inline, solo móvil)
└─ FAB Button (inline)
```

---

## ErrorBoundary

**Archivo:** `src/components/ErrorBoundary/ErrorBoundary.tsx`
**Tipo:** Class component (requerido por React para `getDerivedStateFromError`)

Captura errores de render y muestra UI de fallback (`role="alert"`) con opciones "Recargar página" y "Intentar de nuevo". Registra el error y la pila de componentes en consola con `componentDidCatch`. Estilos en `ErrorBoundary.module.css`. Envuelve toda la app en `main.tsx`.

---

## App.tsx

**Archivo:** `src/App.tsx`

Componente raíz. Orquesta layout general.

**Efectos:**
1. Sincroniza `document.body.className` con el tema activo.
2. Al montar llama `loadInitialWeather()`: recarga la última ciudad vista o, la primera vez, Madrid.

**Accesibilidad:**
- Skip-nav link (`<a href="#main-content">`).
- Región `role="status"` oculta visualmente que anuncia "Cargando el clima…" / "Mostrando el clima de …"; `aria-busy` en `<main>` durante la carga.
- `role="alert"` en mensajes de error (lo aporta el componente `Alert`).
- `aria-label` en la navegación.

**Lógica de error:**
```typescript
const errorMessage = error || (notFound ? "Ciudad no encontrada. Intenta de nuevo." : null);
```
Separa el caso "ciudad no encontrada" de errores de red. Si una búsqueda falla, se conserva el clima que ya se mostraba; al cerrar el modal de búsqueda se descarta el error (ya se mostró dentro del modal) siempre que haya clima previo.

---

## Header

**Archivo:** `src/components/Header/Header.tsx`

Barra de navegación superior fija con glassmorphism (`backdrop-filter: blur`).

**Props:**

| Prop | Tipo | Descripción |
|------|------|-------------|
| `onSearchClick` | `() => void` | Abre modal de búsqueda |
| `activeTheme` | `"crimson" \| "elite"` | Tema activo |
| `onToggleTheme` | `() => void` | Alterna tema |
| `unit` | `"C" \| "F"` | Unidad de temperatura activa |
| `onToggleUnit` | `() => void` | Alterna °C / °F |

**Elementos:**
- Botón búsqueda (`Search` icon)
- Logo "SKYCAST"
- Links PRONÓSTICO/RADAR (ocultos en móvil)
- Botón °C / °F (`aria-label` describe la unidad actual y la siguiente)
- Toggle de tema con icono contextual (`Flame` / `Compass`) y etiqueta CARMESÍ / AZUL ÉLITE

---

## Form

**Archivo:** `src/components/Form/Form.tsx`

Modal overlay para búsqueda de ciudad.

**Props:**

| Prop | Tipo | Descripción |
|------|------|-------------|
| `isOpen` | `boolean` | Visibilidad |
| `onClose` | `() => void` | Cierra modal |
| `fetchWeather` | `(search: SearchType) => Promise<string \| null>` | Función del store; resuelve `null` si tuvo éxito o el mensaje de error |

**Estado local:**

| Campo | Tipo | Descripción |
|-------|------|-------------|
| `search` | `SearchType` | `{ city, country }` |
| `alert` | `string` | Mensaje de validación |
| `isSubmitting` | `boolean` | Spinner de carga del botón |
| `activeIndex` | `number` | Sugerencia resaltada con el teclado (-1 = ninguna) |

**Del store (selectores):** `suggestions`, `fetchSuggestions`, `clearSuggestions`, `fetchWeatherForPlace`, `favorites`, `removeFavorite`.

**Favoritos:** si hay ciudades guardadas, aparecen como botones sobre el campo de ciudad. Un clic carga esa ciudad; la × la quita de favoritos.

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
- Auto-focus al input de ciudad al abrir.

**Validación:**
- Solo la ciudad es obligatoria; el país es un filtro opcional ("Cualquier país").
- `maxLength={100}` en input de ciudad.
- Botón deshabilitado durante submitting.
- **No cierra el modal si la búsqueda falla** (ciudad no encontrada, red, API key…): muestra el mensaje dentro del modal y permite reintentar.

**Datos de países:** `src/data/countries.ts` (filtro opcional; ~30 países ordenados por nombre en español). Cualquier ciudad del mundo se puede buscar sin elegir país.

---

## Dashboard

**Archivo:** `src/components/Dashboard/Dashboard.tsx`

Panel principal con layout bento grid. 5 secciones renderizadas inline.

**Props:**

| Prop | Tipo | Descripción |
|------|------|-------------|
| `weather` | `ProcessedWeather` | Datos a renderizar |
| `unit` | `"C" \| "F"` | Todas las temperaturas se muestran con `formatTemperature(c, unit)` |
| `isFavorite` | `boolean` | Si la ciudad mostrada está en favoritos |
| `onToggleFavorite` | `() => void` | Añade o quita la ciudad de favoritos |
| `isRefreshing` | `boolean` | Actualización manual en curso |
| `onRefresh` | `() => void` | Vuelve a descargar el clima de la ciudad actual |

### Secciones

#### 1. Hero Card
- Ciudad, país, descripción, temp actual, sensación térmica, ícono.
- Botón de favorito (estrella, `aria-pressed`), botón de actualizar y "Actualizado HH:MM" (hora local del usuario).
- Al actualizar, el dashboard sigue visible (no pasa por el spinner) y el icono gira.
- Acento de color 4px con glow.
- Grid: `span 8` desktop / `span 12` móvil.

#### 2. Metrics Card
- Calidad del aire (pulsante coloreado por AQI), Humedad, Viento, Presión.
- Botón "MÉTRICAS DETALLADAS" (`aria-expanded`) que despliega la sección 2b.
- Grid: `span 4` desktop / `span 12` móvil.

#### 2b. Métricas detalladas
- Amanecer, atardecer (hora local de la ciudad), visibilidad, nubosidad y mín./máx. de la observación actual.
- Lista de definiciones (`<dl>`) en una tarjeta de ancho completo.
- Grid: `span 12`.

#### 3. Hourly Forecast
- Timeline horizontal scrolleable, 8 items (24h). Primer item: "AHORA".
- Grid: `span 12`.

#### 4. Radar
- Componente propio: `src/components/Radar/Radar.tsx` (props `lat`, `lon`, `cityName`).
- Mapa real centrado en la ciudad: cuadrícula de 5×3 teselas de 256 px en proyección Web Mercator, sin librerías de mapas.
- Mapa base: teselas de OpenStreetMap, oscurecidas con un filtro CSS para encajar en ambos temas.
- Capa meteorológica de OpenWeatherMap (`precipitation_new` o `clouds_new`) con la misma API key.
- Controles: zoom (3–10) y cambio de capa precipitación ↔ nubes.
- Muestra la atribución obligatoria de OpenStreetMap y OpenWeather.
- Grid: `span 6` desktop / `span 12` móvil.

#### 5. Daily Outlook
- Lista vertical: día, ícono, temp_max, temp_min.
- Solo incluye días con al menos 4 tramos de 3 h (medio día) de datos; el título muestra el número real de días ("PRÓXIMOS N DÍAS").
- Grid: `span 6` desktop / `span 12` móvil.

**Funciones auxiliares (fuera del componente):**
- `getWeatherIcon(iconCode, size)` — mapea códigos OpenWeatherMap a iconos Lucide.
- `getAqiClass(aqi, styles)` — retorna clase CSS según valor AQI.

---

## Spinner

**Archivo:** `src/components/Spinner/Spinner.tsx`

Indicador de carga con doble anillo animado. Texto: "Actualizando atmósfera...".

---

## Alert

**Archivo:** `src/components/Alert/Alert.tsx`

Mensaje de error con ícono `AlertCircle` y `role="alert"`.

**Props:** `children: ReactNode`.

---

## BottomNav (inline en App.tsx)

Navegación inferior fija, solo visible en `< 768px`.

- **Pronóstico** → `#forecast`
- **Radar** → `#radar`
- **Buscar** → abre modal

## FAB Button (inline en App.tsx)

Floating Action Button para geolocalización. Visible siempre.

---

## Estilos

### CSS Custom Properties (`src/index.css`)

| Variable | Crimson | Elite |
|----------|---------|-------|
| `--primary` | `#e11d48` | `#00a3ff` |
| `--bg-app` | `#121414` | `#101223` |
| `--surface` | `#171717` | `#181a2c` |
| `--on-surface` | `#e3e2e2` | `#e0e0fa` |
| `--rounded-card` | `0px` | `24px` |
| `--rounded-element` | `0px` | `12px` |

### Clases Tipográficas

| Clase | Fuente | Uso |
|-------|--------|-----|
| `.font-headline` | Hanken Grotesk 600 | Títulos |
| `.font-display` | Hanken Grotesk 700 | Display grande |
| `.font-label-caps` | JetBrains Mono 500 | Labels uppercase |
| `.font-code` | JetBrains Mono | Código |

### Breakpoints

| Rango | Comportamiento |
|-------|----------------|
| `< 768px` | Layout apilado, bottom nav visible, nav horizontal oculta |
| `≥ 768px` | Bento grid, bottom nav oculto, nav horizontal visible |
