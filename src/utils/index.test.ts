import { describe, expect, it } from "vitest";
import {
  formatTemperature,
  formatTime,
  getDayName,
  getCityDateKey,
  getAqiLabel,
  isSamePlace,
  formatLocalClock,
} from "./index";

// 2023-11-14T22:13:20Z, a Tuesday
const TS = 1700000000;

describe("formatTemperature", () => {
  it("rounds Celsius by default", () => {
    expect(formatTemperature(5.6)).toBe(6);
    expect(formatTemperature(-0.6)).toBe(-1);
    expect(formatTemperature(21.5, "C")).toBe(22);
  });

  it("converts to Fahrenheit before rounding", () => {
    expect(formatTemperature(0, "F")).toBe(32);
    expect(formatTemperature(100, "F")).toBe(212);
    expect(formatTemperature(-40, "F")).toBe(-40);
    // 5.6 °C = 42.08 °F: rounding after converting avoids a 1° error
    expect(formatTemperature(5.6, "F")).toBe(42);
  });
});

describe("city-local time helpers", () => {
  it("formatTime uses the city's offset, not the machine's timezone", () => {
    expect(formatTime(TS)).toBe("22:13");
    expect(formatTime(TS, 3600)).toBe("23:13"); // Madrid in winter
    expect(formatTime(TS, -6 * 3600)).toBe("16:13"); // Costa Rica
    expect(formatTime(TS, 9 * 3600)).toBe("07:13"); // Tokyo, next day
  });

  it("getDayName returns Spanish abbreviations in the city's local day", () => {
    expect(getDayName(TS)).toBe("MAR");
    expect(getDayName(TS, 2 * 3600)).toBe("MIÉ"); // already Wednesday at UTC+2
    expect(getDayName(TS, -23 * 3600)).toBe("LUN");
  });

  it("getCityDateKey returns the city's local date", () => {
    expect(getCityDateKey(TS)).toBe("2023-11-14");
    expect(getCityDateKey(TS, 2 * 3600)).toBe("2023-11-15");
    expect(getCityDateKey(TS, -23 * 3600)).toBe("2023-11-13");
  });
});

describe("getAqiLabel", () => {
  it("maps the OpenWeatherMap index to Spanish labels", () => {
    expect([1, 2, 3, 4, 5].map(getAqiLabel)).toEqual([
      "Excelente",
      "Buena",
      "Moderada",
      "Mala",
      "Muy mala",
    ]);
    expect(getAqiLabel(0)).toBe("Desconocida");
  });
});

describe("isSamePlace", () => {
  const madrid = { name: "Madrid", lat: 40.4167, lon: -3.7036, country: "ES" };

  it("matches places within ~1 km regardless of name", () => {
    expect(isSamePlace(madrid, { ...madrid, name: "Madrid centro", lat: 40.42 })).toBe(true);
  });

  it("does not match distant places", () => {
    expect(isSamePlace(madrid, { ...madrid, lat: 41.38, lon: 2.17 })).toBe(false);
  });
});

describe("formatLocalClock", () => {
  it("formats a timestamp as HH:MM", () => {
    expect(formatLocalClock(Date.UTC(2026, 11, 21, 10, 5))).toMatch(/^\d{2}:\d{2}$/);
  });
});
