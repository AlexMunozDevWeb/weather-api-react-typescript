import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import axios, { AxiosError, type AxiosResponse } from "axios";

// In-memory localStorage, installed before the store module reads it on import
const storage = vi.hoisted(() => {
  const data = new Map<string, string>();
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    value: {
      getItem: (key: string) => data.get(key) ?? null,
      setItem: (key: string, value: string) => void data.set(key, String(value)),
      removeItem: (key: string) => void data.delete(key),
      clear: () => data.clear(),
    },
  });
  return data;
});

import { useWeatherStore } from "./useWeatherStore";
import type { GeoPlace } from "../types";

// ---- Fixtures --------------------------------------------------------------
// "Now" is 2026-12-21 10:00 UTC (11:00 in Madrid, UTC+1)
const NOW = new Date("2026-12-21T10:00:00Z");
const MADRID_TZ = 3600;
const toSec = (iso: string) => Date.parse(iso) / 1000;

const geoMadrid = [
  { name: "Madrid", lat: 40.4167, lon: -3.7036, country: "ES", local_names: { es: "Madrid" } },
];

const currentWeather = {
  name: "Madrid",
  dt: toSec("2026-12-21T10:00:00Z"),
  timezone: MADRID_TZ,
  visibility: 10000,
  main: { temp: 5.6, feels_like: 1.2, temp_min: 4.8, temp_max: 6.4, pressure: 1024, humidity: 76 },
  wind: { speed: 7.2, deg: 315 },
  clouds: { all: 0 },
  sys: { country: "ES", sunrise: toSec("2026-12-21T07:34:00Z"), sunset: toSec("2026-12-21T16:51:00Z") },
  weather: [{ main: "Clear", description: "cielo claro", icon: "01d" }],
};

// 38 three-hour slots from 2026-12-21 12:00 UTC. In Madrid time that is:
// 4 slots left today, 8 per day for Dec 22–25, and only 2 on Dec 26 (partial).
const forecast = {
  list: Array.from({ length: 38 }, (_, i) => {
    const dt = toSec("2026-12-21T12:00:00Z") + i * 3 * 3600;
    const temp = 10 + (i % 8);
    return {
      dt,
      dt_txt: new Date(dt * 1000).toISOString().replace("T", " ").slice(0, 19),
      pop: (i % 4) * 0.2, // 0, 20, 40, 60 %
      main: { temp, temp_min: temp - 1, temp_max: temp + 1 },
      weather: [{ main: "Clouds", description: "nubes", icon: "03d" }],
    };
  }),
};

const airPollution = { list: [{ main: { aqi: 2 } }] };

type Routes = Partial<Record<"geo" | "weather" | "forecast" | "air", unknown>>;

// Routes axios.get by URL; a value that is an Error is thrown instead of returned
const mockApi = (overrides: Routes = {}) => {
  const routes: Routes = {
    geo: geoMadrid,
    weather: currentWeather,
    forecast,
    air: airPollution,
    ...overrides,
  };
  const pick = (url: string): unknown => {
    if (url.includes("/geo/1.0/direct")) return routes.geo;
    if (url.endsWith("/weather")) return routes.weather;
    if (url.endsWith("/forecast")) return routes.forecast;
    if (url.endsWith("/air_pollution")) return routes.air;
    throw new Error(`Unexpected URL ${url}`);
  };
  return vi.spyOn(axios, "get").mockImplementation(((url: string) => {
    const data = pick(url);
    return data instanceof Error ? Promise.reject(data) : Promise.resolve({ data });
  }) as unknown as typeof axios.get);
};

const httpError = (status?: number) =>
  new AxiosError(
    "Request failed",
    status ? "ERR_BAD_REQUEST" : "ERR_NETWORK",
    undefined,
    undefined,
    status ? ({ status } as AxiosResponse) : undefined
  );

const store = () => useWeatherStore.getState();

beforeEach(() => {
  storage.clear();
  useWeatherStore.setState(useWeatherStore.getInitialState(), true);
  vi.stubEnv("VITE_API_KEY_WEATHER_APP", "test-key");
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(NOW);
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
  vi.useRealTimers();
});

