use anyhow::Result;
use tracing::{Level, event};

mod events;
mod operations;
mod routes;
mod satellites;
mod server;
mod team;
mod web;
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

    let web = web::router()?;
    let app = web.nest("/api", routes::api().with_state(etat.clone()));

    server::serve(app, etat.satellites_pool).await
}
