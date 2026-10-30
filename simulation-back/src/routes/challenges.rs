use crate::Etat;
use axum::{
    Json,
    extract::{Path, State},
    http::{HeaderMap, StatusCode},
};
use serde::Serialize;
use tracing::{Level, event};

use super::teams::secret_valide;

#[derive(Serialize)]
pub struct Progression {
    pub team_id: String,
    pub bits: u64,
    pub completed: u32,
}

#[derive(Serialize)]
pub struct Bascule {
    pub checked: bool,
}

/// Renvoie les défis complétés par une équipe. Réservé à comm-back, authentifié par `SIMULATION_SECRET`.
pub async fn lire(
    headers: HeaderMap,
    State(etat): State<Etat>,
    Path(token): Path<String>,
) -> Result<Json<Progression>, StatusCode> {
    let team_id = autoriser(&headers, &etat, &token).await?;

    let progress = etat.challenges.lock().unwrap_or_else(|e| e.into_inner());
    Ok(Json(Progression {
        bits: progress.team_bits(&team_id),
        completed: progress.completed_count(&team_id),
        team_id,
    }))
}

/// Marque un défi comme complété. Réservé à comm-back, authentifié par `SIMULATION_SECRET`.
pub async fn cocher(
    headers: HeaderMap,
    State(etat): State<Etat>,
    Path((token, challenge)): Path<(String, u8)>,
) -> Result<StatusCode, StatusCode> {
    let team_id = autoriser(&headers, &etat, &token).await?;

    etat.challenges
        .lock()
        .unwrap_or_else(|e| e.into_inner())
        .check_challenge(challenge, &team_id)
        .map_err(|_| StatusCode::BAD_REQUEST)?;
    Ok(StatusCode::NO_CONTENT)
}

/// Marque un défi comme non complété. Réservé à comm-back, authentifié par `SIMULATION_SECRET`.
pub async fn decocher(
    headers: HeaderMap,
    State(etat): State<Etat>,
    Path((token, challenge)): Path<(String, u8)>,
) -> Result<StatusCode, StatusCode> {
    let team_id = autoriser(&headers, &etat, &token).await?;

    etat.challenges
        .lock()
        .unwrap_or_else(|e| e.into_inner())
        .uncheck_challenge(challenge, &team_id)
        .map_err(|_| StatusCode::BAD_REQUEST)?;
    Ok(StatusCode::NO_CONTENT)
}

/// Inverse l'état d'un défi et renvoie le nouvel état. Réservé à comm-back, authentifié par `SIMULATION_SECRET`.
pub async fn basculer(
    headers: HeaderMap,
    State(etat): State<Etat>,
    Path((token, challenge)): Path<(String, u8)>,
) -> Result<Json<Bascule>, StatusCode> {
    let team_id = autoriser(&headers, &etat, &token).await?;

    let checked = etat
        .challenges
        .lock()
        .unwrap_or_else(|e| e.into_inner())
        .toggle_challenge(challenge, &team_id)
        .map_err(|_| StatusCode::BAD_REQUEST)?;
    Ok(Json(Bascule { checked }))
}

/// Vérifie le secret puis résout le token de l'équipe en `team_id` via le `team_pool`.
async fn autoriser(headers: &HeaderMap, etat: &Etat, token: &str) -> Result<String, StatusCode> {
    if !secret_valide(headers, &etat.secret) {
        return Err(StatusCode::UNAUTHORIZED);
    }
    match etat.team_pool.id_from_token(token).await {
        Some(team_id) => Ok(team_id),
        None => {
            event!(Level::WARN, "challenge request for unknown team token");
            Err(StatusCode::NOT_FOUND)
        }
    }
}
