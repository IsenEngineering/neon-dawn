use crate::{Etat, operations::satellites, satellites::Satellite};
use axum::{
    Json,
    extract::{Path, State},
    http::StatusCode,
};

/// List satellites for a given team
pub async fn handle(
    Path(token): Path<String>,
    State(etat): State<Etat>,
) -> Result<Json<Vec<Satellite>>, (StatusCode, String)> {
    Ok(Json(satellites::list(&etat, &token).await?))
}
