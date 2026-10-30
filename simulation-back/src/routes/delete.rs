use crate::{Etat, operations::satellites};
use axum::{
    extract::{Path, State},
    http::StatusCode,
};

/// Delete satellite for a given team
pub async fn handle(
    Path((token, name)): Path<(String, String)>,
    State(etat): State<Etat>,
) -> Result<String, (StatusCode, String)> {
    satellites::delete(&etat, &token, &name).await
}
