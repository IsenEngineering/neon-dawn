use crate::{Etat, websocket};
use axum::{
    Router,
    routing::{get, patch, post, put},
};

mod challenges;
mod controller;
mod controllers;
mod customize;
mod delete;
mod events;
mod laser;
mod leaderboard;
mod list;
mod ping;
mod register;
mod teams;

pub fn api() -> Router<Etat> {
    Router::new()
        .route("/events", get(events::handle))
        .route("/leaderboard", get(leaderboard::lire))
        .route("/leaderboard/events", get(leaderboard::flux))
        .route("/teams", post(teams::ajouter))
        .route("/challenges/{token}", get(challenges::lire))
        .route(
            "/challenges/{token}/{challenge}",
            put(challenges::cocher).delete(challenges::decocher),
        )
        .route(
            "/challenges/{token}/{challenge}/toggle",
            post(challenges::basculer),
        )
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
