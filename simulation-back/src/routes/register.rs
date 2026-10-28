use crate::{Etat, satellites::Satellite};
use axum::{
    extract::{Path, State},
    http::StatusCode,
};

/// Register a new satellite for a given team
pub async fn handle(
    Path((token, name)): Path<(String, String)>,
    State(mut etat): State<Etat>,
) -> Result<StatusCode, (StatusCode, String)> {
    let team_id = etat.team_pool.id_from_token(&token).ok_or((
        StatusCode::UNAUTHORIZED,
        "L'équipe n'est pas valide".to_string(),
    ))?;

    let satellite = Satellite {
        name,
        position: [0f64, 0f64, 0f64],
        rotation: [0f64, 0f64, 0f64],
        color: [255u8, 255u8, 255u8],
    };

    etat.satellites_pool
        .register(team_id.to_string(), satellite)
        .await
        .map_err(|e| (StatusCode::BAD_REQUEST, e.to_string()))?;

    Ok(StatusCode::CREATED)
}
