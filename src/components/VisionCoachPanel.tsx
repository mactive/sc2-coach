import React, { useRef } from 'react';
import {
  AlertTriangle,
  Brain,
  Camera,
  Image as ImageIcon,
  RotateCcw,
  Sparkles,
  Upload,
} from 'lucide-react';
import { DEFAULT_VISION_PROMPT } from '../data/defaultBuilds';
import {
  BuildOrder,
  CoachSettings,
  VisionAnalysisResult,
  VisionProvider,
} from '../types/coach';
import { isTauriEnv } from '../services/tauriBridge';

interface VisionCoachPanelProps {
  settings: CoachSettings;
  activeBuild: BuildOrder | undefined;
  latestVision: VisionAnalysisResult | null;
  visionLoading: boolean;
  visionError: string | null;
  onUpdateVision: (patch: Partial<CoachSettings['vision']>) => void;
  onAnalyzeLiveScreen: () => void;
  onAnalyzeCustomImage: (dataUrl: string) => void;
  onAnalyzeSimulatedFrame: () => void;
}

const PRESETS: {
  label: string;
  provider: VisionProvider;
  baseUrl: string;
  model: string;
  note: string;
}[] = [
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
    label: '阿里通义 Qwen-VL-Max / Plus',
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
    note: '本地免费隐私运行（API Key 随便填 ollama）',
  },
];

