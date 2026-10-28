use std::collections::HashMap;

use crate::{Etat, operations::satellites, satellites::TransformUpdate};
use axum::{
    Json,
    extract::{Path, State},
    http::StatusCode,
};

/// Update multiple given satellite's position and rotation
pub async fn handle(
    Path(token): Path<String>,
    State(etat): State<Etat>,
    Json(updates): Json<HashMap<String, TransformUpdate>>,
) -> Result<(), (StatusCode, String)> {
    satellites::controllers(&etat, &token, updates).await
}
