use anyhow::Result;
use axum::Router;
use tracing::{Level, event};

mod routes;
mod satellites;
mod server;
mod team;

pub struct Etat {
    pub team_pool: team::TeamPool,
}

#[tokio::main]
async fn main() -> Result<()> {
    server::setup_logs()?;
    event!(Level::INFO, "Launching NEON-DAWN's simulation server");

    let app = Router::new();

    server::serve(app).await
}

// list satellites
// register new satellite
// delete satellite
// update satellite (name, couleur)
// update a satellite position and rotation
// update multiple satellite position and rotation

// ping satellite (increase the brigness of the satellite's LED)
// broadcast through sse
// objectives register
// send a laser and ask for data
