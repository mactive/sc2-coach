mod replay_files;
mod sc2_api;
mod screen_capture;
mod vision_proxy;

use replay_files::ReplayFileItem;
use sc2_api::Sc2GameState;
use std::sync::atomic::{AtomicBool, Ordering};
use tauri::{AppHandle, Emitter, Manager, State};
use vision_proxy::{TextLlmPayload, VisionProxyPayload};

struct OverlayLockState(AtomicBool);

#[tauri::command]
async fn poll_sc2_client_api(preferred_race: String) -> Option<Sc2GameState> {
    sc2_api::fetch_sc2_state(&preferred_race).await
}

#[tauri::command]
async fn capture_screen_base64(max_width: Option<u32>) -> Result<String, String> {
    let width = max_width.unwrap_or(1280);
    tokio::task::spawn_blocking(move || screen_capture::capture_primary_monitor_jpeg_base64(width))
        .await
        .map_err(|e| format!("截屏任务异常: {e}"))?
}

#[tauri::command]
async fn vision_analyze_proxy(payload: VisionProxyPayload) -> Result<String, String> {
    vision_proxy::call_vision_llm(payload).await
}

#[tauri::command]
async fn text_llm_proxy(payload: TextLlmPayload) -> Result<String, String> {
    vision_proxy::call_text_llm(payload).await
}

#[tauri::command]
fn list_recent_sc2_replays(limit: Option<usize>) -> Vec<ReplayFileItem> {
    replay_files::list_recent_replays(limit.unwrap_or(20))
}

#[tauri::command]
fn read_replay_file_base64(path: String) -> Result<String, String> {
    replay_files::read_replay_base64(&path)
}

#[tauri::command]
fn set_overlay_click_through(
    app: AppHandle,
    state: State<'_, OverlayLockState>,
    ignore: bool,
) -> Result<(), String> {
    state.0.store(ignore, Ordering::SeqCst);
    if let Some(overlay) = app.get_webview_window("overlay") {
        overlay
            .set_ignore_cursor_events(ignore)
            .map_err(|e| e.to_string())?;
        let _ = overlay.set_always_on_top(true);
    }
    let _ = app.emit("coach://overlay-lock-changed", ignore);
    Ok(())
}

#[tauri::command]
fn set_overlay_visible(app: AppHandle, visible: bool) -> Result<(), String> {
    if let Some(overlay) = app.get_webview_window("overlay") {
        if visible {
            overlay.show().map_err(|e| e.to_string())?;
            let _ = overlay.set_always_on_top(true);
        } else {
            overlay.hide().map_err(|e| e.to_string())?;
        }
    }
    Ok(())
}

#[tauri::command]
fn toggle_overlay_visibility(app: AppHandle) -> Result<bool, String> {
    if let Some(overlay) = app.get_webview_window("overlay") {
        let currently_visible = overlay.is_visible().unwrap_or(true);
        let next = !currently_visible;
        if next {
            overlay.show().map_err(|e| e.to_string())?;
            let _ = overlay.set_always_on_top(true);
        } else {
            overlay.hide().map_err(|e| e.to_string())?;
        }
        return Ok(next);
    }
    Ok(false)
}

#[tauri::command]
fn set_overlay_size(app: AppHandle, width: f64, height: f64) -> Result<(), String> {
    if let Some(overlay) = app.get_webview_window("overlay") {
        let w = width.clamp(300.0, 760.0);
        let h = height.clamp(360.0, 1100.0);
        overlay
            .set_size(tauri::LogicalSize::new(w, h))
            .map_err(|e| e.to_string())?;
    }
    Ok(())
}

#[tauri::command]
fn quit_app(app: AppHandle) {
    app.exit(0);
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .manage(OverlayLockState(AtomicBool::new(false)))
        .on_window_event(|window, event| {
            if window.label() == "main" {
                if let tauri::WindowEvent::CloseRequested { .. }
                | tauri::WindowEvent::Destroyed = event
                {
                    window.app_handle().exit(0);
                }
            }
        })
        .invoke_handler(tauri::generate_handler![
            poll_sc2_client_api,
            capture_screen_base64,
            vision_analyze_proxy,
            text_llm_proxy,
            list_recent_sc2_replays,
            read_replay_file_base64,
            set_overlay_click_through,
            set_overlay_visible,
            toggle_overlay_visibility,
            set_overlay_size,
            quit_app,
        ])
        .setup(|app| {
            // Ensure overlay window stays strictly on top on Windows/macOS
            if let Some(overlay) = app.get_webview_window("overlay") {
                let _ = overlay.set_always_on_top(true);
            }

            #[cfg(desktop)]
            {
                use tauri_plugin_global_shortcut::{Code, Shortcut, ShortcutState};

                let f6 = Shortcut::new(None, Code::F6);
                let f7 = Shortcut::new(None, Code::F7);
                let f8 = Shortcut::new(None, Code::F8);
                let f9 = Shortcut::new(None, Code::F9);

                if let Ok(builder) = tauri_plugin_global_shortcut::Builder::new()
                    .with_shortcuts([f6, f7, f8, f9])
                {
                    let _ = app.handle().plugin(
                        builder
                            .with_handler(move |app_handle, shortcut, event| {
                                if event.state() != ShortcutState::Pressed {
                                    return;
                                }
                                if shortcut == &f6 {
                                    if let Some(overlay) = app_handle.get_webview_window("overlay")
                                    {
                                        let visible = overlay.is_visible().unwrap_or(true);
                                        if visible {
                                            let _ = overlay.hide();
                                        } else {
                                            let _ = overlay.show();
                                            let _ = overlay.set_always_on_top(true);
                                        }
                                    }
                                    let _ = app_handle.emit("coach://hotkey", "toggle_overlay");
                                } else if shortcut == &f7 {
                                    let _ = app_handle.emit("coach://hotkey", "toggle_timer");
                                } else if shortcut == &f8 {
                                    let lock_state = app_handle.state::<OverlayLockState>();
                                    let next_locked = !lock_state.0.load(Ordering::SeqCst);
                                    lock_state.0.store(next_locked, Ordering::SeqCst);
                                    if let Some(overlay) = app_handle.get_webview_window("overlay")
                                    {
                                        let _ = overlay.set_ignore_cursor_events(next_locked);
                                        let _ = overlay.set_always_on_top(true);
                                    }
                                    let _ =
                                        app_handle.emit("coach://overlay-lock-changed", next_locked);
                                    let _ =
                                        app_handle.emit("coach://hotkey", "toggle_click_through");
                                } else if shortcut == &f9 {
                                    let _ = app_handle.emit("coach://hotkey", "analyze_screen");
                                }
                            })
                            .build(),
                    );
                }
            }

            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("error while running SC2 Coach");
}
