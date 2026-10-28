use crate::{Etat, operations::satellites};
use axum::{
    extract::{Path, State},
    http::StatusCode,
};

/// Make a given satellite ping via increasing the brigness of its LED
pub async fn handle(
    Path((token, name)): Path<(String, String)>,
    State(etat): State<Etat>,
) -> Result<(), (StatusCode, String)> {
    satellites::ping(&etat, &token, name).await
}
