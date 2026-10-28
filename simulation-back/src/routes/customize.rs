use crate::{
    Etat,
    satellites::{AppearanceUpdate, SatelliteError},
};
use axum::{
    Json,
    extract::{Path, State},
    http::StatusCode,
};

/// Update a given satellite's apperance (name, color) + 1s cooldown
pub async fn handle(
    Path((token, name)): Path<(String, String)>,
    State(mut etat): State<Etat>,
    Json(update): Json<AppearanceUpdate>,
) -> Result<(), (StatusCode, String)> {
    let team_id = etat.team_pool.id_from_token(&token).ok_or((
        StatusCode::UNAUTHORIZED,
        "L'équipe n'est pas valide".to_string(),
    ))?;

    etat.satellites_pool
        .update_appearance(team_id, &name, update)
        .await
        .map_err(|e| match e {
            SatelliteError::NotFound => (StatusCode::NOT_FOUND, e.to_string()),
            SatelliteError::NameTaken => (StatusCode::CONFLICT, e.to_string()),
            _ => (StatusCode::BAD_REQUEST, e.to_string()),
        })
}
