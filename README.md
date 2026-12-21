# SkyCast Weather Dashboard

Aplicación web de clima construida con React, TypeScript y Vite que muestra información meteorológica en tiempo real utilizando la API de OpenWeatherMap. La interfaz presenta un diseño tipo dashboard con tarjetas visuales, animaciones y métricas de clima en un estilo moderno y responsivo.

https://weather-react-tscript.netlify.app/

<img width="1586" height="1220" alt="image" src="https://github.com/user-attachments/assets/236d9851-7282-46e2-89f2-1e54774c51f6" />

## Características principales

- Búsqueda de clima por ciudad, con sugerencias mientras se escribe y filtro de país opcional.
- Recuerda la última ciudad consultada; la primera vez carga Madrid, España.
- Ciudades favoritas con acceso rápido desde el buscador.
- Cambio de unidad entre °C y °F (se recuerda entre visitas).
- Botón para actualizar el clima y hora de la última actualización.
- Tarjeta principal cuyo fondo cambia según el clima y la hora (despejado, nubes, lluvia, tormenta, nieve, niebla; día o noche).
- Clima actual con máx./mín. de hoy y ocho indicadores con su lectura: sensación térmica, humedad, viento con dirección, calidad del aire, presión, visibilidad, nubosidad, amanecer y atardecer.
- Pronóstico horario de las próximas 24 horas con probabilidad de lluvia y un resumen ("¿lloverá?").
- Pronóstico por días con barras de rango de temperatura en una escala común y probabilidad de lluvia.
- Mapa real de precipitación o nubes (OpenWeatherMap sobre OpenStreetMap) con zoom.
- Integración con geolocalización del navegador para consultar el clima de la ubicación actual.
- Navegación inferior en móvil y atajo de teclado `/` para buscar.
- Tema claro, oscuro o el del sistema (se recuerda entre visitas).
- Esqueleto de carga con la forma del dashboard y estados de error con acciones para seguir.
- Diseño responsivo con estilos en CSS Modules.
- Accesibilidad WCAG 2.1: focus trap en modales, skip-navigation, región de estado para lectores de pantalla, roles ARIA.
- Error Boundary para capturar errores de render sin pantalla blanca.
- Cancelación de requests duplicados con AbortController.

## Tecnologías utilizadas

- React 18
- TypeScript 5.6
- Vite 6
- Zustand para la gestión de estado
- Axios para peticiones HTTP
- Zod para validación de respuestas
- CSS Modules
- Lucide React para iconografía
- Vitest para tests unitarios

## Requisitos previos

- Node.js 20 o superior
- npm 10 o superior
- Una clave API de OpenWeatherMap

## Inicialización del proyecto

1. Clona el repositorio:

   ```bash
   git clone <url-del-repositorio>
   cd weather-api-react-typescript
   ```

2. Instala las dependencias:

   ```bash
   npm install
   ```

3. Crea un archivo de entorno en la raíz del proyecto a partir de la plantilla incluida:

   ```bash
   cp .env.example .env
   ```

   Edita `.env` y agrega tu clave API:

   ```env
   VITE_API_KEY_WEATHER_APP=tu_clave_api_aqui
   ```

   > **Nota:** El prefijo `VITE_` es obligatorio. Sin él, la variable no estará disponible en el código del cliente.

4. Inicia el servidor de desarrollo:

   ```bash
   npm run dev
   ```

   La aplicación quedará disponible en la URL que indique Vite, normalmente `http://localhost:5173`.

## Scripts disponibles

- `npm run dev` Inicia el entorno de desarrollo.
- `npm run build` Compila la aplicación para producción (`tsc -b` + `vite build`, incluye el chequeo de tipos).
- `npm run lint` Ejecuta ESLint sobre el proyecto.
- `npm test` Ejecuta los tests unitarios con Vitest (`npm run test:watch` para modo observación).
- `npm run preview` Sirve la build generada localmente.
- `npm run opencode` Lanza la CLI de opencode cargando las variables de `.env` (requiere `opencode` instalado; `STITCH_API_KEY` es opcional y solo se usa para el MCP de Stitch).

## Estructura del proyecto

- `src/App.tsx` Componente raíz: skip-nav, header, modal de búsqueda, contenido principal y navegación inferior.
- `src/components` Contiene los componentes de UI como el formulario, dashboard, header, alertas, spinner y ErrorBoundary.
- `src/store` Gestiona el estado global con Zustand y las peticiones a la API.
- `src/types` Define los tipos TypeScript usados por la app.
- `src/utils` Incluye utilidades para formateo de temperatura, tiempo y etiquetas de calidad del aire.
- `src/data` Contiene datos auxiliares como la lista de países.
- `scripts` Script auxiliar para lanzar opencode con el entorno cargado.
- `docs` Documentación adicional del proyecto (ver abajo).

## Documentación

Archivos en `docs/`:

- `docs/architecture.md` Arquitectura técnica y árbol de componentes.
- `docs/api.md` Integración con los endpoints de OpenWeatherMap.
- `docs/components.md` Detalle de cada componente.
- `docs/deployment.md` Guía de despliegue.

También existe `AGENTS.md` con convenciones y reglas para agentes de código.

## Integración con la API

La aplicación consume los siguientes endpoints de OpenWeatherMap:

- Geocodificación para convertir nombres de ciudades en coordenadas.
- Clima actual por coordenadas.
- Pronóstico de 5 días por coordenadas.
- Calidad del aire por coordenadas.

## Notas importantes

- El archivo `.env` no debe compartirse públicamente porque contiene credenciales sensibles. Ya está excluido del repositorio en `.gitignore` (solo se versiona `.env.example`).
- La app usa almacenamiento local para recordar el tema seleccionado entre sesiones.
- Si la API no responde o la ciudad no existe, se muestran mensajes de advertencia en la interfaz.

## Fuentes y recursos

- Google Fonts: Hanken Grotesk y Geist
- CSS Modules: https://github.com/css-modules/css-modules
- OpenWeatherMap: https://openweathermap.org/
- Vite env variables: https://vite.dev/guide/env-and-mode
