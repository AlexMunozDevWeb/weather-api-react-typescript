# Guía de Despliegue — SkyCast Weather Dashboard

## Requisitos

- **Node.js** ≥ 20 (lo exige Vitest 4)
- **npm** ≥ 10
- API key de [OpenWeatherMap](https://home.openweathermap.org/api_keys)

## Variables de Entorno

Archivo: `.env` en la raíz del proyecto.

```env
VITE_API_KEY_WEATHER_APP=tu_api_key_aqui
```

**Importante:**
- El prefijo `VITE_` es **obligatorio** para que Vite exponga la variable al cliente.
- Sin el prefijo, `import.meta.env.API_KEY_WEATHER_APP` será `undefined`.
- El archivo `.env` está excluido de git via `.gitignore`.
- Ver `.env.example` para la plantilla.

## Scripts

| Comando | Descripción |
|---------|-------------|
| `npm run dev` | Servidor de desarrollo Vite (hot reload) |
| `npm run build` | `tsc -b && vite build` (typecheck + build producción) |
| `npm run lint` | ESLint en todos los archivos `.ts` y `.tsx` |
| `npm test` | Tests unitarios con Vitest (`src/**/*.test.ts`) |
| `npm run test:watch` | Vitest en modo observación |
| `npm run preview` | Sirve la build de producción localmente |

## Build de Producción

```bash
npm run build
```

1. `tsc -b` — verifica tipos TypeScript (falla si hay errores).
2. `vite build` — genera bundle optimizado en `dist/`.

**Output:**
```
dist/
├── index.html
└── assets/
    ├── index-[hash].js    # Bundle principal
    ├── index-[hash].css   # Estilos
    └── vendor-[hash].js   # Dependencias
```

## Integración continua

`.github/workflows/ci.yml` se ejecuta en cada push a `main` y en cada pull request, con Node 22:

1. `npm ci`
2. `npm run lint`
3. `npm test`
4. `npm run build` (incluye el chequeo de tipos)

No necesita secretos: la API key solo se usa en el navegador.

## Security Headers

Configurados en `vite.config.ts`:

| Header | Valor | Dónde |
|--------|-------|-------|
| `X-Content-Type-Options` | `nosniff` | dev y preview |
| `X-Frame-Options` | `DENY` | dev y preview |
| `Referrer-Policy` | `strict-origin-when-cross-origin` | dev y preview |
| `Permissions-Policy` | `geolocation=(self), camera=(), microphone=()` | dev y preview |
| `Content-Security-Policy` | ver abajo | solo preview |

- Se quitó `X-XSS-Protection`: está obsoleto y la CSP lo sustituye.
- Se quitó `Strict-Transport-Security` de preview: no tiene efecto en `http://localhost`. Debe configurarse en el hosting (Netlify y Vercel ya sirven HSTS por HTTPS).
- La CSP no se aplica en `vite dev` porque la recarga en caliente inyecta scripts inline.

### Content-Security-Policy

Solo permite los orígenes que usa la app (API y teselas de OpenWeatherMap, teselas de OpenStreetMap y Google Fonts):

```
default-src 'self'; script-src 'self'; style-src 'self' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data: https://tile.openstreetmap.org https://tile.openweathermap.org; connect-src 'self' https://api.openweathermap.org; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'
```

Para producción hay que configurarla en el hosting. Si se añade un origen externo nuevo, hay que añadirlo aquí y en `contentSecurityPolicy` de `vite.config.ts`.

**Netlify** (`netlify.toml` en la raíz):

```toml
[[headers]]
  for = "/*"
  [headers.values]
    Content-Security-Policy = "default-src 'self'; script-src 'self'; style-src 'self' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data: https://tile.openstreetmap.org https://tile.openweathermap.org; connect-src 'self' https://api.openweathermap.org; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'"
    X-Content-Type-Options = "nosniff"
    X-Frame-Options = "DENY"
    Referrer-Policy = "strict-origin-when-cross-origin"
    Permissions-Policy = "geolocation=(self), camera=(), microphone=()"
```

**Vercel** (`vercel.json`): mismo contenido en `"headers": [{ "source": "/(.*)", "headers": [{ "key": "...", "value": "..." }] }]`.

## Despliegue en Netlify

1. Conectar repositorio GitHub a Netlify.
2. Build settings:
   - **Build command:** `npm run build`
   - **Publish directory:** `dist`
3. Variable de entorno en el panel: `VITE_API_KEY_WEATHER_APP`

Desplegado en: https://weather-react-tscript.netlify.app/

## Despliegue en Vercel

1. Importar repositorio.
2. Framework: **Vite** (detectado automáticamente).
3. Build: `npm run build`, Output: `dist`.
4. Variable de entorno en Settings → Environment Variables.

## Despliegue Estático

```bash
npm run build
# Subir dist/ a cualquier hosting estático
```

## Accesibilidad (WCAG 2.1)

| Característica | Implementación |
|---------------|---------------|
| Skip navigation | `<a href="#main-content">` oculto, visible al focus |
| Focus trap en modal | Tab cicla, Escape cierra, foco restaurado |
| role="status" | Región oculta que anuncia carga y ciudad mostrada; `aria-busy` en `<main>` |
| role="alert" | Mensajes de error |
| role="dialog" | Modal de búsqueda con aria-modal |
| lang="es" | `index.html` (<html lang="es">) |
| Labels | Todos los inputs tienen `<label>` asociado |

## Notas de Seguridad

- **Nunca** commitear `.env` con API keys reales.
- La API key está en el bundle de producción (SPA client-side).
- OpenWeatherMap no soporta restricción de dominio en plan gratuito.
- Se recomienda un proxy backend para proteger la key en producción: una función serverless (Netlify Functions, Vercel Functions…) que reciba la petición del navegador, añada `appid` desde una variable de entorno del servidor (sin prefijo `VITE_`) y reenvíe a OpenWeatherMap. Las teselas del radar también llevan la key en la URL, así que el proxy debería cubrirlas.
- `localStorage` solo guarda preferencias y ciudades (`skycast-theme`, `skycast-unit`, `skycast-last-place`, `skycast-favorites`), no datos sensibles.

## TypeScript

```json
{
  "strict": true,
  "noUnusedLocals": true,
  "noUnusedParameters": true,
  "noFallthroughCasesInSwitch": true
}
```

El build falla si `tsc` encuentra errores. Ejecutar `npx tsc -b --noEmit` para diagnóstico.

## ESLint

Flat config en `eslint.config.js`:
- `@eslint/js` recommended
- `typescript-eslint` recommended
- `react-hooks` rules
- `react-refresh/only-export-components` (warn)

```bash
npm run lint
```

## Troubleshooting

| Problema | Solución |
|----------|----------|
| "Falta la variable de entorno VITE_API_KEY_WEATHER_APP" | Crear `.env` con `VITE_API_KEY_WEATHER_APP=tu_key` |
| Build falla tipos | `npx tsc -b --noEmit` para ver errores |
| API 401 Unauthorized | Verificar API key válida y activa |
| Tema, unidad o favoritos no persisten | Verificar que `localStorage` esté habilitado (navegación privada puede bloquearlo) y las claves `skycast-*` |
| Mapa del radar vacío o gris | Revisar en la pestaña Network que las teselas de `tile.openstreetmap.org` y `tile.openweathermap.org` respondan 200 (una CSP o un bloqueador puede impedirlo) |
