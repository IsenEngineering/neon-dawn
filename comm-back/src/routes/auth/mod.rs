mod cookies;
mod logout;
mod redirect;
mod verify;
mod whoami;

use crate::Etat;
use axum::{Router, routing::get};

pub fn auth(etat: Etat) -> Router {
    Router::new()
        .route("/google", get(redirect::handle))
        .route("/verify", get(verify::handle))
        .route("/whoami", get(whoami::handle))
        .route("/logout", get(logout::handle))
        .with_state(etat)
}
