use std::{net::SocketAddr, time::Duration};

use anyhow::Result;
use axum::Router;
use tokio::net::TcpListener;
use tracing::{Level, event, subscriber};

use crate::{challenges::ChallengeProgress, satellites::SatellitePool};
use std::sync::{Arc, Mutex};

const SAVE_INTERVAL: Duration = Duration::from_secs(60 * 5);

/// Écoute sur le port 5173 et sauvegarde l'état toutes les 5 minutes et à l'arrêt.
pub async fn serve(
    app: Router,
    satellites: SatellitePool,
    challenges: Arc<Mutex<ChallengeProgress>>,
) -> Result<()> {
    let listener = TcpListener::bind("0.0.0.0:5173").await?;
    let app_with_connect_info = app.into_make_service_with_connect_info::<SocketAddr>();

    event!(Level::INFO, "Listening on localhost:5173");

    let autosave = tokio::spawn(autosave(satellites.clone(), challenges.clone()));

    let result = axum::serve(listener, app_with_connect_info)
        .with_graceful_shutdown(shutdown_signal())
        .await;

    autosave.abort();

    event!(Level::INFO, "Shutting down, saving application state");
    save_all(&satellites, &challenges).await;

    Ok(result?)
}

async fn autosave(satellites: SatellitePool, challenges: Arc<Mutex<ChallengeProgress>>) {
    let mut interval = tokio::time::interval(SAVE_INTERVAL);
    interval.tick().await; // le premier tick est immédiat
    loop {
        interval.tick().await;
        save_all(&satellites, &challenges).await;
    }
}

async fn save_all(satellites: &SatellitePool, challenges: &Mutex<ChallengeProgress>) {
    match satellites.save().await {
        Ok(()) => event!(Level::DEBUG, "Satellites autosaved"),
        Err(error) => event!(Level::ERROR, "Satellite save failed: {error}"),
    }

    let snapshot = challenges
        .lock()
        .unwrap_or_else(|error| error.into_inner())
        .clone();
    match snapshot.save().await {
        Ok(()) => event!(Level::DEBUG, "Challenges autosaved"),
        Err(error) => event!(Level::ERROR, "Challenge save failed: {error}"),
    }
}

async fn shutdown_signal() {
    let ctrl_c = async {
        let _ = tokio::signal::ctrl_c().await;
    };

    #[cfg(unix)]
    let terminate = async {
        if let Ok(mut s) = tokio::signal::unix::signal(tokio::signal::unix::SignalKind::terminate())
        {
            s.recv().await;
        }
    };
    #[cfg(not(unix))]
    let terminate = std::future::pending::<()>();

    tokio::select! {
        _ = ctrl_c => {},
        _ = terminate => {},
    }
}

pub fn setup_logs() -> Result<()> {
    let logs = tracing_subscriber::fmt()
        .with_max_level(tracing::Level::DEBUG)
        .with_ansi(true)
        .compact()
        .finish();
    subscriber::set_global_default(logs)?;

    Ok(())
}