export const VisionCoachPanel: React.FC<VisionCoachPanelProps> = ({
  settings,
  latestVision,
  visionLoading,
  visionError,
  onUpdateVision,
  onAnalyzeLiveScreen,
  onAnalyzeCustomImage,
  onAnalyzeSimulatedFrame,
}) => {
  const fileRef = useRef<HTMLInputElement>(null);
  const { vision } = settings;

  const handleUploadImage = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onAnalyzeCustomImage(reader.result);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  return (
    <div className="h-full overflow-y-auto pr-1 space-y-4 text-xs">
      {/* Quick Model Presets */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-4 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm font-bold text-white">
            <Brain className="w-4 h-4 text-cyan-400" />
            <span>多模态视觉大模型配置 (识图判战术 / 查卡钱卡人口)</span>
          </div>
          <span className="text-[11px] text-slate-400">
            游戏中按 <kbd className="px-1.5 py-0.5 rounded bg-slate-800 text-amber-300">F9</kbd>{' '}
            随时一键截屏分析
          </span>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {PRESETS.map((p) => (
            <button
              key={p.label}
              onClick={() =>
                onUpdateVision({
                  provider: p.provider,
                  baseUrl: p.baseUrl,
                  model: p.model,
                })
              }
              className="px-2.5 py-1.5 rounded-lg bg-slate-950 hover:bg-slate-800 border border-slate-700 text-slate-200 text-[11px] transition text-left"
              title={p.note}
            >
              {p.label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
          <div>
            <label className="text-slate-400 block mb-1">接口协议</label>
            <select
              value={vision.provider}
              onChange={(e) =>
                onUpdateVision({ provider: e.target.value as VisionProvider })
              }
              className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-white"
            >
              <option value="openai">OpenAI 兼容 (/v1/chat/completions)</option>
              <option value="gemini">Google Gemini API (generateContent)</option>
            </select>
          </div>
          <div>
            <label className="text-slate-400 block mb-1">模型名称 (Model)</label>
            <input
              value={vision.model}
              onChange={(e) => onUpdateVision({ model: e.target.value })}
              placeholder="例如：gemini-2.5-flash / gpt-4o-mini / qwen-vl-plus"
              className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-white font-mono"
            />
          </div>
          <div>
            <label className="text-slate-400 block mb-1">API Base URL</label>
            <input
              value={vision.baseUrl}
              onChange={(e) => onUpdateVision({ baseUrl: e.target.value })}
              placeholder="https://api.openai.com/v1"
              className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-cyan-200 font-mono"
            />
          </div>
          <div>
            <label className="text-slate-400 block mb-1">API Key（仅保存在本机浏览器/桌面存储）</label>
            <input
              type="password"
              value={vision.apiKey}
              onChange={(e) => onUpdateVision({ apiKey: e.target.value })}
              placeholder="粘贴你的 API Key（本地 Ollama 可填 ollama）"
              className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-amber-200 font-mono"
            />
          </div>
        </div>

        {/* Auto-capture Interval */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-800">
          <label className="inline-flex items-center gap-2 cursor-pointer text-slate-200">
            <input
              type="checkbox"
              checked={vision.autoAnalyzeEnabled}
              onChange={(e) => onUpdateVision({ autoAnalyzeEnabled: e.target.checked })}
              className="accent-cyan-400"
            />
            <span>对局进行中自动定时截屏分析（检查卡钱、卡人口、漏农民与小地图异常）</span>
          </label>
          <div className="flex items-center gap-2">
            <span className="text-slate-400">间隔(秒):</span>
            <input
              type="number"
              min={20}
              max={180}
              value={vision.autoAnalyzeIntervalSec}
              onChange={(e) =>
                onUpdateVision({
                  autoAnalyzeIntervalSec: Math.max(20, Number(e.target.value)),
                })
              }
              className="w-16 px-2 py-1 rounded bg-slate-950 border border-slate-700 font-mono text-center"
            />
          </div>
        </div>
      </div>

      {/* Live Test Bench */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-sm font-bold text-white flex items-center gap-2">
            <Camera className="w-4 h-4 text-amber-400" />
            实时识图调试台
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={onAnalyzeLiveScreen}
              disabled={visionLoading}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-bold bg-cyan-500 hover:bg-cyan-400 text-slate-950 disabled:opacity-50"
            >
              <Camera className="w-3.5 h-3.5" />
              {isTauriEnv() ? '截取当前桌面并分析 (F9)' : '桌面截屏 (需 Tauri 客户端)'}
            </button>
            <button
              onClick={() => fileRef.current?.click()}
              disabled={visionLoading}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-semibold bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-100 disabled:opacity-50"
            >
              <Upload className="w-3.5 h-3.5" />
              上传星际2截图测试
            </button>
            <button
              onClick={onAnalyzeSimulatedFrame}
              disabled={visionLoading}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-semibold bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/50 text-amber-200 disabled:opacity-50"
            >
              <Sparkles className="w-3.5 h-3.5" />
              生成模拟游戏帧测试 API
            </button>
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleUploadImage}
            />
          </div>
        </div>

        {visionLoading && (
          <div className="p-3 rounded-lg bg-cyan-950/50 border border-cyan-500/40 text-cyan-200 animate-pulse">
            正在调用 {vision.model} 分析战局画面...
          </div>
        )}

        {visionError && !visionLoading && (
          <div className="p-3 rounded-lg bg-rose-950/60 border border-rose-500/60 text-rose-200 flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{visionError}</span>
          </div>
        )}

        {latestVision && (
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3 pt-1">
            {latestVision.screenshotPreview && (
              <div className="md:col-span-5">
                <div className="text-[11px] text-slate-400 mb-1 flex items-center gap-1">
                  <ImageIcon className="w-3 h-3" />
                  分析画面预览
                </div>
                <img
                  src={latestVision.screenshotPreview}
                  alt="Analyzed SC2 frame"
                  className="w-full rounded-lg border border-slate-700 object-cover"
                />
              </div>
            )}
            <div className={latestVision.screenshotPreview ? 'md:col-span-7 space-y-2' : 'md:col-span-12 space-y-2'}>
              <div className="p-2.5 rounded-lg bg-amber-500/15 border border-amber-400/50 text-amber-200 font-bold text-sm">
                🎙️ 语音指令：{latestVision.immediateAdvice}
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div className="p-2 rounded-lg bg-slate-950 border border-slate-800">
                  <div className="text-[10px] text-slate-400">人口状态</div>
                  <div className="text-slate-100 mt-0.5">{latestVision.supplyStatus}</div>
                </div>
                <div className="p-2 rounded-lg bg-slate-950 border border-slate-800">
                  <div className="text-[10px] text-slate-400">资源/卡钱警告</div>
                  <div className="text-slate-100 mt-0.5">{latestVision.resourceWarning}</div>
                </div>
                <div className="p-2 rounded-lg bg-slate-950 border border-slate-800">
                  <div className="text-[10px] text-slate-400">敌方战术研判</div>
                  <div className="text-cyan-200 mt-0.5">{latestVision.enemyStrategyGuess}</div>
                </div>
                <div className="p-2 rounded-lg bg-slate-950 border border-slate-800">
                  <div className="text-[10px] text-slate-400">预计进攻时间点</div>
                  <div className="text-rose-300 font-semibold mt-0.5">
                    {latestVision.predictedAttackTiming}
                  </div>
                </div>
              </div>
              <div className="p-2 rounded-lg bg-slate-950 border border-slate-800">
                <div className="text-[10px] text-slate-400">遗漏动作与农民状态</div>
                <div className="text-slate-200 mt-0.5">
                  {latestVision.workerStatus}
                  {latestVision.missingActions.length > 0 &&
                    ` · 建议立刻处理：${latestVision.missingActions.join('、')}`}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Custom Prompt Editor */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-4 space-y-2">
        <div className="flex items-center justify-between">
          <span className="font-bold text-slate-200">教练识图提示词 (Prompt)</span>
          <button
            onClick={() => onUpdateVision({ customPrompt: DEFAULT_VISION_PROMPT })}
            className="inline-flex items-center gap-1 text-[11px] text-amber-300 hover:text-amber-200"
          >
            <RotateCcw className="w-3 h-3" />
            恢复默认提示词
          </button>
        </div>
        <textarea
          rows={6}
          value={vision.customPrompt}
          onChange={(e) => onUpdateVision({ customPrompt: e.target.value })}
          className="w-full p-2.5 rounded-lg bg-slate-950 border border-slate-800 text-slate-300 font-mono text-[11px] leading-relaxed outline-none focus:border-cyan-400"
        />
      </div>
    </div>
  );
};
