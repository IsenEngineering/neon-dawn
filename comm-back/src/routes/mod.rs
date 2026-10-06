use crate::Etat;
use axum::{Router, middleware, routing};

mod auth;
mod list;
mod rate_limit;
mod register;
mod ticket;

pub fn api(etat: Etat) -> Router {
    Router::new()
        .route("/tickets", routing::get(list::handle))
        .route("/ticket/{id}", routing::get(ticket::handle))
        .route("/ticket/{id}.svg", routing::get(ticket::serve_svg))
        .route("/ticket/{id}.pkpass", routing::get(ticket::serve_pkpass))
        .route("/register", routing::post(register::handle))
        .layer(middleware::from_fn(rate_limit::middleware))
        .with_state(etat)
}

pub use auth::auth;
