use axum::{
    extract::{Query, State},
    http::StatusCode,
    response::Redirect,
};
use axum_extra::extract::CookieJar;
use serde::Deserialize;
use tracing::{Level, event};

use super::cookies;
use crate::{Etat, auth};

#[derive(Deserialize)]
pub struct VerifyQuery {
    code: String,
    state: String,
}

/// callback for the identity provider, takes a code and state as input
/// and returns a cookie session and redirection or an error
pub async fn handle(
    State(handle): State<Etat>,
    Query(params): Query<VerifyQuery>,
) -> Result<(CookieJar, Redirect), (StatusCode, String)> {
    let session_data = handle
        .oidc
        .exchange_code(params.code, params.state)
        .await
        .map_err(|e| {
            event!(Level::WARN, "échange OIDC refusé : {:?}", e);
            (StatusCode::BAD_REQUEST, "Connexion refusée.".to_string())
        })?;

    let session = auth::new_session(&session_data).await.map_err(|e| {
        event!(Level::ERROR, "création de session impossible : {:?}", e);
        (
            StatusCode::INTERNAL_SERVER_ERROR,
            "Erreur interne.".to_string(),
        )
    })?;

    let cookies = cookies::set(session);

    event!(
        Level::INFO,
        "new session acquired for {}",
        &session_data.email
    );

    Ok((cookies, Redirect::to("/admin")))
}
