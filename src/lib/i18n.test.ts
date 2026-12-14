import { describe, expect, it } from "vitest";
import {
  detectLocaleFromLanguages,
  formatDuration,
  formatPublishedDate,
} from "./i18n";

describe("detectLocaleFromLanguages", () => {
  it("returns ja when Japanese is present", () => {
    expect(detectLocaleFromLanguages(["ja-JP", "en-US"])).toBe("ja");
    expect(detectLocaleFromLanguages(["en-US", "ja"])).toBe("ja");
  });

  it("defaults to en for non-Japanese or empty preferences", () => {
    expect(detectLocaleFromLanguages(["en-US"])).toBe("en");
    expect(detectLocaleFromLanguages(["fr-FR", "de"])).toBe("en");
    expect(detectLocaleFromLanguages([])).toBe("en");
    expect(detectLocaleFromLanguages(undefined)).toBe("en");
  });
});

describe("formatDuration", () => {
  it("formats ISO 8601 durations cleanly", () => {
    expect(formatDuration("PT4M9S")).toBe("4:09");
    expect(formatDuration("PT1H2M5S")).toBe("1:02:05");
    expect(formatDuration("PT45S")).toBe("0:45");
    expect(formatDuration("PT10M")).toBe("10:00");
  });

  it("returns null for empty or invalid durations", () => {
    expect(formatDuration(undefined)).toBeNull();
    expect(formatDuration("")).toBeNull();
    expect(formatDuration("PT0S")).toBeNull();
    expect(formatDuration("invalid")).toBeNull();
  });
});

describe("formatPublishedDate", () => {
  it("returns empty string on invalid date", () => {
    expect(formatPublishedDate("not-a-date", "en")).toBe("");
  });

  it("formats valid ISO dates for en and ja", () => {
    expect(formatPublishedDate("2025-05-10T12:00:00Z", "en")).toContain("2025");
    expect(formatPublishedDate("2025-05-10T12:00:00Z", "ja")).toContain("2025");
  });
});
