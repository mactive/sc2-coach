import { validateBuilds } from '../../../src/data/validateBuilds';
import type { BuildOrder } from '../../../src/types/coach';
import {
  BUILDING_GUIDES,
  MACRO_BENCHMARKS,
  PATCH_2026_NOTES,
  UNIT_COUNTERS,
} from './guideData';
import {
  AI_DRILL_STAGES,
  ANTI_CHEESE_GUIDES,
  CONTROL_GROUP_GUIDES,
  MACRO_CYCLE_STEPS,
} from './drillsAndDefenseData';
import { renderPortalHtml } from './portalHtml';

export interface Env {
  SC2_COACH_KV: KVNamespace;
  SYNC_ADMIN_TOKEN?: string;
}

interface CloudMeta {
  version: number;
  updatedAt: string;
  buildCount: number;
}

const KEY_V2 = 'bundle:v2';
const KEY_BUILDS = 'builds:v1';
const KEY_CONFIG = 'config:v1';
const KEY_META = 'meta:v1';

const CORS_HEADERS: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, PUT, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
  'Access-Control-Max-Age': '86400',
};

function jsonResponse(data: unknown, status = 200, cacheControl = 'no-cache'): Response {
  return new Response(JSON.stringify(data, null, 2), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': cacheControl,
      ...CORS_HEADERS,
    },
  });
}

function isAuthorized(request: Request, env: Env): boolean {
  const expected = env.SYNC_ADMIN_TOKEN?.trim();
  if (!expected) return false;
  const authHeader = request.headers.get('Authorization') || '';
  if (!authHeader.startsWith('Bearer ')) return false;
  const provided = authHeader.slice('Bearer '.length).trim();
  return provided.length > 0 && provided === expected;
}

async function readMeta(env: Env): Promise<CloudMeta> {
  const raw = await env.SC2_COACH_KV.get(KEY_META, 'json');
  if (raw && typeof raw === 'object') {
    const m = raw as Partial<CloudMeta>;
    return {
      version: typeof m.version === 'number' ? m.version : 1,
      updatedAt: typeof m.updatedAt === 'string' ? m.updatedAt : new Date().toISOString(),
      buildCount: typeof m.buildCount === 'number' ? m.buildCount : 0,
    };
  }
  return { version: 1, updatedAt: new Date().toISOString(), buildCount: 0 };
}

function sanitizeCloudConfig(raw: Record<string, unknown>): Record<string, unknown> {
  // Never persist personal API keys in public cloud preset config
  const cloned = JSON.parse(JSON.stringify(raw ?? {}));
  if (cloned.vision && typeof cloned.vision === 'object') {
    delete cloned.vision.apiKey;
  }
  return cloned;
}

