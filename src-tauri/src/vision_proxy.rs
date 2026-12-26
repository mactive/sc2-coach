use serde::Deserialize;
use serde_json::{json, Value};
use std::time::Duration;

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct VisionProxyPayload {
    pub provider: String,
    pub api_key: String,
    pub base_url: String,
    pub model: String,
    pub prompt: String,
    pub image_base64: String,
    pub mime_type: String,
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct TextLlmPayload {
    pub provider: String,
    pub api_key: String,
    pub base_url: String,
    pub model: String,
    pub prompt: String,
}

pub async fn call_text_llm(payload: TextLlmPayload) -> Result<String, String> {
    let client = reqwest::Client::builder()
        .timeout(Duration::from_secs(60))
        .build()
        .map_err(|e| format!("初始化 HTTP 客户端失败: {e}"))?;

    if payload.provider == "gemini" {
        let base = if payload.base_url.trim().is_empty() {
            "https://generativelanguage.googleapis.com/v1beta"
        } else {
            payload.base_url.trim().trim_end_matches('/')
        };
        let model = if payload.model.trim().is_empty() {
            "gemini-2.5-flash"
        } else {
            payload.model.trim()
        };
        let url = format!(
            "{base}/models/{model}:generateContent?key={}",
            payload.api_key.trim()
        );
        let body = json!({
            "contents": [{ "parts": [{ "text": payload.prompt }] }],
            "generationConfig": { "temperature": 0.35 }
        });
        let resp = client
            .post(&url)
            .header("Content-Type", "application/json")
            .json(&body)
            .send()
            .await
            .map_err(|e| format!("Gemini 复盘请求失败: {e}"))?;
        let status = resp.status();
        let text = resp
            .text()
            .await
            .map_err(|e| format!("读取 Gemini 响应失败: {e}"))?;
        if !status.is_success() {
            return Err(format!(
                "Gemini API 错误 ({status}): {}",
                &text.chars().take(240).collect::<String>()
            ));
        }
        let parsed: Value =
            serde_json::from_str(&text).map_err(|e| format!("解析响应 JSON 失败: {e}"))?;
        let mut combined = String::new();
        if let Some(parts) = parsed["candidates"][0]["content"]["parts"].as_array() {
            for part in parts {
                if let Some(t) = part["text"].as_str() {
                    combined.push_str(t);
                }
            }
        }
        return Ok(combined);
    }

    let base = if payload.base_url.trim().is_empty() {
        "https://api.openai.com/v1"
    } else {
        payload.base_url.trim().trim_end_matches('/')
    };
    let url = if base.ends_with("/chat/completions") {
        base.to_string()
    } else {
        format!("{base}/chat/completions")
    };
    let model = if payload.model.trim().is_empty() {
        "gpt-4o-mini"
    } else {
        payload.model.trim()
    };

    let body = json!({
        "model": model,
        "temperature": 0.35,
        "max_tokens": 1200,
        "messages": [{ "role": "user", "content": payload.prompt }]
    });

    let resp = client
        .post(&url)
        .header("Content-Type", "application/json")
        .header("Authorization", format!("Bearer {}", payload.api_key.trim()))
        .json(&body)
        .send()
        .await
        .map_err(|e| format!("大模型复盘请求失败: {e}"))?;
    let status = resp.status();
    let text = resp
        .text()
        .await
        .map_err(|e| format!("读取响应失败: {e}"))?;
    if !status.is_success() {
        return Err(format!(
            "大模型接口错误 ({status}): {}",
            &text.chars().take(240).collect::<String>()
        ));
    }
    let parsed: Value =
        serde_json::from_str(&text).map_err(|e| format!("解析 JSON 失败: {e}"))?;
    Ok(parsed["choices"][0]["message"]["content"]
        .as_str()
        .unwrap_or_default()
        .to_string())
}

pub async fn call_vision_llm(payload: VisionProxyPayload) -> Result<String, String> {
    let client = reqwest::Client::builder()
        .timeout(Duration::from_secs(45))
        .build()
        .map_err(|e| format!("初始化 HTTP 客户端失败: {e}"))?;

    if payload.provider == "gemini" {
        let base = if payload.base_url.trim().is_empty() {
            "https://generativelanguage.googleapis.com/v1beta"
        } else {
            payload.base_url.trim().trim_end_matches('/')
        };
        let model = if payload.model.trim().is_empty() {
            "gemini-2.5-flash"
        } else {
            payload.model.trim()
        };
        let url = format!("{base}/models/{model}:generateContent?key={}", payload.api_key.trim());

        let body = json!({
            "contents": [{
                "parts": [
                    { "text": payload.prompt },
                    {
                        "inlineData": {
                            "mimeType": payload.mime_type,
                            "data": payload.image_base64
                        }
                    }
                ]
            }],
            "generationConfig": {
                "temperature": 0.2,
                "responseMimeType": "application/json"
            }
        });

        let resp = client
            .post(&url)
            .header("Content-Type", "application/json")
            .json(&body)
            .send()
            .await
            .map_err(|e| format!("Gemini 网络请求失败: {e}"))?;

        let status = resp.status();
        let text = resp
            .text()
            .await
            .map_err(|e| format!("读取 Gemini 响应失败: {e}"))?;

        if !status.is_success() {
            return Err(format!("Gemini API 返回错误 ({status}): {}", &text.chars().take(280).collect::<String>()));
        }

        let parsed: Value =
            serde_json::from_str(&text).map_err(|e| format!("解析 Gemini JSON 失败: {e}"))?;

        let mut combined = String::new();
        if let Some(parts) = parsed["candidates"][0]["content"]["parts"].as_array() {
            for part in parts {
                if let Some(t) = part["text"].as_str() {
                    combined.push_str(t);
                }
            }
        }
        if combined.is_empty() {
            return Err(format!("Gemini 返回内容为空: {}", &text.chars().take(240).collect::<String>()));
        }
        Ok(combined)
    } else {
        // OpenAI-compatible (/v1/chat/completions)
        let base = if payload.base_url.trim().is_empty() {
            "https://api.openai.com/v1"
        } else {
            payload.base_url.trim().trim_end_matches('/')
        };
        let url = if base.ends_with("/chat/completions") {
            base.to_string()
        } else {
            format!("{base}/chat/completions")
        };
        let model = if payload.model.trim().is_empty() {
            "gpt-4o-mini"
        } else {
            payload.model.trim()
        };

        let image_url = format!("data:{};base64,{}", payload.mime_type, payload.image_base64);

        let body = json!({
            "model": model,
            "temperature": 0.2,
            "max_tokens": 700,
            "messages": [{
                "role": "user",
                "content": [
                    { "type": "text", "text": payload.prompt },
                    {
                        "type": "image_url",
                        "image_url": {
                            "url": image_url,
                            "detail": "low"
                        }
                    }
                ]
            }]
        });

        let resp = client
            .post(&url)
            .header("Content-Type", "application/json")
            .header("Authorization", format!("Bearer {}", payload.api_key.trim()))
            .json(&body)
            .send()
            .await
            .map_err(|e| format!("大模型接口请求失败: {e}"))?;

        let status = resp.status();
        let text = resp
            .text()
            .await
            .map_err(|e| format!("读取大模型响应失败: {e}"))?;

        if !status.is_success() {
            return Err(format!(
                "OpenAI 兼容接口返回错误 ({status}): {}",
                &text.chars().take(280).collect::<String>()
            ));
        }

        let parsed: Value =
            serde_json::from_str(&text).map_err(|e| format!("解析响应 JSON 失败: {e}"))?;

        let content = &parsed["choices"][0]["message"]["content"];
        if let Some(s) = content.as_str() {
            Ok(s.to_string())
        } else {
            Err(format!(
                "响应中未找到 message.content: {}",
                &text.chars().take(240).collect::<String>()
            ))
        }
    }
}
