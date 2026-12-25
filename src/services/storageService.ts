import { DEFAULT_PROTOSS_BUILDS, DEFAULT_SETTINGS } from '../data/defaultBuilds';
import { BuildOrder, CoachSettings } from '../types/coach';

const BUILDS_KEY = 'sc2_coach_builds_v1';
const SETTINGS_KEY = 'sc2_coach_settings_v1';
const ACTIVE_BUILD_KEY = 'sc2_coach_active_build_v1';

export function loadBuilds(): BuildOrder[] {
  try {
    const raw = localStorage.getItem(BUILDS_KEY);
    if (!raw) return DEFAULT_PROTOSS_BUILDS;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      // Auto-merge newly added built-in builds so upgrades preserve user edits while adding new presets
      const existingIds = new Set(parsed.map((b: BuildOrder) => b.id));
      const newPresets = DEFAULT_PROTOSS_BUILDS.filter((b) => !existingIds.has(b.id));
      if (newPresets.length > 0) {
        const merged = [...parsed, ...newPresets];
        saveBuilds(merged);
        return merged;
      }
      return parsed;
    }
  } catch {
    // Fallback to defaults
  }
  return DEFAULT_PROTOSS_BUILDS;
}

export function saveBuilds(builds: BuildOrder[]): void {
  localStorage.setItem(BUILDS_KEY, JSON.stringify(builds));
}

export function resetBuildsToDefault(): BuildOrder[] {
  saveBuilds(DEFAULT_PROTOSS_BUILDS);
  return DEFAULT_PROTOSS_BUILDS;
}

export function loadSettings(): CoachSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw);
    return {
      voice: { ...DEFAULT_SETTINGS.voice, ...(parsed.voice || {}) },
      overlay: { ...DEFAULT_SETTINGS.overlay, ...(parsed.overlay || {}) },
      vision: { ...DEFAULT_SETTINGS.vision, ...(parsed.vision || {}) },
      hotkeys: { ...DEFAULT_SETTINGS.hotkeys, ...(parsed.hotkeys || {}) },
      cloudSync: { ...DEFAULT_SETTINGS.cloudSync, ...(parsed.cloudSync || {}) },
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: CoachSettings): void {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
}

export function loadActiveBuildId(builds: BuildOrder[]): string {
  const saved = localStorage.getItem(ACTIVE_BUILD_KEY);
  if (saved && builds.some((b) => b.id === saved)) {
    return saved;
  }
  return builds[0]?.id ?? '';
}

export function saveActiveBuildId(id: string): void {
  localStorage.setItem(ACTIVE_BUILD_KEY, id);
}
