import { validateBuilds } from '../data/validateBuilds.ts';
import { raceOf } from '../data/races.ts';
import type {
  BuildOrder,
  CloudBundleResponse,
  CloudPresetConfig,
  CoachSettings,
} from '../types/coach';

function normalizeEndpoint(endpointUrl: string): string {
  return (endpointUrl.trim() || 'https://sc2.macmeng.com').replace(/\/+$/, '');
}

export async function fetchCloudBundle(endpointUrl: string): Promise<CloudBundleResponse> {
  const base = normalizeEndpoint(endpointUrl);
  const get = (path: string) => fetch(base + path, {
    signal: AbortSignal.timeout(12000),
    method: 'GET',
    headers: { Accept: 'application/json' },
    cache: 'no-store',
  });
  let resp = await get('/api/v2/bundle');
  if (resp.status === 404) resp = await get('/api/bundle');

  if (!resp.ok) {
    const text = await resp.text().catch(() => '');
    throw new Error(`云端拉取失败 (${resp.status}): ${text.slice(0, 160)}`);
  }

  const data = (await resp.json()) as CloudBundleResponse;
  if (!Array.isArray(data.builds)) {
    throw new Error('云端返回数据格式异常（缺少 builds 数组）');
  }
  validateBuilds(data.builds);
  return data;
}

export async function pushCloudBundle(params: {
  endpointUrl: string;
  adminToken: string;
  builds: BuildOrder[];
  settings: CoachSettings;
}): Promise<{ version: number; updatedAt: string; buildCount: number }> {
  const { endpointUrl, adminToken, builds, settings } = params;
  if (!adminToken.trim()) {
    throw new Error('请先填写「云端同步管理令牌 (Admin Token)」后再推送到 Cloudflare');
  }

  const base = normalizeEndpoint(endpointUrl);
  const safeCloudConfig: CloudPresetConfig = {
    voice: {
      rate: settings.voice.rate,
      pitch: settings.voice.pitch,
      volume: settings.voice.volume,
      defaultAdvanceWarnSec: settings.voice.defaultAdvanceWarnSec,
    },
    overlay: {
      opacity: settings.overlay.opacity,
      autoSwitchBuildOnMatchStart: settings.overlay.autoSwitchBuildOnMatchStart,
    },
    vision: {
      provider: settings.vision.provider,
      baseUrl: settings.vision.baseUrl,
      model: settings.vision.model,
      customPrompt: settings.vision.customPrompt,
      autoAnalyzeIntervalSec: settings.vision.autoAnalyzeIntervalSec,
      maxImageWidth: settings.vision.maxImageWidth,
    },
  };

  const resp = await fetch(`${base}/api/v2/bundle`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${adminToken.trim()}`,
    },
    body: JSON.stringify({
      builds: builds.map(({ practiceEdited: _, ...build }) => build),
      cloudConfig: safeCloudConfig,
    }),
  });

  if (!resp.ok) {
    const text = await resp.text().catch(() => '');
    throw new Error(`云端推送失败 (${resp.status}): ${text.slice(0, 180)}`);
  }

  return (await resp.json()) as {
    version: number;
    updatedAt: string;
    buildCount: number;
  };
}

/**
 * 合并云端预设战术：
 * - mode === 'overwrite': 直接使用云端战术列表
 * - mode === 'merge': 以云端最新战术更新同 id 预设并补充新增预设，同时保留用户本地独有的自定义战术
 */
export function mergeCloudBuilds(
  localBuilds: BuildOrder[],
  cloudBuilds: BuildOrder[],
  mode: 'merge' | 'overwrite' = 'merge'
): BuildOrder[] {
  validateBuilds(cloudBuilds);
  const local = new Map(localBuilds.map(b => [b.id, b]));
  const races = new Set(cloudBuilds.map(raceOf));
  const merged = cloudBuilds.map(({ practiceEdited: _, ...b }) => {
    const prior = local.get(b.id);
    local.delete(b.id);
    if (prior && raceOf(prior) !== raceOf(b)) throw new Error('云端编号与本地其他种族战术冲突');
    if (prior && (!b.practiceTargets || (mode === 'merge' && prior.practiceEdited))) {
      return { ...b, practiceTargets: prior.practiceTargets, practiceEdited: prior.practiceEdited };
    }
    return b;
  });
  // A legacy, Protoss-only endpoint cannot replace Terran or Zerg libraries.
  return [...merged, ...[...local.values()].filter(b => mode === 'merge' || !races.has(raceOf(b)))];
}

/**
 * 将云端默认配置合并到本地设置（绝不覆盖用户本机的 apiKey 与 adminToken）
 */
export function applyCloudConfigToSettings(
  prev: CoachSettings,
  cloudConfig: CloudPresetConfig | undefined
): CoachSettings {
  if (!cloudConfig) return prev;

  return {
    ...prev,
    voice: {
      ...prev.voice,
      ...(cloudConfig.voice || {}),
    },
    overlay: {
      ...prev.overlay,
      ...(cloudConfig.overlay || {}),
    },
    vision: {
      ...prev.vision,
      ...(cloudConfig.vision || {}),
      customPrompt: cloudConfig.vision?.customPrompt?.includes('宗师级神族 (Protoss)') ? prev.vision.customPrompt
        : cloudConfig.vision?.customPrompt ?? prev.vision.customPrompt,
      // Preserve user's personal API key always
      apiKey: prev.vision.apiKey,
    },
  };
}
