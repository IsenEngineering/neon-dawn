use crate::{Etat, operations::satellites, satellites::TransformUpdate};
use axum::{
    Json,
    extract::{Path, State},
    http::StatusCode,
};

/// Update a given satellite's position and rotation
pub async fn handle(
    Path((token, name)): Path<(String, String)>,
    State(etat): State<Etat>,
    Json(update): Json<TransformUpdate>,
) -> Result<(), (StatusCode, String)> {
    satellites::controller(&etat, &token, &name, update).await
}
