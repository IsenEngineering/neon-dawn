use std::collections::HashMap;

use crate::{
    Etat,
    satellites::{SatelliteError, TransformUpdate},
};
use axum::{
    Json,
    extract::{Path, State},
    http::StatusCode,
};

// PATCH /{token}/controller
/// update multiple given satellite's position and rotation
pub async fn handle(
    Path(token): Path<String>,
    State(mut etat): State<Etat>,
    Json(update): Json<HashMap<String, TransformUpdate>>,
) -> Result<(), (StatusCode, String)> {
    let team_id = etat.team_pool.id_from_token(&token).ok_or((
        StatusCode::UNAUTHORIZED,
        "L'équipe n'est pas valide".to_string(),
    ))?;

    etat.satellites_pool
        .update_transforms(team_id, update)
        .await
        .map_err(|e| match e {
            SatelliteError::NotFound => (StatusCode::NOT_FOUND, e.to_string()),
            _ => (StatusCode::BAD_REQUEST, e.to_string()),
        })
}
