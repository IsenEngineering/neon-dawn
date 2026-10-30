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
        .route("/register", routing::post(tickets::register))
        .layer(middleware::from_fn(rate_limit::middleware))
        .route("/ticket/{id}", routing::get(tickets::serve))
        .route("/ticket/{id}/ticket.svg", routing::get(tickets::serve_svg))
        .route("/ticket/{id}/equipe", routing::get(equipes::du_participant))
        .route(
            "/ticket/{id}/ticket.pkpass",
            routing::get(tickets::serve_pkpass),
        )
        .route(
            "/equipes",
            routing::get(equipes::lister).post(equipes::creer),
        )
        .route("/equipes/rejoindre", routing::post(equipes::rejoindre));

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
        .route("/admin/equipes/{id}/defis", routing::get(admin::lire_defis))
        .route(
            "/admin/equipes/{id}/defis/{defi}",
            routing::put(admin::definir_defi),
        )
        .layer(middleware::from_fn(check_authentification));

    Router::new()
        .merge(publique)
        .merge(administration)
        .route(
            "/manage/{id}/validate",
            routing::post(tickets::validate)
                .route_layer(middleware::from_fn(check_authentification)),
        )
        .with_state(etat)
}

pub use auth::auth;
pub use web::router as web;
