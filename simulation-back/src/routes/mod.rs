use crate::Etat;
use axum::{
    Router,
    routing::{get, patch, post},
};

mod controller;
mod controllers;
mod customize; // cooldown to do
mod delete;
mod events;
mod list;
mod register;

// GET /{token}/{name}/ping
// ping satellite (increase the brigness of the satellite's LED, 250ms cooldown)

// POST /{token}/{name}/laser
// send a laser and ask for data (1s cooldown)

// broadcast through sse
// objectives register

pub fn api() -> Router<Etat> {
    Router::new()
        .route("/events", get(events::handle))
        .route("/{token}", get(list::handle))
        .route(
            "/{token}/{name}",
            post(register::handle).delete(delete::handle),
        )
        .route("/{token}/{name}/customize", patch(customize::handle))
        .route("/{token}/{name}/controller", patch(controller::handle))
        .route("/{token}/controller", patch(controllers::handle))
}
