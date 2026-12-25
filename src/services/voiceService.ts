import { VoiceSettings } from '../types/coach';

class VoiceService {
  private lastSpokenText = '';
  private lastSpokenAt = 0;

  isSupported(): boolean {
    return typeof window !== 'undefined' && 'speechSynthesis' in window;
  }

  getChineseVoices(): SpeechSynthesisVoice[] {
    if (!this.isSupported()) return [];
    const voices = window.speechSynthesis.getVoices();
    const zh = voices.filter(
      (v) =>
        v.lang.toLowerCase().includes('zh') ||
        v.name.toLowerCase().includes('chinese') ||
        v.name.includes('中文') ||
        v.name.includes('Xiaoxiao') ||
        v.name.includes('Tingting')
    );
    return zh.length > 0 ? zh : voices;
  }

  speak(text: string, settings: VoiceSettings, priority: 'normal' | 'urgent' = 'normal') {
    if (!settings.enabled || !text.trim() || !this.isSupported()) return;

    const now = Date.now();
    // Deduplicate identical messages spoken within 4 seconds
    if (text === this.lastSpokenText && now - this.lastSpokenAt < 4000) {
      return;
    }

    this.lastSpokenText = text;
    this.lastSpokenAt = now;

    if (priority === 'urgent') {
      window.speechSynthesis.cancel();
    }

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'zh-CN';
    utterance.rate = Math.min(2, Math.max(0.6, settings.rate));
    utterance.pitch = Math.min(2, Math.max(0.5, settings.pitch));
    utterance.volume = Math.min(1, Math.max(0, settings.volume));

    const voices = window.speechSynthesis.getVoices();
    if (settings.voiceURI) {
      const selected = voices.find((v) => v.voiceURI === settings.voiceURI);
      if (selected) utterance.voice = selected;
    } else {
      const zhVoice = this.getChineseVoices()[0];
      if (zhVoice) utterance.voice = zhVoice;
    }

    window.speechSynthesis.speak(utterance);
  }

  stop() {
    if (this.isSupported()) {
      window.speechSynthesis.cancel();
    }
  }
}

export const voiceService = new VoiceService();
