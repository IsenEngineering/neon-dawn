use crate::{Etat, inscriptions::Inscription};
use axum::{
    Json,
    extract::{Query, State},
    http::StatusCode,
};
use serde::Deserialize;
use std::collections::HashMap;
use tracing::{Level, event};

#[derive(Deserialize)]
pub struct TokenPayload {
    pub token: String,
}

pub async fn handle(
    State(etat): State<Etat>,
    Query(payload): Query<TokenPayload>,
) -> Result<Json<HashMap<String, Inscription>>, StatusCode> {
    let read_access_token = std::env::var("ACCESS_TOKEN").map_err(|e| {
        event!(Level::ERROR, "env::var(\"ACCESS_TOKEN\") = {:?}", e);
        StatusCode::INTERNAL_SERVER_ERROR
    })?;
    if read_access_token != payload.token {
        return Err(StatusCode::UNAUTHORIZED);
    }

    let inscriptions = etat.inscriptions.read().await;

    Ok(Json(inscriptions.list()))
}
