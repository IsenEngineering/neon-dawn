use axum::{
    Json,
    extract::{Extension, Path, State},
    http::StatusCode,
};
use tracing::{Level, event};

use crate::{Etat, auth::Authentificated, inscriptions::Inscription};

/// inverse la validation d'un ticket (route authentifiée)
pub async fn handle(
    State(etat): State<Etat>,
    Extension(Authentificated { email }): Extension<Authentificated>,
    Path(id): Path<String>,
) -> Result<Json<Inscription>, (StatusCode, String)> {
    let mut inscriptions = etat.inscriptions.write().await;

    let ticket = inscriptions
        .inverser_validation(&id)
        .await
        .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?
        .ok_or((StatusCode::NOT_FOUND, "ticket introuvable".to_string()))?;

    event!(
        Level::INFO,
        "ticket {} valide={} (par {})",
        id,
        ticket.valide,
        email
    );

    Ok(Json(ticket))
}
