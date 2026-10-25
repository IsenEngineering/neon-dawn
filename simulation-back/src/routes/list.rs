use crate::{Etat, satellites::Satellite};
use axum::{
    extract::{Json, Path, State},
    http::StatusCode,
};

// GET /{token}
/// List satellites for a given team
pub async fn handle(
    Path(token): Path<String>,
    State(etat): State<Etat>,
) -> Result<Json<Vec<Satellite>>, (StatusCode, String)> {
    let team_id = etat.team_pool.id_from_token(&token).ok_or((
        StatusCode::UNAUTHORIZED,
        "L'équipe n'est pas valide".to_string(),
    ))?;

    let satellites = etat
        .satellites_pool
        .list_satellites(team_id)
        .await
        .unwrap_or(vec![]);

    Ok(Json(satellites))
}
