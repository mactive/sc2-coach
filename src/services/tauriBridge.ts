import { Sc2GameState, VisionProvider } from '../types/coach';
import { ReplayFileItem } from '../types/replay';

export function isTauriEnv(): boolean {
  return typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window;
}

export async function setOverlayClickThrough(ignore: boolean): Promise<void> {
  if (!isTauriEnv()) return;
  const { invoke } = await import('@tauri-apps/api/core');
  await invoke('set_overlay_click_through', { ignore });
}

export async function toggleOverlayVisibility(): Promise<boolean> {
  if (!isTauriEnv()) return true;
  const { invoke } = await import('@tauri-apps/api/core');
  return invoke<boolean>('toggle_overlay_visibility');
}

export async function showOverlayWindow(visible: boolean): Promise<void> {
  if (!isTauriEnv()) return;
  const { invoke } = await import('@tauri-apps/api/core');
  await invoke('set_overlay_visible', { visible });
}

export async function quitApp(): Promise<void> {
  if (!isTauriEnv()) return;
  const { invoke } = await import('@tauri-apps/api/core');
  await invoke('quit_app');
}

export async function startOverlayDrag(): Promise<void> {
  if (!isTauriEnv()) return;
  const { getCurrentWindow } = await import('@tauri-apps/api/window');
  await getCurrentWindow().startDragging();
}

export type OverlayResizeDirection =
  | 'East'
  | 'North'
  | 'NorthEast'
  | 'NorthWest'
  | 'South'
  | 'SouthEast'
  | 'SouthWest'
  | 'West';

export async function startOverlayResize(direction: OverlayResizeDirection): Promise<void> {
  if (!isTauriEnv()) return;
  const { getCurrentWindow } = await import('@tauri-apps/api/window');
  await getCurrentWindow().startResizeDragging(direction);
}

export async function setOverlaySize(width: number, height: number): Promise<void> {
  if (!isTauriEnv()) return;
  const { invoke } = await import('@tauri-apps/api/core');
  await invoke('set_overlay_size', { width, height });
}

export async function captureGameScreen(maxWidth = 1280): Promise<string> {
  if (!isTauriEnv()) {
    throw new Error('当前在浏览器预览模式，请点击「上传/模拟游戏截图」进行测试；在 Tauri 桌面端可自动原生截屏。');
  }
  const { invoke } = await import('@tauri-apps/api/core');
  return invoke<string>('capture_screen_base64', { maxWidth });
}

export async function pollSc2ClientApi(preferredRace: string): Promise<Sc2GameState | null> {
  if (!isTauriEnv()) return null;
  const { invoke } = await import('@tauri-apps/api/core');
  return invoke<Sc2GameState | null>('poll_sc2_client_api', { preferredRace });
}

export async function invokeVisionProxy(payload: {
  provider: VisionProvider;
  apiKey: string;
  baseUrl: string;
  model: string;
  prompt: string;
  imageBase64: string;
  mimeType: string;
}): Promise<string> {
  const { invoke } = await import('@tauri-apps/api/core');
  return invoke<string>('vision_analyze_proxy', { payload });
}

export async function invokeTextLlmProxy(payload: {
  provider: VisionProvider;
  apiKey: string;
  baseUrl: string;
  model: string;
  prompt: string;
}): Promise<string> {
  const { invoke } = await import('@tauri-apps/api/core');
  return invoke<string>('text_llm_proxy', { payload });
}

export async function listRecentSc2Replays(limit = 20): Promise<ReplayFileItem[]> {
  if (!isTauriEnv()) return [];
  const { invoke } = await import('@tauri-apps/api/core');
  return invoke<ReplayFileItem[]>('list_recent_sc2_replays', { limit });
}

export async function readReplayFileBytes(path: string): Promise<Uint8Array> {
  const { invoke } = await import('@tauri-apps/api/core');
  const b64 = await invoke<string>('read_replay_file_base64', { path });
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    bytes[i] = bin.charCodeAt(i);
  }
  return bytes;
}

export async function emitCrossWindowEvent<T>(event: string, payload: T): Promise<void> {
  if (!isTauriEnv()) return;
  const { emit } = await import('@tauri-apps/api/event');
  await emit(event, payload);
}

export async function listenCrossWindowEvent<T>(
  event: string,
  handler: (payload: T) => void
): Promise<() => void> {
  if (!isTauriEnv()) return () => {};
  const { listen } = await import('@tauri-apps/api/event');
  const unlisten = await listen<T>(event, (e) => handler(e.payload));
  return unlisten;
}
