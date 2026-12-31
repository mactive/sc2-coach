import { RACES, raceOf } from '../data/races';
import type { Race } from '../types/coach';
import { currentTarget, describeTarget } from '../data/practice';
import { BuildOrder, VisionAnalysisResult, VisionSettings } from '../types/coach';
import { formatGameTime } from '../utils/time';
import { invokeVisionProxy, isTauriEnv } from './tauriBridge';

function buildContextUserPrompt(
  basePrompt: string,
  gameTimeSec: number,
  build: BuildOrder | undefined
): string {
  const goal = currentTarget(build?.practiceTargets ?? [], gameTimeSec);
  const upcomingSteps = build
    ? build.steps
        .filter((s) => s.timeSec >= gameTimeSec - 15 && s.timeSec <= gameTimeSec + 75)
        .slice(0, 4)
        .map((s) => `[${formatGameTime(s.timeSec)} | ${s.supply}人口] ${s.title}`)
        .join('\n')
    : '无';

  return `${basePrompt}

【当前对局上下文】
- 当前游戏时间：${formatGameTime(gameTimeSec)}
- 正在执行的战术：${build ? `${build.matchup} - ${build.name}` : '未指定'}
- 我方种族：${build ? RACES[raceOf(build)].name : '未知'}
- 运营参考（非实测数据，画面无法确认时请说明）：${build && goal ? formatGameTime(goal.timeSec) + ' ' + describeTarget(build,goal) + '，' + goal.buildings + '，' + goal.army : '无'}
- 战术核心目标：${build?.coreGoal ?? '稳健运营'}
- 近期战术节点：
${upcomingSteps || '已进入中后期自由运营阶段'}`;
}

function stripDataUrlPrefix(dataUrl: string): { mimeType: string; base64: string } {
  const match = dataUrl.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
  if (match) {
    return { mimeType: match[1], base64: match[2] };
  }
  return { mimeType: 'image/jpeg', base64: dataUrl };
}

function extractJsonObject(raw: string): Partial<VisionAnalysisResult> {
  const cleaned = raw
    .trim()
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  try {
    return JSON.parse(cleaned);
  } catch {
    const start = cleaned.indexOf('{');
    const end = cleaned.lastIndexOf('}');
    if (start !== -1 && end > start) {
      return JSON.parse(cleaned.slice(start, end + 1));
    }
    throw new Error(`模型返回非 JSON 格式：${cleaned.slice(0, 180)}`);
  }
}