async function currentMeta(env: Env): Promise<CloudMeta> {
  const bundle = await env.SC2_COACH_KV.get<CloudMeta>(KEY_V2, 'json');
  if (!bundle) return readMeta(env);
  const { version, updatedAt, buildCount } = bundle;
  return { version, updatedAt, buildCount };
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: CORS_HEADERS });
    }

    const url = new URL(request.url);
    const path = url.pathname.replace(/\/+$/, '') || '/';

    try {
      // Root main site (HTML encyclopedia & live builds hub; ?format=json or /api/status for JSON)
      if (request.method === 'GET' && path === '/') {
        const meta = await currentMeta(env);
        if (url.searchParams.get('format') === 'json') {
          return jsonResponse({
            service: 'SC2 Coach Cloud Preset API',
            domain: 'sc2.macmeng.com',
            status: 'ok',
            ...meta,
          });
        }
        return new Response(renderPortalHtml(meta), {
          status: 200,
          headers: {
            'Content-Type': 'text/html; charset=utf-8',
            'Cache-Control': 'no-cache',
          },
        });
      }

      // GET /api/status — JSON service health
      if (request.method === 'GET' && path === '/api/status') {
        const meta = await currentMeta(env);
        return jsonResponse({
          service: 'SC2 Coach Cloud Preset API',
          domain: 'sc2.macmeng.com',
          status: 'ok',
          ...meta,
          endpoints: {
            portal: 'GET /',
            guide: 'GET /api/guide',
            bundle: 'GET /api/v2/bundle',
            legacy: 'GET /api/bundle',
            builds: 'GET /api/builds | PUT /api/builds (Bearer Token)',
            config: 'GET /api/config | PUT /api/config (Bearer Token)',
            updateAll: 'PUT /api/v2/bundle (Bearer Token)',
          },
        });
      }

      // GET /api/guide — 2026 Protoss macro benchmarks, drills, anti-cheese, unit counter matrix & building traits
      if (request.method === 'GET' && path === '/api/guide') {
        return jsonResponse(
          {
            patch: '5.0.15 (2026 Meta)',
            patchNotes: PATCH_2026_NOTES,
            macroBenchmarks: MACRO_BENCHMARKS,
            macroCycleSteps: MACRO_CYCLE_STEPS,
            controlGroupGuides: CONTROL_GROUP_GUIDES,
            aiDrillStages: AI_DRILL_STAGES,
            antiCheeseGuides: ANTI_CHEESE_GUIDES,
            unitCounters: UNIT_COUNTERS,
            buildingGuides: BUILDING_GUIDES,
          },
          200,
          'public, max-age=300'
        );
      }

      // Keep v1 intact for installed Protoss-only clients. One KV value per v2 snapshot.
      if (path === '/api/v2/bundle') {
        if (request.method === 'GET') {
          const data = await env.SC2_COACH_KV.get(KEY_V2, 'json');
          return data ? jsonResponse(data) : jsonResponse({ error: 'No v2 presets' }, 404);
        }
        if (request.method === 'PUT') {
          if (!isAuthorized(request, env)) return jsonResponse({ error: 'Unauthorized' }, 401);
          const { builds, cloudConfig } = await request.json<{ builds: BuildOrder[]; cloudConfig: Record<string, unknown> }>();
          try { validateBuilds(builds); }
          catch (err) { return jsonResponse({ error: String(err) }, 400); }
          const prev = await currentMeta(env);
          const meta = { version: prev.version + 1, updatedAt: new Date().toISOString(), buildCount: builds.length };
          await env.SC2_COACH_KV.put(KEY_V2, JSON.stringify({ ...meta, builds, cloudConfig: sanitizeCloudConfig(cloudConfig) }));
          return jsonResponse({ ok: true, ...meta });
        }
      }

      // GET /api/bundle — single fast request for desktop client startup sync
      if (request.method === 'GET' && path === '/api/bundle') {
        const [builds, cloudConfig, meta] = await Promise.all([
          env.SC2_COACH_KV.get(KEY_BUILDS, 'json'),
          env.SC2_COACH_KV.get(KEY_CONFIG, 'json'),
          readMeta(env),
        ]);
        const buildList = Array.isArray(builds) ? builds : [];
        return jsonResponse({
          version: meta.version,
          updatedAt: meta.updatedAt,
          buildCount: buildList.length,
          builds: buildList,
          cloudConfig: cloudConfig ?? {},
        });
      }

      // GET /api/builds
      if (request.method === 'GET' && path === '/api/builds') {
        const [builds, meta] = await Promise.all([
          env.SC2_COACH_KV.get(KEY_BUILDS, 'json'),
          readMeta(env),
        ]);
        const buildList = Array.isArray(builds) ? builds : [];
        return jsonResponse({
          version: meta.version,
          updatedAt: meta.updatedAt,
          buildCount: buildList.length,
          builds: buildList,
        });
      }

      // GET /api/config
      if (request.method === 'GET' && path === '/api/config') {
        const [cloudConfig, meta] = await Promise.all([
          env.SC2_COACH_KV.get(KEY_CONFIG, 'json'),
          readMeta(env),
        ]);
        return jsonResponse({
          version: meta.version,
          updatedAt: meta.updatedAt,
          cloudConfig: cloudConfig ?? {},
        });
      }

      // Authenticated write endpoints
      if (request.method === 'PUT' && (path === '/api/builds' || path === '/api/config' || path === '/api/bundle')) {
        if (!isAuthorized(request, env)) {
          return jsonResponse(
            { error: 'Unauthorized: 缺少或无效的同步管理令牌 (Authorization: Bearer <TOKEN>)' },
            401
          );
        }

        const body = (await request.json()) as Record<string, unknown>;
        const prevMeta = await readMeta(env);
        let nextBuildCount = prevMeta.buildCount;

        if (path === '/api/builds' || path === '/api/bundle') {
          const buildsPayload = path === '/api/builds' && Array.isArray(body) ? body : body.builds;
          if (!Array.isArray(buildsPayload) || buildsPayload.length === 0) {
            return jsonResponse({ error: 'builds 必须是非空数组' }, 400);
          }
          await env.SC2_COACH_KV.put(KEY_BUILDS, JSON.stringify(buildsPayload));
          nextBuildCount = buildsPayload.length;
        }

        if (path === '/api/config' || path === '/api/bundle') {
          const configPayload =
            path === '/api/config' && !body.cloudConfig ? body : (body.cloudConfig as Record<string, unknown>);
          if (configPayload && typeof configPayload === 'object') {
            const safeConfig = sanitizeCloudConfig(configPayload);
            await env.SC2_COACH_KV.put(KEY_CONFIG, JSON.stringify(safeConfig));
          }
        }

        const nextMeta: CloudMeta = {
          version: prevMeta.version + 1,
          updatedAt: new Date().toISOString(),
          buildCount: nextBuildCount,
        };
        await env.SC2_COACH_KV.put(KEY_META, JSON.stringify(nextMeta));

        return jsonResponse({
          ok: true,
          ...nextMeta,
        });
      }

      return jsonResponse({ error: 'Not Found', path }, 404);
    } catch (err) {
      return jsonResponse(
        { error: err instanceof Error ? err.message : 'Internal Server Error' },
        500
      );
    }
  },
};
