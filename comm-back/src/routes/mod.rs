use crate::{Etat, auth::check_authentification};
use axum::{Router, middleware, routing};

mod admin;
mod auth;
mod equipes;
mod rate_limit;
mod tickets;
mod web;

pub fn api(etat: Etat) -> Router {
    let publique = Router::new()
        .route("/tickets", routing::get(tickets::list))
        .route("/ticket/{id}", routing::get(tickets::serve))
        .route("/ticket/{id}/ticket.svg", routing::get(tickets::serve_svg))
        .route(
            "/ticket/{id}/ticket.pkpass",
            routing::get(tickets::serve_pkpass),
        )
        .route("/ticket/{id}/equipe", routing::put(equipes::rejoindre))
        .route(
            "/equipes",
            routing::get(equipes::lister).post(equipes::creer),
        )
        .route("/register", routing::post(tickets::register))
        .layer(middleware::from_fn(rate_limit::middleware));

    // toute session Google valide est administrateur
    let administration = Router::new()
        .route(
            "/admin/parametres",
            routing::get(admin::lire_parametres).put(admin::definir_parametres),
        )
        .route("/admin/inscrits", routing::get(admin::lister_inscrits))
        .route(
            "/admin/inscrits/{id}/valide",
            routing::put(admin::definir_validation),
        )
        .route(
            "/admin/inscrits/{id}/equipe",
            routing::put(admin::definir_equipe),
        )
        .route(
            "/admin/equipes",
            routing::get(admin::lister_equipes).post(admin::creer_equipe),
        )
        .layer(middleware::from_fn(check_authentification));

    Router::new()
        .merge(publique)
        .merge(administration)
        .with_state(etat)
}

pub use auth::auth;
pub use web::router as web;
