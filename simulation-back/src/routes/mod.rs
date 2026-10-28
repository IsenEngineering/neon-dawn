use crate::{Etat, websocket};
use axum::{
    Router,
    routing::{get, patch, post},
};

mod controller;
mod controllers;
mod customize; // cooldown to do (1s)
mod delete;
mod events;
mod laser; // cooldown (500ms)
mod list;
mod ping; // cooldown to do (500ms)
mod register; // cooldown to do (1s)

pub fn api() -> Router<Etat> {
    Router::new()
        .route("/events", get(events::handle))
        .route("/ws", get(websocket::handle))
        .route("/{token}", get(list::handle))
        .route(
            "/{token}/{name}",
            post(register::handle).delete(delete::handle),
        )
        .route("/{token}/{name}/customize", patch(customize::handle))
        .route("/{token}/{name}/controller", patch(controller::handle))
        .route("/{token}/{name}/ping", get(ping::handle))
        .route("/{token}/{name}/laser", post(laser::handle))
        .route("/{token}/controller", patch(controllers::handle))
}