// ---- Tests -----------------------------------------------------------------
describe("fetchWeather", () => {
  it("geocodes the city and requests metric data in Spanish", async () => {
    const get = mockApi();
    await expect(store().fetchWeather({ city: "Madrid", country: "ES" })).resolves.toBeNull();

    expect(get).toHaveBeenCalledWith(
      expect.stringContaining("/geo/1.0/direct"),
      expect.objectContaining({ params: { q: "Madrid,ES", limit: 1, appid: "test-key" } })
    );
    expect(get).toHaveBeenCalledWith(
      expect.stringMatching(/\/weather$/),
      expect.objectContaining({ params: expect.objectContaining({ units: "metric", lang: "es" }) })
    );
  });

  it("processes the responses into ProcessedWeather", async () => {
    mockApi();
    await store().fetchWeather({ city: "Madrid", country: "ES" });
    const { weather, loading, error, currentPlace } = store();

    expect(loading).toBe(false);
    expect(error).toBeNull();
    expect(currentPlace).toMatchObject({ name: "Madrid", country: "ES" });
    expect(weather).toMatchObject({
      name: "Madrid",
      countryCode: "ES",
      temp: 5.6, // kept unrounded; rounding/°F happen at display time
      icon: "01d",
      windSpeed: 26, // 7.2 m/s → km/h
      windDeg: 315,
      timezone: MADRID_TZ,
      airQuality: { aqi: 2, label: "Buena" },
      updatedAt: NOW.getTime(),
      // Today's range also covers the forecast slots left today (up to 14°)
      details: { sunrise: "08:34", sunset: "17:51", visibilityKm: 10, tempMin: 4.8, tempMax: 14 },
    });
  });

  it("formats hourly times in the city's timezone", async () => {
    mockApi();
    await store().fetchWeather({ city: "Madrid", country: "ES" });
    const hourly = store().weather!.hourly;

    expect(hourly).toHaveLength(8);
    expect(hourly.map((h) => h.time).slice(0, 3)).toEqual(["13:00", "16:00", "19:00"]);
    expect(hourly.map((h) => h.pop).slice(0, 4)).toEqual([0, 20, 40, 60]);
  });

  it("groups daily forecast by local date, skipping today and partial days", async () => {
    mockApi();
    await store().fetchWeather({ city: "Madrid", country: "ES" });
    const daily = store().weather!.daily;

    expect(daily.map((d) => d.dateStr)).toEqual([
      "2026-12-22",
      "2026-12-23",
      "2026-12-24",
      "2026-12-25",
    ]);
    expect(daily[0]).toMatchObject({ dayName: "MAR", temp_min: 9, temp_max: 18, pop: 60 });
  });

  it("keeps the previous weather and reports 'not found' for an unknown city", async () => {
    mockApi();
    await store().fetchWeather({ city: "Madrid", country: "ES" });

    mockApi({ geo: [] });
    await expect(store().fetchWeather({ city: "Qwxzyvb", country: "" })).resolves.toBe(
      "Ciudad no encontrada. Intenta de nuevo."
    );
    expect(store().notFound).toBe(true);
    expect(store().weather?.name).toBe("Madrid");
  });

  it.each([
    [401, "La API key de OpenWeatherMap no es válida o aún no está activa."],
    [429, "Se alcanzó el límite de consultas a la API. Intenta de nuevo en unos minutos."],
    [503, "El servicio del clima no está disponible en este momento. Intenta más tarde."],
    [undefined, "No se pudo conectar con el servicio del clima. Revisa tu conexión a internet."],
  ])("maps HTTP status %s to a Spanish message", async (status, message) => {
    mockApi({ geo: httpError(status) });
    await expect(store().fetchWeather({ city: "Madrid", country: "ES" })).resolves.toBe(message);
    expect(store().error).toBe(message);
    expect(store().loading).toBe(false);
  });

  it("treats a 404 as 'city not found'", async () => {
    mockApi({ weather: httpError(404) });
    await expect(store().fetchWeather({ city: "Madrid", country: "ES" })).resolves.toBe(
      "Ciudad no encontrada. Intenta de nuevo."
    );
    expect(store().notFound).toBe(true);
  });

  it("rejects responses with an unexpected shape", async () => {
    mockApi({ weather: { name: "Madrid" } });
    await expect(store().fetchWeather({ city: "Madrid", country: "ES" })).resolves.toBe(
      "La respuesta del servidor no tiene un formato válido."
    );
  });
});

