import { Sc2GameState, VisionProvider } from '../types/coach';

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

export async function captureGameScreen(maxWidth = 1280): Promise<string> {
  if (!isTauriEnv()) {
    throw new Error('当前在浏览器预览模式，请点击「上传/模拟游戏截图」进行测试；在 Tauri 桌面端可自动原生截屏。');
  }
  const { invoke } = await import('@tauri-apps/api/core');
  return invoke<string>('capture_screen_base64', { maxWidth });
}

export async function pollSc2ClientApi(): Promise<Sc2GameState | null> {
  if (!isTauriEnv()) return null;
  const { invoke } = await import('@tauri-apps/api/core');
  return invoke<Sc2GameState | null>('poll_sc2_client_api');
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
