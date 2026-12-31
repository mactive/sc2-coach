use serde::{Deserialize, Serialize};
use std::time::Duration;

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
struct Sc2UiResponse {
    #[serde(default)]
    active_screens: Vec<String>,
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
struct Sc2Player {
    #[serde(default)]
    name: String,
    #[serde(default, rename = "type")]
    player_type: String,
    #[serde(default)]
    race: String,
    #[serde(default)]
    result: String,
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
struct Sc2GameResponse {
    #[serde(default)]
    is_replay: bool,
    #[serde(default)]
    display_time: f64,
    #[serde(default)]
    players: Vec<Sc2Player>,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Sc2GameState {
    pub source: String,
    pub in_game: bool,
    pub is_replay: bool,
    pub display_time: f64,
    pub player_race: String,
    pub opponent_race: String,
    pub detected_matchup: Option<String>,
    pub player_name: String,
    pub opponent_name: String,
}

fn normalize_race(raw: &str) -> &'static str {
    let lower = raw.to_lowercase();
    if lower.starts_with("prot") {
        "Prot"
    } else if lower.starts_with("terr") {
        "Terr"
    } else if lower.starts_with("zerg") {
        "Zerg"
    } else if lower.starts_with("rand") {
        "Random"
    } else {
        "Unknown"
    }
}

fn race_letter(race: &str) -> Option<char> {
    match race {
        "Prot" => Some('P'),
        "Terr" => Some('T'),
        "Zerg" => Some('Z'),
        _ => None,
    }
}

fn detect_matchup(player: &str, opponent: &str) -> Option<String> {
    Some(format!("{}v{}", race_letter(player)?, race_letter(opponent)?))
}

pub async fn fetch_sc2_state(preferred_race: &str) -> Option<Sc2GameState> {
    let client = reqwest::Client::builder()
        .timeout(Duration::from_millis(750))
        .build()
        .ok()?;

    let ui_resp = client
        .get("http://127.0.0.1:6119/ui")
        .send()
        .await
        .ok()?
        .json::<Sc2UiResponse>()
        .await
        .ok()?;

    let game_resp = client
        .get("http://127.0.0.1:6119/game")
        .send()
        .await
        .ok()?
        .json::<Sc2GameResponse>()
        .await
        .ok()?;

    let all_undecided = game_resp
        .players
        .iter()
        .any(|p| p.result.eq_ignore_ascii_case("Undecided") || p.result.is_empty());

    let in_game =
        ui_resp.active_screens.is_empty() && game_resp.display_time > 0.0 && all_undecided;

    // In PvP-style human matches the API has no local-player flag. Use the selected race.
    let (self_idx, self_player) = game_resp
        .players
        .iter()
        .enumerate()
        .find(|(_, p)| p.player_type.eq_ignore_ascii_case("user") && normalize_race(&p.race) == preferred_race)
        .or_else(|| {
            game_resp
                .players
                .iter()
                .enumerate()
                .find(|(_, p)| p.player_type.eq_ignore_ascii_case("user"))
        })
        .or_else(|| game_resp.players.first().map(|p| (0, p)))
        .map(|(i, p)| (Some(i), Some(p)))
        .unwrap_or((None, None));

    let opponent_player = game_resp
        .players
        .iter()
        .enumerate()
        .find(|(i, _)| Some(*i) != self_idx)
        .map(|(_, p)| p);

    let player_race = self_player
        .map(|p| normalize_race(&p.race))
        .unwrap_or("Unknown");
    let opponent_race = opponent_player
        .map(|p| normalize_race(&p.race))
        .unwrap_or("Unknown");

    let detected_matchup = detect_matchup(player_race, opponent_race);

    Some(Sc2GameState {
        source: "sc2-live".to_string(),
        in_game,
        is_replay: game_resp.is_replay,
        display_time: game_resp.display_time,
        player_race: player_race.to_string(),
        opponent_race: opponent_race.to_string(),
        detected_matchup,
        player_name: self_player.map(|p| p.name.clone()).unwrap_or_default(),
        opponent_name: opponent_player.map(|p| p.name.clone()).unwrap_or_default(),
    })
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn identifies_each_perspective() {
        for (race, code) in [("Prot", "P"), ("Terr", "T"), ("Zerg", "Z")] {
            for (other, opponent) in [("Prot", "P"), ("Terr", "T"), ("Zerg", "Z")] {
                assert_eq!(detect_matchup(race, other), Some(format!("{code}v{opponent}")));
            }
        }
        assert_eq!(detect_matchup("Terr", "Unknown"), None);
    }
}
