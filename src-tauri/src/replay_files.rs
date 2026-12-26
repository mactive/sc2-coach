use base64::{engine::general_purpose, Engine as _};
use serde::Serialize;
use std::fs;
use std::path::{Path, PathBuf};
use std::time::UNIX_EPOCH;

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ReplayFileItem {
    pub name: String,
    pub path: String,
    pub size_bytes: u64,
    pub modified_ms: u64,
}

fn collect_replays_recursive(dir: &Path, depth: usize, out: &mut Vec<ReplayFileItem>) {
    if depth > 6 {
        return;
    }
    let Ok(entries) = fs::read_dir(dir) else {
        return;
    };
    for entry in entries.flatten() {
        let path = entry.path();
        if path.is_dir() {
            collect_replays_recursive(&path, depth + 1, out);
        } else if let Some(ext) = path.extension().and_then(|e| e.to_str()) {
            if ext.eq_ignore_ascii_case("SC2Replay") {
                if let Ok(meta) = entry.metadata() {
                    let modified_ms = meta
                        .modified()
                        .ok()
                        .and_then(|t| t.duration_since(UNIX_EPOCH).ok())
                        .map(|d| d.as_millis() as u64)
                        .unwrap_or(0);
                    let name = path
                        .file_name()
                        .and_then(|n| n.to_str())
                        .unwrap_or("replay.SC2Replay")
                        .to_string();
                    out.push(ReplayFileItem {
                        name,
                        path: path.to_string_lossy().to_string(),
                        size_bytes: meta.len(),
                        modified_ms,
                    });
                }
            }
        }
    }
}

fn candidate_replay_roots() -> Vec<PathBuf> {
    let mut roots = Vec::new();
    #[cfg(target_os = "windows")]
    {
        if let Ok(profile) = std::env::var("USERPROFILE") {
            let p = PathBuf::from(&profile);
            roots.push(p.join("Documents").join("StarCraft II").join("Accounts"));
            roots.push(
                p.join("OneDrive")
                    .join("Documents")
                    .join("StarCraft II")
                    .join("Accounts"),
            );
            roots.push(p.join("Documents").join("StarCraft II").join("Replays"));
        }
    }
    #[cfg(target_os = "macos")]
    {
        if let Ok(home) = std::env::var("HOME") {
            let h = PathBuf::from(&home);
            roots.push(
                h.join("Library")
                    .join("Application Support")
                    .join("Blizzard")
                    .join("StarCraft II")
                    .join("Accounts"),
            );
        }
    }
    #[cfg(target_os = "linux")]
    {
        if let Ok(home) = std::env::var("HOME") {
            roots.push(PathBuf::from(&home).join("Documents").join("StarCraft II"));
        }
    }
    roots
}

pub fn list_recent_replays(limit: usize) -> Vec<ReplayFileItem> {
    let mut found = Vec::new();
    for root in candidate_replay_roots() {
        if root.exists() {
            collect_replays_recursive(&root, 0, &mut found);
        }
    }
    found.sort_by(|a, b| b.modified_ms.cmp(&a.modified_ms));
    found.truncate(limit.clamp(1, 50));
    found
}

pub fn read_replay_base64(path_str: &str) -> Result<String, String> {
    let path = Path::new(path_str);
    let ext = path
        .extension()
        .and_then(|e| e.to_str())
        .unwrap_or_default();
    if !ext.eq_ignore_ascii_case("SC2Replay") {
        return Err("仅支持读取 .SC2Replay 录像文件".to_string());
    }
    let meta = fs::metadata(path).map_err(|e| format!("无法访问录像文件: {e}"))?;
    if meta.len() > 15 * 1024 * 1024 {
        return Err("录像文件超过 15MB 限制".to_string());
    }
    let bytes = fs::read(path).map_err(|e| format!("读取录像失败: {e}"))?;
    Ok(general_purpose::STANDARD.encode(bytes))
}
