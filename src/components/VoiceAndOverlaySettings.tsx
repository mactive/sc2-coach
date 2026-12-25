import React, { useEffect, useState } from 'react';
import { Keyboard, Layers, Monitor, Volume2 } from 'lucide-react';
import { CoachSettings } from '../types/coach';
import { voiceService } from '../services/voiceService';

interface VoiceAndOverlaySettingsProps {
  settings: CoachSettings;
  isOverlayLocked: boolean;
  onUpdateVoice: (patch: Partial<CoachSettings['voice']>) => void;
  onUpdateOverlay: (patch: Partial<CoachSettings['overlay']>) => void;
  onToggleOverlayLock: () => void;
  onToggleOverlayVisible: () => void;
}

export const VoiceAndOverlaySettings: React.FC<VoiceAndOverlaySettingsProps> = ({
  settings,
  isOverlayLocked,
  onUpdateVoice,
  onUpdateOverlay,
  onToggleOverlayLock,
  onToggleOverlayVisible,
}) => {
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);

  useEffect(() => {
    const load = () => setVoices(voiceService.getChineseVoices());
    load();
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.onvoiceschanged = load;
    }
  }, []);

  return (
    <div className="h-full overflow-y-auto pr-1 space-y-4 text-xs">
      {/* Voice Settings */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-4 space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-sm font-bold text-white flex items-center gap-2">
            <Volume2 className="w-4 h-4 text-cyan-400" />
            语音教练播报设置 (零延迟本地 TTS)
          </span>
          <button
            onClick={() =>
              voiceService.speak(
                '16人口下第一个BG，立刻派农民去对面侦查，记得持续补农民！',
                settings.voice,
                'urgent'
              )
            }
            className="px-3 py-1 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-400/50 text-cyan-200 font-semibold"
          >
            试听语音播报
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div>
            <label className="text-slate-400 block mb-1">中文音色选择</label>
            <select
              value={settings.voice.voiceURI}
              onChange={(e) => onUpdateVoice({ voiceURI: e.target.value })}
              className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-white"
            >
              <option value="">自动选择系统中文语音（Windows Xiaoxiao / macOS Tingting）</option>
              {voices.map((v) => (
                <option key={v.voiceURI} value={v.voiceURI}>
                  {v.name} ({v.lang})
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-slate-400 block mb-1">
                语速: {settings.voice.rate.toFixed(2)}x
              </label>
              <input
                type="range"
                min={0.8}
                max={1.6}
                step={0.05}
                value={settings.voice.rate}
                onChange={(e) => onUpdateVoice({ rate: Number(e.target.value) })}
                className="w-full accent-cyan-400"
              />
            </div>
            <div>
              <label className="text-slate-400 block mb-1">
                音量: {Math.round(settings.voice.volume * 100)}%
              </label>
              <input
                type="range"
                min={0.1}
                max={1}
                step={0.05}
                value={settings.voice.volume}
                onChange={(e) => onUpdateVoice({ volume: Number(e.target.value) })}
                className="w-full accent-amber-400"
              />
            </div>
          </div>
        </div>

        <div className="flex flex-wrap gap-4 pt-2 border-t border-slate-800">
          <label className="inline-flex items-center gap-1.5 cursor-pointer">
            <input
              type="checkbox"
              checked={settings.voice.enabled}
              onChange={(e) => onUpdateVoice({ enabled: e.target.checked })}
              className="accent-cyan-400"
            />
            总语音开关
          </label>
          <label className="inline-flex items-center gap-1.5 cursor-pointer">
            <input
              type="checkbox"
              checked={settings.voice.speakBuildSteps}
              onChange={(e) => onUpdateVoice({ speakBuildSteps: e.target.checked })}
              className="accent-cyan-400"
            />
            播报战术节点
          </label>
          <label className="inline-flex items-center gap-1.5 cursor-pointer">
            <input
              type="checkbox"
              checked={settings.voice.speakMacroLoops}
              onChange={(e) => onUpdateVoice({ speakMacroLoops: e.target.checked })}
              className="accent-emerald-400"
            />
            播报补农/加速/水晶循环
          </label>
          <label className="inline-flex items-center gap-1.5 cursor-pointer">
            <input
              type="checkbox"
              checked={settings.voice.speakThreats}
              onChange={(e) => onUpdateVoice({ speakThreats: e.target.checked })}
              className="accent-rose-400"
            />
            播报敌方进攻时间点预警
          </label>
          <label className="inline-flex items-center gap-1.5 cursor-pointer">
            <input
              type="checkbox"
              checked={settings.voice.speakVisionAdvice}
              onChange={(e) => onUpdateVoice({ speakVisionAdvice: e.target.checked })}
              className="accent-amber-400"
            />
            播报 AI 识图建议
          </label>
        </div>
      </div>

      {/* Overlay Controls */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-4 space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-sm font-bold text-white flex items-center gap-2">
            <Layers className="w-4 h-4 text-amber-400" />
            Windows 屏幕最顶层 HUD 悬浮窗设置
          </span>
          <div className="flex items-center gap-2">
            <button
              onClick={onToggleOverlayLock}
              className={`px-3 py-1 rounded-lg font-semibold border ${
                isOverlayLocked
                  ? 'bg-cyan-500/20 border-cyan-400 text-cyan-200'
                  : 'bg-amber-500/20 border-amber-400 text-amber-200'
              }`}
            >
              {isOverlayLocked ? '当前：已穿透锁定 (F8解锁)' : '当前：可拖动 (点此锁定穿透)'}
            </button>
            <button
              onClick={onToggleOverlayVisible}
              className="px-3 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200"
            >
              显示/隐藏悬浮窗 (F6)
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="text-slate-400 block mb-1">
              悬浮窗背景不透明度: {Math.round(settings.overlay.opacity * 100)}%
            </label>
            <input
              type="range"
              min={0.45}
              max={0.98}
              step={0.02}
              value={settings.overlay.opacity}
              onChange={(e) => onUpdateOverlay({ opacity: Number(e.target.value) })}
              className="w-full accent-amber-400"
            />
          </div>
          <div className="flex flex-wrap gap-3 items-center">
            <label className="inline-flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={settings.overlay.autoSwitchBuildOnMatchStart}
                onChange={(e) =>
                  onUpdateOverlay({ autoSwitchBuildOnMatchStart: e.target.checked })
                }
                className="accent-cyan-400"
              />
              开局自动按对手种族切换 PvT/PvZ/PvP 战术
            </label>
            <label className="inline-flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={settings.overlay.compactMode}
                onChange={(e) => onUpdateOverlay({ compactMode: e.target.checked })}
                className="accent-cyan-400"
              />
              极简紧凑模式（更少遮挡画面）
            </label>
            <label className="inline-flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={settings.overlay.showMacroBar}
                onChange={(e) => onUpdateOverlay({ showMacroBar: e.target.checked })}
                className="accent-emerald-400"
              />
              显示补农运营条
            </label>
            <label className="inline-flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={settings.overlay.showVisionCard}
                onChange={(e) => onUpdateOverlay({ showVisionCard: e.target.checked })}
                className="accent-indigo-400"
              />
              显示 AI 识图卡片
            </label>
          </div>
        </div>
      </div>

      {/* Hotkeys & Windows SC2 Setup Guide */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-4 space-y-2">
          <div className="text-sm font-bold text-white flex items-center gap-2">
            <Keyboard className="w-4 h-4 text-cyan-400" />
            游戏内全局热键 (Windows 全程响应)
          </div>
          <ul className="space-y-1.5 text-slate-300">
            <li className="flex justify-between">
              <span>锁定 / 解锁鼠标穿透（拖动位置后按此锁定）</span>
              <kbd className="px-2 py-0.5 rounded bg-slate-800 text-amber-300 font-mono">F8</kbd>
            </li>
            <li className="flex justify-between">
              <span>一键截屏 + 多模态大模型分析战术并语音播报</span>
              <kbd className="px-2 py-0.5 rounded bg-slate-800 text-cyan-300 font-mono">F9</kbd>
            </li>
            <li className="flex justify-between">
              <span>手动计时 / 模拟器 启动与暂停</span>
              <kbd className="px-2 py-0.5 rounded bg-slate-800 text-slate-200 font-mono">F7</kbd>
            </li>
            <li className="flex justify-between">
              <span>临时隐藏 / 显示 HUD 悬浮窗</span>
              <kbd className="px-2 py-0.5 rounded bg-slate-800 text-slate-200 font-mono">F6</kbd>
            </li>
          </ul>
        </div>

        <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-4 space-y-2">
          <div className="text-sm font-bold text-white flex items-center gap-2">
            <Monitor className="w-4 h-4 text-emerald-400" />
            Windows 实战必看（零封号风险原理）
          </div>
          <ol className="list-decimal list-inside space-y-1 text-slate-300 leading-relaxed">
            <li>
              在星际争霸2「选项 → 图像 → 显示模式」选择{' '}
              <strong className="text-amber-300">窗口模式 (全屏) / 无边框窗口</strong>
              ，确保置顶悬浮窗稳定压在游戏最顶层。
            </li>
            <li>
              程序通过暴雪官方内置的 <code className="text-cyan-300">localhost:6119</code>{' '}
              客户端接口同步精确游戏时间与对手种族，<strong>不读取内存、不注入 DirectX</strong>，完全安全合规。
            </li>
            <li>
              拖好悬浮窗位置后按 <kbd className="px-1 bg-slate-800 rounded text-amber-300">F8</kbd>{' '}
              开启鼠标穿透，框选部队或点击小地图完全不会被悬浮窗挡住。
            </li>
          </ol>
        </div>
      </div>
    </div>
  );
};
