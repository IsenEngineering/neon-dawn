use crate::{
    Etat,
    operations::laser::{self, LaserResponse},
};
use axum::{
    Json,
    extract::{Path, State},
    http::StatusCode,
};

/// Draw a laser beam from a given satellite and report what it touched
pub async fn handle(
    Path((token, name)): Path<(String, String)>,
    State(etat): State<Etat>,
) -> Result<Json<LaserResponse>, (StatusCode, String)> {
    Ok(Json(laser::fire(&etat, &token, name).await?))
}
