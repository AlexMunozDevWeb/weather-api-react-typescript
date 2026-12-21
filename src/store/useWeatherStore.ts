import { create } from "zustand";
import axios from "axios";
import { z } from "zod";
import type {
  SearchType,
  ProcessedWeather,
  GeoPlace,
  TemperatureUnit,
  ThemePreference,
} from "../types";
import {
  formatTime,
  isSamePlace,
  getDayName,
  getAqiLabel,
  getCityDateKey,
} from "../utils";

// Zod validation schemas — TS types inferred from these
const GeoSchema = z.array(
  z.object({
    name: z.string(),
    lat: z.number(),
    lon: z.number(),
    country: z.string(),
    state: z.string().optional(),
    local_names: z.record(z.string()).optional(),
  })
);

const WeatherSchema = z.object({
  name: z.string(),
  dt: z.number(),
  timezone: z.number(), // desplazamiento respecto a UTC, en segundos
  visibility: z.number().optional(), // metros, máx. 10000
  main: z.object({
    temp: z.number(),
    feels_like: z.number(),
    temp_min: z.number(),
    temp_max: z.number(),
    pressure: z.number(),
    humidity: z.number(),
  }),
  wind: z.object({
    speed: z.number(),
    deg: z.number().optional(), // dirección de la que sopla, en grados
  }),
  clouds: z.object({
    all: z.number(),
  }),
  sys: z.object({
    country: z.string(),
    sunrise: z.number(),
    sunset: z.number(),
  }),
  weather: z.array(
    z.object({
      main: z.string(),
      description: z.string(),
      icon: z.string(),
    })
  ),
});

const ForecastItemSchema = z.object({
  dt: z.number(),
  dt_txt: z.string(),
  pop: z.number().optional(), // probabilidad de precipitación, 0–1
  main: z.object({
    temp: z.number(),
    temp_min: z.number(),
    temp_max: z.number(),
  }),
  weather: z.array(
    z.object({
      main: z.string(),
      description: z.string(),
      icon: z.string(),
    })
  ),
});

const ForecastSchema = z.object({
  list: z.array(ForecastItemSchema),
});

const AirPollutionSchema = z.object({
  list: z.array(
    z.object({
      main: z.object({
        aqi: z.number(),
      }),
    })
  ),
});

type ForecastRaw = z.infer<typeof ForecastSchema>;

// localStorage keys and helpers. Persistence is best-effort: if storage is
// disabled or full the app keeps working, it just won't remember things.
const THEME_KEY = "skycast-theme";
const UNIT_KEY = "skycast-unit";
const LAST_PLACE_KEY = "skycast-last-place";
const FAVORITES_KEY = "skycast-favorites";
const MAX_FAVORITES = 10;
const DEFAULT_SEARCH: SearchType = { city: "Madrid", country: "ES" };

const GeoPlaceSchema = z.object({
  name: z.string(),
  lat: z.number(),
  lon: z.number(),
  country: z.string(),
  state: z.string().optional(),
});

const readText = (key: string): string | null => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
};

const writeText = (key: string, value: string) => {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Storage disabled or full: ignore
  }
};