describe("refreshWeather", () => {
  it("reloads the current place without hiding the dashboard", async () => {
    mockApi();
    await store().fetchWeather({ city: "Madrid", country: "ES" });

    const loadingStates: boolean[] = [];
    const unsubscribe = useWeatherStore.subscribe((s) => loadingStates.push(s.loading));
    vi.setSystemTime(new Date(NOW.getTime() + 10 * 60 * 1000));

    await store().refreshWeather();
    unsubscribe();

    expect(loadingStates).not.toContain(true); // never goes through the spinner
    expect(store().refreshing).toBe(false);
    expect(store().weather!.updatedAt).toBe(NOW.getTime() + 10 * 60 * 1000);
  });

  it("does nothing when there is no current place", async () => {
    const get = mockApi();
    await store().refreshWeather();
    expect(get).not.toHaveBeenCalled();
  });
});

describe("persistence", () => {
  const lima: GeoPlace = { name: "Lima", lat: -12.0464, lon: -77.0428, country: "PE" };

  it("saves the last place shown", async () => {
    mockApi();
    await store().fetchWeather({ city: "Madrid", country: "ES" });
    expect(JSON.parse(storage.get("skycast-last-place")!)).toMatchObject({ name: "Madrid" });
  });

  it("loadInitialWeather reloads the last place without geocoding", async () => {
    storage.set("skycast-last-place", JSON.stringify(lima));
    const get = mockApi({ weather: { ...currentWeather, name: "Lima", timezone: -5 * 3600 } });

    store().loadInitialWeather();
    await vi.waitFor(() => expect(store().weather?.name).toBe("Lima"));
    expect(get).not.toHaveBeenCalledWith(expect.stringContaining("/geo/"), expect.anything());
  });

  it("loadInitialWeather falls back to Madrid if the saved entry is corrupted", async () => {
    storage.set("skycast-last-place", "{not json");
    const get = mockApi();

    store().loadInitialWeather();
    await vi.waitFor(() => expect(store().weather?.name).toBe("Madrid"));
    expect(get).toHaveBeenCalledWith(
      expect.stringContaining("/geo/"),
      expect.objectContaining({ params: expect.objectContaining({ q: "Madrid,ES" }) })
    );
  });

  it("theme defaults to the system preference and ignores old theme names", async () => {
    storage.set("skycast-theme", "crimson");
    vi.resetModules();
    const fresh = (await import("./useWeatherStore")).useWeatherStore;
    expect(fresh.getState().theme).toBe("system");

    fresh.getState().setTheme("dark");
    expect(fresh.getState().theme).toBe("dark");
    expect(storage.get("skycast-theme")).toBe("dark");
  });

  it("setUnit switches °C/°F and persists it", () => {
    store().setUnit("F");
    expect(store().unit).toBe("F");
    expect(storage.get("skycast-unit")).toBe("F");
    store().setUnit("C");
    expect(store().unit).toBe("C");
  });
});

describe("favorites", () => {
  const place = (i: number): GeoPlace => ({ name: `Ciudad ${i}`, lat: i, lon: i, country: "ES" });

  it("toggleFavorite adds and removes a place, and persists the list", () => {
    store().toggleFavorite(place(1));
    expect(store().favorites).toEqual([place(1)]);
    expect(JSON.parse(storage.get("skycast-favorites")!)).toEqual([place(1)]);

    // Same coordinates, different name: still the same place
    store().toggleFavorite({ ...place(1), name: "Otra" });
    expect(store().favorites).toEqual([]);
  });

  it("keeps the 10 most recent favorites, newest first", () => {
    for (let i = 1; i <= 12; i++) store().toggleFavorite(place(i));
    const names = store().favorites.map((f) => f.name);
    expect(names).toHaveLength(10);
    expect(names[0]).toBe("Ciudad 12");
    expect(names).not.toContain("Ciudad 1");
  });

  it("removeFavorite removes only that place", () => {
    store().toggleFavorite(place(1));
    store().toggleFavorite(place(2));
    store().removeFavorite(place(1));
    expect(store().favorites).toEqual([place(2)]);
  });
});
