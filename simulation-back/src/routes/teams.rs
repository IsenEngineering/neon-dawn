use crate::Etat;
use axum::{
    Json,
    extract::State,
    http::{HeaderMap, StatusCode, header::AUTHORIZATION},
};
use serde::Deserialize;
use tracing::{Level, event};

#[derive(Deserialize)]
pub struct NouvelleEquipe {
    pub token: String,
    pub team_id: String,
}

/// Enregistre une équipe et son token. Réservé à comm-back, authentifié par `SIMULATION_SECRET`.
pub async fn ajouter(
    headers: HeaderMap,
    State(etat): State<Etat>,
    Json(payload): Json<NouvelleEquipe>,
) -> Result<StatusCode, StatusCode> {
    if !secret_valide(&headers, &etat.secret) {
        return Err(StatusCode::UNAUTHORIZED);
    }
    if payload.token.is_empty() || payload.team_id.is_empty() {
        return Err(StatusCode::BAD_REQUEST);
    }

    match etat.team_pool.ajouter(payload.token, payload.team_id).await {
        Ok(true) => Ok(StatusCode::CREATED),
        Ok(false) => Err(StatusCode::CONFLICT),
        Err(e) => {
            event!(Level::ERROR, "TeamPool::ajouter {}", e);
            Err(StatusCode::INTERNAL_SERVER_ERROR)
        }
    }
}

/// Compare le secret présenté en `Authorization: Bearer` sans fuite temporelle.
pub(super) fn secret_valide(headers: &HeaderMap, secret: &str) -> bool {
    let Some(recu) = headers
        .get(AUTHORIZATION)
        .and_then(|valeur| valeur.to_str().ok())
        .and_then(|valeur| valeur.strip_prefix("Bearer "))
    else {
        return false;
    };

    recu.len() == secret.len()
        && recu
            .bytes()
            .zip(secret.bytes())
            .fold(0u8, |acc, (a, b)| acc | (a ^ b))
            == 0
}
