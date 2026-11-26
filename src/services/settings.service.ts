// ============================================================
// Settings Service — App preferences & configuration
// ============================================================

import type { AppSettings } from "@/types";

const STORAGE_KEY = "ghm-settings";

const DEFAULT_SETTINGS: AppSettings = {
  theme: "system",
  mapStyle: "standard",
  defaultZoom: 4,
  defaultCenter: { lat: 20, lng: 0 },
  language: "en",
};

/**
 * Load settings from localStorage (falls back to defaults).
 */
export function getSettings(): AppSettings {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? { ...DEFAULT_SETTINGS, ...JSON.parse(raw) } : DEFAULT_SETTINGS;
  } catch {
    return DEFAULT_SETTINGS;
  }
}

/**
 * Persist settings to localStorage.
 */
export function saveSettings(settings: Partial<AppSettings>): AppSettings {
  const merged = { ...getSettings(), ...settings };
  localStorage.setItem(STORAGE_KEY, JSON.stringify(merged));
  return merged;
}

/**
 * Reset settings back to defaults.
 */
export function resetSettings(): AppSettings {
  localStorage.removeItem(STORAGE_KEY);
  return DEFAULT_SETTINGS;
}