// Reads a JSON value and validates it, so a corrupted entry is simply ignored
const readJson = <T>(key: string, schema: z.ZodType<T>): T | null => {
  const raw = readText(key);
  if (raw === null) return null;
  try {
    const parsed = schema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
};

const writeJson = (key: string, value: unknown) => writeText(key, JSON.stringify(value));

const GEO_URL = "https://api.openweathermap.org/geo/1.0/direct";
const INVALID_FORMAT_MESSAGE = "La respuesta del servidor no tiene un formato válido.";
const NOT_FOUND_MESSAGE = "Ciudad no encontrada. Intenta de nuevo.";

// API key resolution — fail clearly if missing
export const getAppId = (): string => {
  const id = import.meta.env.VITE_API_KEY_WEATHER_APP;
  if (!id) {
    throw new Error(
      "Falta la variable de entorno VITE_API_KEY_WEATHER_APP. Crea un archivo .env con tu API key de OpenWeatherMap."
    );
  }
  return id;
};

type ErrorState = { error: string | null; notFound: boolean };

// Traduce cualquier error a un mensaje en español para la UI
const resolveError = (err: unknown): ErrorState => {
  if (axios.isAxiosError(err)) {
    const status = err.response?.status;
    if (status === undefined) {
      return {
        error: "No se pudo conectar con el servicio del clima. Revisa tu conexión a internet.",
        notFound: false,
      };
    }
    if (status === 404) return { error: null, notFound: true };
    if (status === 401) {
      return {
        error: "La API key de OpenWeatherMap no es válida o aún no está activa.",
        notFound: false,
      };
    }
    if (status === 429) {
      return {
        error: "Se alcanzó el límite de consultas a la API. Intenta de nuevo en unos minutos.",
        notFound: false,
      };
    }
    if (status >= 500) {
      return {
        error: "El servicio del clima no está disponible en este momento. Intenta más tarde.",
        notFound: false,
      };
    }
    return { error: "No se pudo obtener el clima. Intenta de nuevo.", notFound: false };
  }

  if (err instanceof Error) return { error: err.message, notFound: false };
  return { error: "No se pudo obtener el clima. Intenta de nuevo.", notFound: false };
};

// Message to show for a failed request: the error, or the "not found" text
const messageFor = ({ error, notFound }: ErrorState): string =>
  error ?? (notFound ? NOT_FOUND_MESSAGE : "No se pudo obtener el clima. Intenta de nuevo.");

const toGeoPlaces = (data: unknown): GeoPlace[] => {
  const parsed = GeoSchema.safeParse(data);
  if (!parsed.success) throw new Error(INVALID_FORMAT_MESSAGE);
  return parsed.data.map((p) => ({
    name: p.local_names?.es ?? p.name,
    lat: p.lat,
    lon: p.lon,
    country: p.country,
    state: p.state,
  }));
};

interface WeatherStore {
  weather: ProcessedWeather | null;
  loading: boolean;
  notFound: boolean;
  error: string | null;
  isSearchOpen: boolean;
  theme: ThemePreference;
  suggestions: GeoPlace[];
  currentPlace: GeoPlace | null; // place of the weather on screen, for refresh/favorites
  refreshing: boolean; // manual refresh in progress (the dashboard stays visible)
  favorites: GeoPlace[];
  unit: TemperatureUnit;

  setTheme: (theme: ThemePreference) => void;
  setUnit: (unit: TemperatureUnit) => void;
  setSearchOpen: (isOpen: boolean) => void;

  // Last viewed place if there is one, otherwise the default city
  loadInitialWeather: () => void;
  refreshWeather: () => Promise<void>;
  toggleFavorite: (place: GeoPlace) => void;
  removeFavorite: (place: GeoPlace) => void;

  // Resolve with null on success, or a Spanish error message on failure
  fetchWeather: (search: SearchType) => Promise<string | null>;
  fetchWeatherForPlace: (place: GeoPlace) => Promise<string | null>;
  fetchWeatherByLocation: () => void;

  fetchSuggestions: (query: string, country: string) => Promise<void>;
  clearSuggestions: () => void;
}

// Active AbortController for cancelling in-flight weather requests
let activeController: AbortController | null = null;
// Separate controller for search suggestions, so typing never cancels a weather load
let suggestionsController: AbortController | null = null;

// Cancels any in-flight request and registers a new one as active
const startRequest = (): AbortController => {
  activeController?.abort();
  const controller = new AbortController();
  activeController = controller;
  return controller;
};

const isStale = (controller: AbortController) =>
  controller.signal.aborted || controller !== activeController;

// API probability (0–1, may be missing) → whole percentage
const toPercent = (pop: number | undefined): number => Math.round((pop ?? 0) * 100);

const THEMES: readonly ThemePreference[] = ["light", "dark", "system"];

// Older versions stored "crimson"/"elite": anything unknown follows the system
const readTheme = (): ThemePreference => {
  const stored = readText(THEME_KEY);
  return THEMES.find((t) => t === stored) ?? "system";
};

const fetchWeatherDetails = async (
  lat: number,
  lon: number,
  cityName: string,
  countryCode: string,
  signal?: AbortSignal
): Promise<ProcessedWeather> => {
  const appId = getAppId();

  const base = "https://api.openweathermap.org/data/2.5";
  const params = { lat, lon, appid: appId, units: "metric", lang: "es" };

  const [weatherRes, forecastRes, pollutionRes] = await Promise.all([
    axios.get(`${base}/weather`, { params, signal }),
    axios.get(`${base}/forecast`, { params, signal }),
    axios.get(`${base}/air_pollution`, { params: { lat, lon, appid: appId }, signal }),
  ]);

  const weatherParsed = WeatherSchema.safeParse(weatherRes.data);
  const forecastParsed = ForecastSchema.safeParse(forecastRes.data);
  const pollutionParsed = AirPollutionSchema.safeParse(pollutionRes.data);

  if (!weatherParsed.success || !forecastParsed.success || !pollutionParsed.success) {
    throw new Error(INVALID_FORMAT_MESSAGE);
  }

  const wData = weatherParsed.data;
  const fData = forecastParsed.data;
  const pData = pollutionParsed.data;
  const tz = wData.timezone;

  // Process hourly (next 24 hours at 3h intervals), in the city's local time
  const hourly = fData.list.slice(0, 8).map((item) => ({
    time: formatTime(item.dt, tz),
    temp: item.main.temp,
    icon: item.weather[0]?.icon || "01d",
    description: item.weather[0]?.description || "Clima",
    pop: toPercent(item.pop),
  }));

  // Process daily forecast, grouping by the city's local date
  const dailyMap: { [dateStr: string]: ForecastRaw["list"] } = {};
  fData.list.forEach((item) => {
    const dateStr = getCityDateKey(item.dt, tz);
    if (!dailyMap[dateStr]) {
      dailyMap[dateStr] = [];
    }
    dailyMap[dateStr].push(item);
  });

  const todayStr = getCityDateKey(Math.floor(Date.now() / 1000), tz);

  // Today's range: the current observation plus the forecast slots left today
  const todayItems = dailyMap[todayStr] ?? [];
  const todayMin = Math.min(
    wData.main.temp,
    wData.main.temp_min,
    ...todayItems.map((i) => i.main.temp_min)
  );
  const todayMax = Math.max(
    wData.main.temp,
    wData.main.temp_max,
    ...todayItems.map((i) => i.main.temp_max)
  );

  // Skip today and partial days at the end of the 5-day window: with fewer than
  // 4 three-hour slots (half a day) the min/max range would be misleading.
  const MIN_SLOTS_PER_DAY = 4;

  const daily = Object.entries(dailyMap)
    .filter(([dateStr, items]) => dateStr !== todayStr && items.length >= MIN_SLOTS_PER_DAY)
    .slice(0, 5)
    .map(([dateStr, items]) => {
      const temp_min = Math.min(...items.map((i) => i.main.temp_min));
      const temp_max = Math.max(...items.map((i) => i.main.temp_max));
      const midItem = items[Math.floor(items.length / 2)] || items[0];

      return {
        dayName: getDayName(midItem.dt, tz),
        temp_min,
        temp_max,
        icon: midItem.weather[0]?.icon || "01d",
        description: midItem.weather[0]?.description || "Clima",
        pop: Math.max(...items.map((i) => toPercent(i.pop))),
        dateStr,
      };
    });

  const aqiVal = pData.list[0]?.main.aqi || 1;

  return {
    name: cityName || wData.name,
    countryCode: countryCode || wData.sys.country,
    lat,
    lon,
    timezone: tz,
    details: {
      sunrise: formatTime(wData.sys.sunrise, tz),
      sunset: formatTime(wData.sys.sunset, tz),
      visibilityKm:
        wData.visibility !== undefined ? Math.round(wData.visibility / 100) / 10 : null,
      tempMin: todayMin,
      tempMax: todayMax,
    },
    temp: wData.main.temp,
    feels_like: wData.main.feels_like,
    description: wData.weather[0]?.description || "despejado",
    icon: wData.weather[0]?.icon || "01d",
    humidity: wData.main.humidity,
    windSpeed: Math.round(wData.wind.speed * 3.6),
    windDeg: wData.wind.deg ?? null,
    clouds: wData.clouds.all,
    pressure: wData.main.pressure,
    airQuality: {
      aqi: aqiVal,
      label: getAqiLabel(aqiVal),
    },
    hourly,
    daily,
    updatedAt: Date.now(),
  };
};

export const useWeatherStore = create<WeatherStore>((set, get) => {
  // Shows freshly loaded weather and remembers its place for the next visit
  const showWeather = (processed: ProcessedWeather, place: GeoPlace) => {
    set({
      weather: processed,
      currentPlace: place,
      error: null,
      notFound: false,
      loading: false,
      refreshing: false,
    });
    writeJson(LAST_PLACE_KEY, place);
  };

  const saveFavorites = (favorites: GeoPlace[]) => {
    set({ favorites });
    writeJson(FAVORITES_KEY, favorites);
  };

  // Loads the weather for an already-geocoded place under the given request
  const loadPlace = async (
    place: GeoPlace,
    controller: AbortController
  ): Promise<string | null> => {
    const processed = await fetchWeatherDetails(
      place.lat,
      place.lon,
      place.name,
      place.country,
      controller.signal
    );
    if (isStale(controller)) return null;
    showWeather(processed, place);
    return null;
  };

  // Shared failure handling for city searches: ignores superseded requests.
  // The previously shown weather is kept, so a failed search never blanks the page.
  const fail = (err: unknown, controller: AbortController): string | null => {
    if (axios.isCancel(err) || isStale(controller)) return null;
    const state = resolveError(err);
    set({ ...state, loading: false });
    return messageFor(state);
  };

  return {
    weather: null,
    loading: false,
    notFound: false,
    error: null,
    isSearchOpen: false,
    theme: readTheme(),
    suggestions: [],
    currentPlace: null,
    refreshing: false,
    favorites: readJson(FAVORITES_KEY, z.array(GeoPlaceSchema)) ?? [],
    unit: readText(UNIT_KEY) === "F" ? "F" : "C",

    setTheme: (theme) => {
      set({ theme });
      writeText(THEME_KEY, theme);
    },

    setUnit: (unit) => {
      set({ unit });
      writeText(UNIT_KEY, unit);
    },

    loadInitialWeather: () => {
      const lastPlace = readJson(LAST_PLACE_KEY, GeoPlaceSchema);
      if (lastPlace) {
        get().fetchWeatherForPlace(lastPlace);
      } else {
        get().fetchWeather(DEFAULT_SEARCH);
      }
    },

    refreshWeather: async () => {
      const { currentPlace, loading, refreshing } = get();
      if (!currentPlace || loading || refreshing) return;

      const controller = startRequest();
      set({ refreshing: true, error: null, notFound: false });

      try {
        await loadPlace(currentPlace, controller);
      } catch (err) {
        if (axios.isCancel(err) || isStale(controller)) return;
        set({ ...resolveError(err), refreshing: false });
      }
    },

    toggleFavorite: (place) => {
      const { favorites } = get();
      if (favorites.some((f) => isSamePlace(f, place))) {
        saveFavorites(favorites.filter((f) => !isSamePlace(f, place)));
      } else {
        // Newest first, capped so the list stays manageable
        saveFavorites([place, ...favorites].slice(0, MAX_FAVORITES));
      }
    },

    removeFavorite: (place) => {
      saveFavorites(get().favorites.filter((f) => !isSamePlace(f, place)));
    },

    // Closing the search modal dismisses a search error already shown inside it,
    // as long as there is previous weather to fall back to.
    setSearchOpen: (isSearchOpen) =>
      set(
        !isSearchOpen && get().weather
          ? { isSearchOpen, error: null, notFound: false }
          : { isSearchOpen }
      ),

    fetchWeather: async (search) => {
      const controller = startRequest();
      set({ loading: true, refreshing: false, notFound: false, error: null });

      try {
        const appId = getAppId();
        const q = search.country ? `${search.city},${search.country}` : search.city;

        const { data } = await axios.get(GEO_URL, {
          params: { q, limit: 1, appid: appId },
          signal: controller.signal,
        });

        const place = toGeoPlaces(data)[0];
        if (!place) {
          if (isStale(controller)) return null;
          set({ notFound: true, error: null, loading: false });
          return NOT_FOUND_MESSAGE;
        }

        return await loadPlace(place, controller);
      } catch (err) {
        return fail(err, controller);
      }
    },

    fetchWeatherForPlace: async (place) => {
      const controller = startRequest();
      set({ loading: true, refreshing: false, notFound: false, error: null });

      try {
        return await loadPlace(place, controller);
      } catch (err) {
        return fail(err, controller);
      }
    },

    fetchWeatherByLocation: () => {
      if (!navigator.geolocation) {
        set({
          error: "La geolocalización no es soportada por tu navegador.",
          notFound: false,
        });
        return;
      }

      const controller = startRequest();
      set({ loading: true, refreshing: false, notFound: false, error: null });

      navigator.geolocation.getCurrentPosition(
        async (position) => {
          if (isStale(controller)) return;
          const { latitude, longitude } = position.coords;
          try {
            const processed = await fetchWeatherDetails(
              latitude,
              longitude,
              "",
              "",
              controller.signal
            );
            if (isStale(controller)) return;
            showWeather(processed, {
              name: processed.name,
              lat: latitude,
              lon: longitude,
              country: processed.countryCode,
            });
          } catch (err) {
            if (axios.isCancel(err) || isStale(controller)) return;
            const { error } = resolveError(err);
            set({
              error: error ?? "No se pudo obtener el clima para tu ubicación.",
              notFound: false,
              loading: false,
            });
          }
        },
        (geoError) => {
          if (isStale(controller)) return;
          set({
            error:
              geoError.code === geoError.PERMISSION_DENIED
                ? "Permiso de ubicación denegado. Actívalo en tu navegador para usar esta función."
                : "No se pudo determinar tu ubicación. Intenta de nuevo.",
            notFound: false,
            loading: false,
          });
        },
        { timeout: 10000 }
      );
    },

    fetchSuggestions: async (query, country) => {
      suggestionsController?.abort();
      const controller = new AbortController();
      suggestionsController = controller;

      const city = query.trim();
      if (city.length < 2) {
        set({ suggestions: [] });
        return;
      }

      try {
        const { data } = await axios.get(GEO_URL, {
          params: { q: country ? `${city},${country}` : city, limit: 5, appid: getAppId() },
          signal: controller.signal,
        });
        if (controller !== suggestionsController) return;
        set({ suggestions: toGeoPlaces(data) });
      } catch {
        // Suggestions are best-effort: on any failure just show none
        if (controller === suggestionsController) set({ suggestions: [] });
      }
    },

    clearSuggestions: () => {
      suggestionsController?.abort();
      suggestionsController = null;
      set({ suggestions: [] });
    },
  };
});
