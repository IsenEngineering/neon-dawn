use axum::{
    Json,
    extract::{Path, State},
    http::StatusCode,
};

use crate::{Etat, inscriptions::Inscription};

pub async fn handle(
    State(etat): State<Etat>,
    Path(id): Path<String>,
) -> Result<Json<Inscription>, StatusCode> {
    let inscriptions = etat.inscriptions.read().await;

    inscriptions
        .ticket(id)
        .ok_or(StatusCode::NOT_FOUND)
        .and_then(|ticket| Ok(Json(ticket.clone())))
}
