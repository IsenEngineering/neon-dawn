use anyhow::Result;
use axum::Router;
use tower_http::services::{ServeDir, ServeFile};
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

    let web = ServeDir::new("../simulation/dist/client")
        .fallback(ServeFile::new("../simulation/dist/client/index.html"))
        .append_index_html_on_directories(true);

    let app = Router::new()
        .nest("/api", routes::api().with_state(etat))
        .fallback_service(web);

    server::serve(app).await
}

// ping satellite (increase the brigness of the satellite's LED)
// objectives register
// send a laser and ask for data
