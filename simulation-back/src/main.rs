use anyhow::{Context, Result, ensure};
use std::sync::{Arc, Mutex};
use tracing::{Level, event};

mod challenges;
mod classement;
mod cooldown;
mod events;
mod operations;
mod routes;
mod satellites;
mod server;
mod stats;
mod team;
mod web;
mod websocket;

#[derive(Clone)]
pub struct Etat {
    pub team_pool: team::TeamPool,
    pub satellites_pool: satellites::SatellitePool,
    pub cooldowns: cooldown::Cooldowns,
    pub challenges: Arc<Mutex<challenges::ChallengeProgress>>,
    /// Entrée du worker de statistiques (validation automatique des objectifs de trajectoire).
    pub stats: stats::StatsHandle,
    /// Secret que comm-back présente pour modifier l'état de la simulation (`SIMULATION_SECRET`).
    pub secret: String,
}

#[tokio::main]
async fn main() -> Result<()> {
    server::setup_logs()?;
    event!(Level::INFO, "Launching NEON-DAWN's simulation server");

    let secret =
        std::env::var("SIMULATION_SECRET").context("SIMULATION_SECRET has not been setup")?;
    ensure!(
        !secret.is_empty(),
        "SIMULATION_SECRET ne doit pas être vide"
    );

    let challenges = Arc::new(Mutex::new(challenges::ChallengeProgress::load().await?));
    let stats = stats::spawn(stats::Config::default(), challenges.clone());

    let etat = Etat {
        team_pool: team::TeamPool::load().await?,
        satellites_pool: satellites::SatellitePool::load(10).await?,
        cooldowns: cooldown::Cooldowns::default(),
        challenges,
        stats,
        secret,
    };

    let web = web::router()?;
    let app = web.nest("/api", routes::api().with_state(etat.clone()));

    server::serve(app, etat.satellites_pool, etat.challenges).await
}
