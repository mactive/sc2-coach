import { DEFAULT_BUILDS, DEFAULT_SETTINGS } from '../data/defaultBuilds.ts';
import { validateBuilds } from '../data/validateBuilds.ts';
import type { BuildOrder, CoachSettings } from '../types/coach';

const BUILDS_KEY = 'sc2_coach_builds_v1';
const SETTINGS_KEY = 'sc2_coach_settings_v1';
const ACTIVE_BUILD_KEY = 'sc2_coach_active_build_v1';

export function loadBuilds(): BuildOrder[] {
  try {
    const raw = localStorage.getItem(BUILDS_KEY);
    if (!raw) return DEFAULT_BUILDS;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      validateBuilds(parsed);
      const saved = new Map<string, BuildOrder>(parsed.map((b: BuildOrder) => [b.id, b]));
      for (const preset of DEFAULT_BUILDS) {
        const old = saved.get(preset.id);
        if (!old) saved.set(preset.id, preset);
        else if (!old.practiceTargets) saved.set(preset.id, { ...old, practiceTargets: preset.practiceTargets });
      }
      return [...saved.values()];
    }
  } catch {
    // Fallback to defaults
  }
  return DEFAULT_BUILDS;
}

export function saveBuilds(builds: BuildOrder[]): void {
  localStorage.setItem(BUILDS_KEY, JSON.stringify(builds));
}

export function loadSettings(): CoachSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw);
    if (parsed.vision?.customPrompt?.startsWith('你是星际争霸2 (StarCraft II: LotV) 宗师级神族 (Protoss) 实时战术教练。')) {
      parsed.vision.customPrompt = DEFAULT_SETTINGS.vision.customPrompt;
    }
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
