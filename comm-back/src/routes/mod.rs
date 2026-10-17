use crate::Etat;
use axum::{Router, middleware, routing};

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
        .with_state(etat)
}

pub use auth::auth;
pub use web::router as web;
