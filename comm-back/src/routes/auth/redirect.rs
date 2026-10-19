use axum::{extract::State, http::StatusCode, response::Redirect};
use axum_extra::extract::CookieJar;
use tracing::{Level, event};

use crate::{Etat, auth};

/// redirects to identity provider with a state and configured settings
/// if authentificated redirects to the admin page
pub async fn handle(
    State(handle): State<Etat>,
    cookies: CookieJar,
) -> Result<Redirect, (StatusCode, String)> {
    if let Some(cookie) = cookies.get("session") {
        let check = auth::check_session(cookie.value()).await.map_err(|e| {
            event!(Level::ERROR, "lecture de session impossible : {:?}", e);
            (
                StatusCode::INTERNAL_SERVER_ERROR,
                "Erreur interne.".to_string(),
            )
        })?;

        if let Some(_email) = check {
            return Ok(Redirect::to("/admin"));
        }
    }

    match handle.oidc.authorization_url().await {
        Ok(redirection_url) => Ok(Redirect::to(&redirection_url)),
        Err(e) => {
            event!(Level::ERROR, "URL de connexion impossible : {:?}", e);
            Err((
                StatusCode::INTERNAL_SERVER_ERROR,
                "Erreur interne.".to_string(),
            ))
        }
    }
}
