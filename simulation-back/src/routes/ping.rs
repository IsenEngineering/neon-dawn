use crate::Etat;
use axum::{
    extract::{Path, State},
    http::StatusCode,
};

/// Make a given satellite ping via increasing the brigness of its LED
pub async fn handle(
    Path((token, name)): Path<(String, String)>,
    State(etat): State<Etat>,
) -> Result<(), (StatusCode, String)> {
    let team_id = etat.team_pool.id_from_token(&token).ok_or((
        StatusCode::UNAUTHORIZED,
        "L'équipe n'est pas valide".to_string(),
    ))?;

    etat.satellites_pool
        .ping(team_id, name)
        .await
        .map_err(|e| (StatusCode::NOT_FOUND, e.to_string()))
}
