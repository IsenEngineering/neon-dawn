use crate::{
    Etat,
    auth::{self, redirect_ticket_to_manage},
};
use axum::{
    Router,
    extract::{Request, State},
    http::StatusCode,
    middleware::{self, Next},
    response::{Html, IntoResponse, Redirect, Response},
    routing::get,
};
use axum_extra::extract::CookieJar;
use std::{path::PathBuf, str::FromStr};
use tower_http::services::{ServeDir, ServeFile};
use tracing::{Level, event};

pub fn router(etat: Etat) -> Router {
    let dist_var = std::env::var("DIST_PATH").unwrap_or("../comm/dist/client".to_string());
    let index_path = PathBuf::from_str(&dist_var).unwrap().join("index.html");

    event!(Level::DEBUG, "Serving directory {}", &dist_var);
    event!(
        Level::DEBUG,
        "Serving file {} as fallback",
        &index_path.to_str().unwrap()
    );

    let admin_index_path = index_path.clone();
    let index_page = ServeFile::new(index_path);
    let web_directory = ServeDir::new(dist_var)
        .append_index_html_on_directories(true)
        .fallback(index_page);

    Router::new()
        .route(
            "/admin",
            get(move |cookies: CookieJar| admin_page(cookies, admin_index_path.clone())),
        )
        .fallback_service(web_directory)
        .layer(middleware::from_fn_with_state(
            etat,
            redirect_ticket_to_espace,
        ))
        .layer(middleware::from_fn(redirect_ticket_to_manage))
}

/// redirige `/ticket/{id}` vers l'espace de l'équipe une fois le hackathon démarré
async fn redirect_ticket_to_espace(State(etat): State<Etat>, req: Request, next: Next) -> Response {
    let Some(id) = req
        .uri()
        .path()
        .strip_prefix("/ticket/")
        .filter(|id| !id.is_empty() && !id.contains('/'))
    else {
        return next.run(req).await;
    };
    let id = id.to_string();

    if !etat.inscriptions.read().await.parametres().endpoint_equipes {
        return next.run(req).await;
    }

    Redirect::to(&format!("/equipes/espace/{id}")).into_response()
}

/// sert la page d'administration uniquement à une session Google valide,
/// sinon redirige vers la connexion Google
async fn admin_page(cookies: CookieJar, index_path: PathBuf) -> Response {
    let authentifie = match cookies.get("session") {
        Some(session) => matches!(auth::check_session(session.value()).await, Ok(Some(_))),
        None => false,
    };

    if !authentifie {
        return Redirect::to("/auth/google").into_response();
    }

    match tokio::fs::read_to_string(&index_path).await {
        Ok(html) => Html(html).into_response(),
        Err(e) => {
            event!(
                Level::ERROR,
                "lecture de {:?} impossible : {}",
                index_path,
                e
            );
            StatusCode::INTERNAL_SERVER_ERROR.into_response()
        }
    }
}
