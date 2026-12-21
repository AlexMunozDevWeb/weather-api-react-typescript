# SkyCast Weather Dashboard — Agent Guide

## Commands

| Command           | What it does                                         |
| ----------------- | ---------------------------------------------------- |
| `npm run dev`     | Vite dev server                                      |
| `npm run build`   | `tsc -b && vite build` (typecheck first, then build) |
| `npm run lint`    | ESLint flat config on all `*.ts,*.tsx`               |
| `npm test`        | Vitest, single run (`src/**/*.test.ts`, Node env)    |
| `npm run test:watch` | Vitest in watch mode                              |
| `npm run preview` | Vite preview of built output (with CSP headers)      |

Requires Node ≥ 20 (Vitest 4). CI (`.github/workflows/ci.yml`) runs lint, tests and build on pushes to `main` and on PRs.

## Stack

- **Build**: Vite 6 + SWC (`@vitejs/plugin-react-swc`)
- **Language**: TypeScript 5.6, strict mode, noUnusedLocals, noUnusedParameters
- **State**: Zustand (`src/store/useWeatherStore.ts`)
- **HTTP**: axios
- **Validation**: Zod (schemas co-located in store file)
- **CSS**: CSS Modules (`.module.css`) + global `src/index.css`. Tailwind was removed (it was installed but never loaded); do not reintroduce it unless requested

## Architecture

- **Entrypoint**: `index.html` → `src/main.tsx` → `App.tsx`
- **Component pattern**: `src/components/ComponentName/ComponentName.tsx` + co-located `ComponentName.module.css`
- **Types**: App types in `src/types/index.ts` (`ProcessedWeather`, `SearchType`, `GeoPlace`…). Raw API types are NOT duplicated there: infer them from the Zod schemas in the store (`z.infer`)
- **Utils**: `src/utils/index.ts` — `formatTemperature(celsius, unit)` (converts to °C/°F and rounds at display time; the store keeps raw unrounded °C from `units=metric&lang=es`), `isSamePlace`, `formatLocalClock`, `formatTime` / `getDayName` / `getCityDateKey` / `formatCityDate` (take the city's `timezone` offset in seconds and read UTC getters), `getAqiLabel`, `getWindDirection`, `getWeatherScene`, `getCountryName`
- **Store pattern**: Zustand store holds ALL state (weather, loading, error, theme, search UI) and API-fetching actions
- **No path aliases** configured in tsconfig

## Environment

- OpenWeatherMap (3 parallel calls: current weather, 5-day/3hr forecast, air pollution)
- Geocoding via `/geo/1.0/direct` → lat/lon → then fetch weather details
- `src/data/countries.ts` is an optional country filter (~30 countries, Spanish names); city search works worldwide without it
- City suggestions: geocoding with `limit=5`, debounced in `Form`, stored in `suggestions` in the store
- Radar map (`src/components/Radar`) uses OpenStreetMap base tiles + OpenWeatherMap tile layers (no map library); keep the attribution visible
- On load, `loadInitialWeather()` reloads the last viewed place (`skycast-last-place`); first visit falls back to `{ city: "Madrid", country: "ES" }`

## CSS Conventions

- Global styles in `src/index.css`: design tokens, reset, `.tabular` (tabular numbers) and `.srOnly`. No other global classes: use CSS Modules and the tokens
- Component-specific styles in CSS Modules
- Light/dark tokens with `light-dark()` on `:root`. Theme preference `"light" | "dark" | "system"` (store `theme`); App sets `document.documentElement.dataset.theme` (removed for `"system"`). Use tokens (`--text`, `--surface`, `--accent`…), never hard-coded colors, except inside `CurrentWeather`, whose sky palette is the same in both themes
- Dashboard is layout only (`grid-template-areas`); each panel is its own component. `Skeleton.module.css` mirrors the same grid areas: change both together
- Persisted in localStorage (best-effort, Zod-validated on read): `skycast-theme`, `skycast-unit` (°C/°F), `skycast-last-place`, `skycast-favorites` (max 10)

## Notable Conventions

- **Mixed exports**: Some components use `export default`, others `export const` + `export default` (e.g., `Header.tsx` does both). Prefer what each file already uses.
- **UI language**: Spanish (labels, errors, form text)
- **Icons**: lucide-react
- **Fonts**: Google Fonts (Hanken Grotesk for display, Geist for UI) loaded in `index.html`
- **Geolocation**: "Usar mi ubicación" in the search modal, the desktop header and the empty state call `fetchWeatherByLocation`
- **Hidden text**: `.srOnly` is absolutely positioned; inside a horizontal scroller, give the scroller `position: relative` or it widens the page on mobile

## Gotchas

- `.env` IS in `.gitignore` (only `.env.example` is tracked). Contains a real API key locally — do not commit secrets.
- Tests mock `axios.get`, stub `VITE_API_KEY_WEATHER_APP` with `vi.stubEnv`, fake only `Date`, and install an in-memory `localStorage` via `vi.hoisted` before importing the store. No React component tests (no Testing Library).
- `vite preview` sends a Content-Security-Policy (`contentSecurityPolicy` in `vite.config.ts`). If you add an external origin (API, tiles, fonts…), add it there and in `docs/deployment.md`. `vite dev` has no CSP (hot reload needs inline scripts).
- `npm audit` still reports Zod 3 (fixed only in Zod 4, a major upgrade not done yet).
- Extra docs live in `docs/` (architecture, api, components, deployment).

## Agent Rules

- Preserve the existing architecture.
- Do not introduce new libraries unless requested.
- Do not replace Zustand with another state manager.
- Respect the current component folder structure.
- Keep all UI text in Spanish.
- Maintain strict TypeScript compatibility.
- Run `npm run lint`, `npm test` and `npm run build` before considering a task complete.
