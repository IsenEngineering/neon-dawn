use crate::{Etat, operations::satellites};
use axum::{
    extract::{Path, State},
    http::StatusCode,
};

/// Register a new satellite for a given team
pub async fn handle(
    Path((token, name)): Path<(String, String)>,
    State(etat): State<Etat>,
) -> Result<StatusCode, (StatusCode, String)> {
    satellites::register(&etat, &token, name).await?;
    Ok(StatusCode::CREATED)
}
