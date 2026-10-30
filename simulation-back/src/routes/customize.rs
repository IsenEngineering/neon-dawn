use crate::{Etat, operations::satellites, satellites::AppearanceUpdate};
use axum::{
    Json,
    extract::{Path, State},
    http::StatusCode,
};

/// Update a given satellite's apperance (name, color) + 1s cooldown
pub async fn handle(
    Path((token, name)): Path<(String, String)>,
    State(etat): State<Etat>,
    Json(update): Json<AppearanceUpdate>,
) -> Result<(), (StatusCode, String)> {
    satellites::customize(&etat, &token, &name, update).await
}