export async function analyzeGameScreenshot(params: {
  imageDataUrl: string;
  settings: VisionSettings;
  gameTimeSec: number;
  build?: BuildOrder;
}): Promise<VisionAnalysisResult> {
  const { imageDataUrl, settings, gameTimeSec, build } = params;

  if (!settings.apiKey.trim()) {
    throw new Error('请先在「AI 识图配置」中填写 API Key（支持 OpenAI 兼容或 Gemini）');
  }

  const prompt = buildContextUserPrompt(settings.customPrompt, gameTimeSec, build);
  const { mimeType, base64 } = stripDataUrlPrefix(imageDataUrl);

  let rawText = '';

  // Prefer native Rust HTTP proxy in Tauri to avoid any CORS issues with OpenAI/Qwen/Ollama/Gemini
  if (isTauriEnv()) {
    rawText = await invokeVisionProxy({
      provider: settings.provider,
      apiKey: settings.apiKey.trim(),
      baseUrl: settings.baseUrl.trim(),
      model: settings.model.trim(),
      prompt,
      imageBase64: base64,
      mimeType,
    });
  } else if (settings.provider === 'gemini') {
    const endpointBase = (
      settings.baseUrl.trim() || 'https://generativelanguage.googleapis.com/v1beta'
    ).replace(/\/+$/, '');
    const model = settings.model.trim() || 'gemini-2.5-flash';
    const url = `${endpointBase}/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(
      settings.apiKey.trim()
    )}`;

    const resp = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [
          {
            parts: [
              { text: prompt },
              {
                inlineData: {
                  mimeType,
                  data: base64,
                },
              },
            ],
          },
        ],
        generationConfig: {
          temperature: 0.2,
          responseMimeType: 'application/json',
        },
      }),
    });

    if (!resp.ok) {
      const errBody = await resp.text();
      throw new Error(`Gemini API 请求失败 (${resp.status}): ${errBody.slice(0, 240)}`);
    }

    const data = await resp.json();
    rawText =
      data?.candidates?.[0]?.content?.parts
        ?.map((p: { text?: string }) => p.text ?? '')
        .join('') ?? '';
  } else {
    // OpenAI-compatible (GPT-4o / Qwen-VL / SiliconFlow / Ollama / etc.)
    const endpointBase = (settings.baseUrl.trim() || 'https://api.openai.com/v1').replace(
      /\/+$/,
      ''
    );
    const url = endpointBase.endsWith('/chat/completions')
      ? endpointBase
      : `${endpointBase}/chat/completions`;

    const resp = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${settings.apiKey.trim()}`,
      },
      body: JSON.stringify({
        model: settings.model.trim() || 'gpt-4o-mini',
        temperature: 0.2,
        max_tokens: 700,
        messages: [
          {
            role: 'user',
            content: [
              { type: 'text', text: prompt },
              {
                type: 'image_url',
                image_url: {
                  url: `data:${mimeType};base64,${base64}`,
                  detail: 'low',
                },
              },
            ],
          },
        ],
      }),
    });

    if (!resp.ok) {
      const errBody = await resp.text();
      throw new Error(`OpenAI 兼容接口请求失败 (${resp.status}): ${errBody.slice(0, 240)}`);
    }

    const data = await resp.json();
    const content = data?.choices?.[0]?.message?.content;
    rawText = typeof content === 'string' ? content : JSON.stringify(content ?? '');
  }

  const parsed = extractJsonObject(rawText);
  const threat =
    parsed.threatLevel === 'low' ||
    parsed.threatLevel === 'medium' ||
    parsed.threatLevel === 'high' ||
    parsed.threatLevel === 'critical'
      ? parsed.threatLevel
      : 'medium';

  return {
    timestamp: Date.now(),
    gameTimeSec,
    supplyStatus: parsed.supplyStatus || '未识别人口信息',
    resourceWarning: parsed.resourceWarning || '资源状态正常',
    workerStatus: parsed.workerStatus || '保持主副矿持续补农民',
    enemyStrategyGuess: parsed.enemyStrategyGuess || '暂未发现明确敌方建筑，建议保持侦查',
    predictedAttackTiming: parsed.predictedAttackTiming || '关注常规 4:30~5:15 关键时间点',
    missingActions: Array.isArray(parsed.missingActions)
      ? parsed.missingActions.map(String)
      : [],
    immediateAdvice: parsed.immediateAdvice || '保持运营节奏，继续补农民并及时侦查',
    threatLevel: threat,
    rawText,
    screenshotPreview: imageDataUrl,
  };
}

/**
 * Generates a realistic mock SC2 screenshot canvas on macOS/Web simulator
 * so users can test the Vision AI Coach pipeline without launching SC2.
 */
export function generateMockSc2Screenshot(
  gameTimeSec: number,
  matchup: string, race: Race
): string {
  const canvas = document.createElement('canvas');
  canvas.width = 960;
  canvas.height = 540;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  // Dark SC2 battlefield backdrop
  ctx.fillStyle = '#0d1520';
  ctx.fillRect(0, 0, 960, 540);

  // Terrain grid & minerals
  ctx.fillStyle = '#16253a';
  ctx.fillRect(40, 40, 880, 350);

  ctx.fillStyle = {P:'#eab308',T:'#5689cf',Z:'#9856cf'}[race];
  ctx.font = 'bold 14px monospace';
  ctx.fillText(RACES[race].english, 230, 260);
  ctx.beginPath();
  ctx.arc(260, 200, 38, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#22d3ee';
  ctx.beginPath();
  ctx.arc(260, 200, 16, 0, Math.PI * 2);
  ctx.fill();

  // Mineral patches
  for (let i = 0; i < 8; i++) {
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(110 + i * 24, 110 + (i % 2) * 14, 16, 10);
  }

  // Simulated scouted enemy units/buildings
  ctx.fillStyle = '#ef4444';
  ctx.fillRect(620, 140, 52, 42);
  ctx.fillRect(685, 140, 52, 42);
  ctx.fillStyle = '#fca5a5';
  ctx.font = 'bold 14px monospace';
  const enemyLabel =
    matchup.endsWith('vT')
      ? 'Enemy: 2x Barracks (TechLab) + Starport'
      : matchup.endsWith('vZ')
      ? 'Enemy: Roach Warren + Ravagers'
      : matchup === 'Custom' ? 'Training opponent' : 'Enemy: Dark Shrine / 3x Gate';
  ctx.fillText(enemyLabel, 560, 125);

  // Top-right SC2 Resource & Supply HUD
  ctx.fillStyle = 'rgba(2, 6, 23, 0.9)';
  ctx.fillRect(650, 8, 300, 36);
  ctx.fillStyle = '#38bdf8';
  ctx.font = 'bold 16px monospace';
  ctx.fillText('MIN: 685', 665, 31);
  ctx.fillStyle = '#4ade80';
  ctx.fillText('GAS: 240', 760, 31);
  ctx.fillStyle = '#f87171';
  ctx.fillText('45/46', 865, 31);

  // Idle worker badge (left side)
  ctx.fillStyle = '#f59e0b';
  ctx.fillRect(16, 320, 44, 44);
  ctx.fillStyle = '#000';
  ctx.font = 'bold 14px monospace';
  ctx.fillText('IDLE', 21, 340);
  ctx.fillText('2', 34, 357);

  // Bottom-left minimap + SC2 clock
  ctx.fillStyle = '#090d16';
  ctx.fillRect(16, 390, 140, 134);
  ctx.strokeStyle = '#334155';
  ctx.strokeRect(16, 390, 140, 134);
  ctx.fillStyle = '#22d3ee';
  ctx.fillRect(28, 490, 12, 12);
  ctx.fillStyle = '#ef4444';
  ctx.fillRect(128, 408, 14, 14);
  ctx.fillStyle = '#eab308';
  ctx.font = 'bold 13px monospace';
  ctx.fillText(formatGameTime(gameTimeSec), 168, 412);
  ctx.fillStyle = '#94a3b8';
  ctx.fillText(`SIMULATED ${matchup} FRAME`, 168, 434);

  return canvas.toDataURL('image/jpeg', 0.85);
}
