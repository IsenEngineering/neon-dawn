use crate::{
    Etat,
    operations::laser::{self, LaserRequest, LaserResponse},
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
    request: Option<Json<LaserRequest>>,
) -> Result<Json<LaserResponse>, (StatusCode, String)> {
    let request = request.map(|Json(request)| request).unwrap_or_default();
    Ok(Json(laser::fire(&etat, &token, name, request).await?))
}
