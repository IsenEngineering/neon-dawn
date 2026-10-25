use crate::Etat;
use axum::{
    extract::{Path, State},
    http::StatusCode,
};

/// delete satellite for a given team
pub async fn handle(
    Path((token, name)): Path<(String, String)>,
    State(mut etat): State<Etat>,
) -> Result<String, (StatusCode, String)> {
    let team_id = etat.team_pool.id_from_token(&token).ok_or((
        StatusCode::UNAUTHORIZED,
        "L'équipe n'est pas valide".to_string(),
    ))?;

    match etat.satellites_pool.remove(team_id, &name).await {
        Ok(s) => Ok(s.name),
        Err(e) => Err((StatusCode::NOT_FOUND, e.to_string())),
    }
}
