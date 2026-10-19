use crate::Etat;
use axum::{Router, middleware, routing};

mod admin;
mod auth;
mod rate_limit;
mod tickets;
mod web;

pub fn api(etat: Etat) -> Router {
    Router::new()
        .route("/tickets", routing::get(tickets::list))
        .route("/ticket/{id}", routing::get(tickets::serve))
        .route("/ticket/{id}/ticket.svg", routing::get(tickets::serve_svg))
        .route(
            "/ticket/{id}/ticket.pkpass",
            routing::get(tickets::serve_pkpass),
        )
        .route("/register", routing::post(tickets::register))
        .layer(middleware::from_fn(rate_limit::middleware))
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
        .with_state(etat)
}

pub use auth::auth;
pub use web::router as web;
