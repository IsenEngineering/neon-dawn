use crate::auth::session::check_session;
use axum::{
    extract::Request,
    http::StatusCode,
    middleware::Next,
    response::{IntoResponse, Redirect, Response},
};
use axum_extra::extract::CookieJar;

#[derive(Clone, Debug)]
#[allow(unused)]
pub struct Authentificated {
    pub email: String,
}

/// checks if request is authentificated,
/// inserts Authentificated extension for authentificated requests
/// and returns UNAUTHORIZED for unauthentificated users
pub async fn check_authentification(mut req: Request, next: Next) -> Response {
    let cookie_jar = CookieJar::from_headers(req.headers());
    let session = cookie_jar.get("session");

    let checked_session = match session {
        Some(session_cookie) => check_session(session_cookie.value()).await,
        None => return StatusCode::UNAUTHORIZED.into_response(),
    };

    let email = match checked_session {
        Ok(Some(email)) => email,
        _ => return StatusCode::UNAUTHORIZED.into_response(),
    };

    let extensions = req.extensions_mut();
    extensions.insert(Authentificated { email });

    next.run(req).await
}

/// redirects authentificated requests on `/ticket/{id}` to `/manage-ticket/{id}`,
/// any other request is forwarded untouched
pub async fn redirect_ticket_to_manage(req: Request, next: Next) -> Response {
    let redirection = req
        .uri()
        .path()
        .strip_prefix("/ticket/")
        .filter(|id| !id.is_empty() && !id.contains('/'))
        .map(|id| format!("/manage-ticket/{id}"));

    let Some(redirection) = redirection else {
        return next.run(req).await;
    };

    let authentificated = match CookieJar::from_headers(req.headers()).get("session") {
        Some(session_cookie) => matches!(check_session(session_cookie.value()).await, Ok(Some(_))),
        None => false,
    };

    if authentificated {
        return Redirect::to(&redirection).into_response();
    }

    next.run(req).await
}
