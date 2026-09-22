use axum::{Json, extract::State, http::StatusCode};

use crate::{Etat, inscriptions::Inscription};

pub async fn handle(
    State(etat): State<Etat>,
    Json(inscription): Json<Inscription>,
) -> Result<String, (StatusCode, String)> {
    let mut inscriptions = etat.inscriptions.write().await;

    inscriptions
        .nouvelle_inscription(inscription)
        .await
        .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))
}
