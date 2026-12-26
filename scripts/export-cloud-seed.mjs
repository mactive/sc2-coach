/**
 * 生成供 Cloudflare KV 导入的初始预设数据 JSON（builds:v1, config:v1, meta:v1）
 * 运行方式：node scripts/export-cloud-seed.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { build } from 'esbuild';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const outDir = path.resolve(rootDir, 'cloudflare/seed');
const tmpBundle = path.join(outDir, '.defaultBuilds.tmp.mjs');

fs.mkdirSync(outDir, { recursive: true });

await build({
  entryPoints: [path.join(rootDir, 'src/data/defaultBuilds.ts')],
  bundle: true,
  format: 'esm',
  platform: 'node',
  outfile: tmpBundle,
});

const { DEFAULT_PROTOSS_BUILDS, DEFAULT_SETTINGS } = await import(
  pathToFileURL(tmpBundle).href
);
fs.unlinkSync(tmpBundle);

const cloudConfig = {
  voice: {
    rate: DEFAULT_SETTINGS.voice.rate,
    pitch: DEFAULT_SETTINGS.voice.pitch,
    volume: DEFAULT_SETTINGS.voice.volume,
    defaultAdvanceWarnSec: DEFAULT_SETTINGS.voice.defaultAdvanceWarnSec,
  },
  overlay: {
    opacity: DEFAULT_SETTINGS.overlay.opacity,
    autoSwitchBuildOnMatchStart: DEFAULT_SETTINGS.overlay.autoSwitchBuildOnMatchStart,
  },
  vision: {
    provider: DEFAULT_SETTINGS.vision.provider,
    baseUrl: DEFAULT_SETTINGS.vision.baseUrl,
    model: DEFAULT_SETTINGS.vision.model,
    customPrompt: DEFAULT_SETTINGS.vision.customPrompt,
    autoAnalyzeIntervalSec: DEFAULT_SETTINGS.vision.autoAnalyzeIntervalSec,
    maxImageWidth: DEFAULT_SETTINGS.vision.maxImageWidth,
  },
  visionPresets: [
    {
      label: 'Google Gemini 2.5 Flash (推荐/快)',
      provider: 'gemini',
      baseUrl: 'https://generativelanguage.googleapis.com/v1beta',
      model: 'gemini-2.5-flash',
      note: '识图速度快、价格低，适合对局内实时判断',
    },
    {
      label: 'OpenAI GPT-4o-mini',
      provider: 'openai',
      baseUrl: 'https://api.openai.com/v1',
      model: 'gpt-4o-mini',
      note: '标准 OpenAI 接口，稳定识别 SC2 HUD',
    },
    {
      label: '阿里通义 Qwen-VL-Plus',
      provider: 'openai',
      baseUrl: 'https://dashscope.aliyuncs.com/compatible-mode/v1',
      model: 'qwen-vl-plus',
      note: '国内直连低延迟，中文星际术语理解优秀',
    },
    {
      label: '硅基流动 SiliconFlow (Qwen2.5-VL)',
      provider: 'openai',
      baseUrl: 'https://api.siliconflow.cn/v1',
      model: 'Qwen/Qwen2.5-VL-72B-Instruct',
      note: '国内高性价比多模态开源模型',
    },
    {
      label: '本地 Ollama (Qwen2.5-VL / LLaVA)',
      provider: 'openai',
      baseUrl: 'http://127.0.0.1:11434/v1',
      model: 'qwen2.5vl:7b',
      note: '本地免费隐私运行（API Key 填 ollama）',
    },
  ],
};

let nextVersion = 1;
const metaPath = path.join(outDir, 'meta.json');
if (fs.existsSync(metaPath)) {
  try {
    const prev = JSON.parse(fs.readFileSync(metaPath, 'utf8'));
    if (typeof prev.version === 'number') nextVersion = prev.version + 1;
  } catch {
    // ignore
  }
}

const meta = {
  version: nextVersion,
  updatedAt: new Date().toISOString(),
  buildCount: DEFAULT_PROTOSS_BUILDS.length,
};

fs.writeFileSync(
  path.join(outDir, 'builds.json'),
  JSON.stringify(DEFAULT_PROTOSS_BUILDS, null, 2),
  'utf8'
);
fs.writeFileSync(
  path.join(outDir, 'config.json'),
  JSON.stringify(cloudConfig, null, 2),
  'utf8'
);
fs.writeFileSync(
  path.join(outDir, 'meta.json'),
  JSON.stringify(meta, null, 2),
  'utf8'
);

console.log(`Exported ${DEFAULT_PROTOSS_BUILDS.length} builds & cloud config to ${outDir}`);
