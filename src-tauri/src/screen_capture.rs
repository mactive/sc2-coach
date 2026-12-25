use base64::{engine::general_purpose, Engine as _};
use image::{imageops::FilterType, DynamicImage, ImageFormat};
use std::io::Cursor;
use xcap::Monitor;

pub fn capture_primary_monitor_jpeg_base64(max_width: u32) -> Result<String, String> {
    let monitors = Monitor::all().map_err(|e| format!("枚举显示器失败: {e}"))?;
    let monitor = monitors
        .into_iter()
        .find(|m| m.is_primary().unwrap_or(false))
        .or_else(|| Monitor::all().ok().and_then(|mut list| list.drain(..).next()))
        .ok_or_else(|| "未检测到可用显示器".to_string())?;

    let rgba_img = monitor
        .capture_image()
        .map_err(|e| format!("截取屏幕画面失败: {e}"))?;

    let mut dyn_img = DynamicImage::ImageRgba8(rgba_img);
    let target_max = max_width.clamp(640, 2560);
    if dyn_img.width() > target_max {
        let new_height = (dyn_img.height() as f64 * (target_max as f64 / dyn_img.width() as f64))
            .round() as u32;
        dyn_img = dyn_img.resize(target_max, new_height.max(1), FilterType::Triangle);
    }

    // JPEG does not support alpha channel; convert RGBA -> RGB8 first.
    let rgb_img = dyn_img.to_rgb8();
    let mut buffer = Cursor::new(Vec::new());
    DynamicImage::ImageRgb8(rgb_img)
        .write_to(&mut buffer, ImageFormat::Jpeg)
        .map_err(|e| format!("JPEG 编码失败: {e}"))?;

    let encoded = general_purpose::STANDARD.encode(buffer.into_inner());
    Ok(format!("data:image/jpeg;base64,{encoded}"))
}
