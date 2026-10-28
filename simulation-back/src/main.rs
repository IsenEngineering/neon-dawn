use anyhow::Result;
use axum::Router;
use tower_http::services::{ServeDir, ServeFile};
use tracing::{Level, event};

mod events;
mod operations;
mod routes;
mod satellites;
mod server;
mod team;
mod websocket;

#[derive(Clone)]
pub struct Etat {
    pub team_pool: team::TeamPool,
    pub satellites_pool: satellites::SatellitePool,
}

#[tokio::main]
async fn main() -> Result<()> {
    server::setup_logs()?;
    event!(Level::INFO, "Launching NEON-DAWN's simulation server");

    let etat = Etat {
        team_pool: team::TeamPool::load().await?,
        satellites_pool: satellites::SatellitePool::load(10).await?,
    };

    let docs = ServeDir::new("../simulation-docs/dist")
        .fallback(ServeFile::new("../simulation-docs/dist/index.html"))
        .append_index_html_on_directories(true);
    let client = ServeDir::new("../simulation/dist/client")
        .fallback(ServeFile::new("../simulation/dist/client/index.html"))
        .append_index_html_on_directories(true);

    let app = Router::new()
        .nest("/api", routes::api().with_state(etat.clone()))
        .nest_service("/docs", docs)
        .fallback_service(client);

    server::serve(app, etat.satellites_pool).await
}
