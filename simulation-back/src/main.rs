use anyhow::Result;
use axum::Router;
use tracing::{Level, event};

mod events;
mod routes;
mod satellites;
mod server;
mod team;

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

    let app = Router::new().nest("/api", routes::api().with_state(etat));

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
